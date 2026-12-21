import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import type { Request, Response } from 'express';
import { getDb } from './server/database.ts';
import {
  clearSessionCookie,
  hashPassword,
  hashResetToken,
  requireAuth,
  revokeSessionToken,
  setSessionCookie,
  signSessionToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  DEFAULT_CONFIDENCE_THRESHOLD,
  detectWasteObjects,
  getMLPipelineStatus,
} from './server/mlDetector.ts';
import {
  CATEGORY_MAP,
  DECOMPOSITION_DISCLAIMER,
  WASTE_CATEGORY_NAMES,
  normalizeWasteCategory,
} from './server/wasteData.ts';
import type {
  CategoryDistributionItem,
  ClassificationGroup,
  DetectedObjectItem,
  DetectionRecord,
  WasteCategoryName,
} from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Initialize SQLite schema & seed waste categories immediately
const db = getDb();

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '15mb' }));

// Allowed MIME types and strict magic-byte validation for uploads
const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB max
  },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_TYPES[file.mimetype.toLowerCase()]) {
      cb(null, true);
    } else {
      cb(new Error('Unsupported file format. Please upload JPG, JPEG, PNG, or WEBP images only.'));
    }
  },
});

function detectImageSignature(buffer: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WEBP: RIFF....WEBP
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

function buildCategoryDistribution(objects: DetectedObjectItem[]): CategoryDistributionItem[] {
  const total = objects.length;
  if (total === 0) return [];
  const counts = new Map<WasteCategoryName, number>();
  for (const obj of objects) {
    counts.set(obj.category, (counts.get(obj.category) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([category, count]) => {
      const meta = CATEGORY_MAP[category];
      return {
        category,
        count,
        percentage: Math.round((count / total) * 1000) / 10,
        classification_group: meta.classification_group,
        color_hex: meta.color_hex,
      };
    })
    .sort((a, b) => b.count - a.count);
}

function hydrateDetectionRecord(historyRow: {
  id: number;
  user_id: number;
  image_path: string;
  source_type: string;
  detection_date: string;
  total_objects: number;
  inference_engine: string;
  summary_note?: string;
  created_at: string;
}): DetectionRecord {
  const objRows = db
    .prepare(
      `SELECT id, detection_id, object_name, category, classification_group, confidence,
              bbox_x, bbox_y, bbox_w, bbox_h, decomposition_estimate, recycling_method
       FROM Detected_Objects WHERE detection_id = ? ORDER BY confidence DESC`
    )
    .all(historyRow.id) as Array<{
    id: number;
    detection_id: number;
    object_name: string;
    category: string;
    classification_group: string;
    confidence: number;
    bbox_x: number;
    bbox_y: number;
    bbox_w: number;
    bbox_h: number;
    decomposition_estimate: string;
    recycling_method: string;
  }>;

  const detected_objects: DetectedObjectItem[] = objRows.map((row) => {
    const category = normalizeWasteCategory(row.category);
    const meta = CATEGORY_MAP[category];
    return {
      id: row.id,
      detection_id: row.detection_id,
      object_name: row.object_name,
      category,
      classification_group: meta.classification_group,
      confidence: row.confidence,
      bbox: {
        x: row.bbox_x,
        y: row.bbox_y,
        width: row.bbox_w,
        height: row.bbox_h,
      },
      decomposition_estimate: row.decomposition_estimate || meta.decomposition_range,
      decomposition_factors: meta.decomposition_factors,
      environmental_impact: meta.environmental_impact,
      recycling_possibility: meta.recycling_possibility,
      preparation_method: meta.preparation_method,
      recycling_method: row.recycling_method || meta.disposal_method,
      recycling_instructions: meta.recycling_instructions,
      reuse_suggestions: meta.reuse_suggestions,
      environmental_benefit: meta.environmental_benefit,
      reference_source: meta.reference_source,
    };
  });

  return {
    id: historyRow.id,
    user_id: historyRow.user_id,
    image_path: `/api/detect/image/${historyRow.id}`,
    source_type: historyRow.source_type === 'camera' ? 'camera' : 'upload',
    detection_date: historyRow.detection_date,
    total_objects: historyRow.total_objects,
    inference_engine: historyRow.inference_engine,
    summary_note: historyRow.summary_note || '',
    created_at: historyRow.created_at,
    detected_objects,
    category_distribution: buildCategoryDistribution(detected_objects),
  };
}

function saveImageAndPersistDetection(
  userId: number,
  imageBuffer: Buffer,
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp',
  sourceType: 'upload' | 'camera',
  objects: DetectedObjectItem[],
  inferenceEngine: string,
  summaryNote: string
): DetectionRecord {
  const ext = ALLOWED_MIME_TYPES[mimeType] || '.jpg';
  const safeFileName = `waste_${userId}_${Date.now()}_${crypto.randomUUID().slice(0, 8)}${ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, safeFileName);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid storage path.');
  }

  fs.writeFileSync(targetPath, imageBuffer);

  const nowIso = new Date().toISOString();
  const insertHistory = db.prepare(`
    INSERT INTO Detection_History (user_id, image_path, source_type, detection_date, total_objects, inference_engine, summary_note, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertObject = db.prepare(`
    INSERT INTO Detected_Objects (
      detection_id, object_name, category, classification_group, confidence,
      bbox_x, bbox_y, bbox_w, bbox_h, decomposition_estimate, recycling_method
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec('BEGIN TRANSACTION');
  let detectionId: number;
  try {
    const result = insertHistory.run(
      userId,
      safeFileName,
      sourceType,
      nowIso,
      objects.length,
      inferenceEngine,
      summaryNote,
      nowIso
    );
    detectionId = Number(result.lastInsertRowid);

    for (const obj of objects) {
      insertObject.run(
        detectionId,
        obj.object_name,
        obj.category,
        obj.classification_group,
        obj.confidence,
        obj.bbox.x,
        obj.bbox.y,
        obj.bbox.width,
        obj.bbox.height,
        obj.decomposition_estimate,
        obj.recycling_method
      );
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    try {
      fs.unlinkSync(targetPath);
    } catch {
      // ignore cleanup error
    }
    throw err;
  }

  const row = db
    .prepare(
      `SELECT id, user_id, image_path, source_type, detection_date, total_objects, inference_engine, summary_note, created_at
       FROM Detection_History WHERE id = ?`
    )
    .get(detectionId) as {
    id: number;
    user_id: number;
    image_path: string;
    source_type: string;
    detection_date: string;
    total_objects: number;
    inference_engine: string;
    summary_note: string;
    created_at: string;
  };

  return hydrateDetectionRecord(row);
}

// ===========================
// AUTHENTICATION ENDPOINTS
// ===========================

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_.-]{3,30}$/;

app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const { full_name, email, username, password, confirm_password } = req.body as Record<
      string,
      unknown
    >;

    const cleanName = typeof full_name === 'string' ? full_name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanUsername = typeof username === 'string' ? username.trim() : '';
    const cleanPassword = typeof password === 'string' ? password : '';
    const cleanConfirm = typeof confirm_password === 'string' ? confirm_password : '';

    if (cleanName.length < 2 || cleanName.length > 80) {
      res.status(400).json({ error: 'Full name must be between 2 and 80 characters.' });
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!USERNAME_REGEX.test(cleanUsername)) {
      res.status(400).json({
        error: 'Username must be 3–30 characters using letters, numbers, dots, underscores, or hyphens.',
      });
      return;
    }
    if (cleanPassword.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (cleanConfirm !== undefined && cleanConfirm !== '' && cleanPassword !== cleanConfirm) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const existingEmail = db
      .prepare('SELECT id FROM Users WHERE LOWER(email) = LOWER(?)')
      .get(cleanEmail);
    if (existingEmail) {
      res.status(409).json({ error: 'An account with this email address is already registered.' });
      return;
    }

    const existingUsername = db
      .prepare('SELECT id FROM Users WHERE LOWER(username) = LOWER(?)')
      .get(cleanUsername);
    if (existingUsername) {
      res.status(409).json({ error: 'This username is already taken. Please choose another.' });
      return;
    }

    const passwordHash = await hashPassword(cleanPassword);
    const nowIso = new Date().toISOString();

    const insertRes = db
      .prepare(
        `INSERT INTO Users (full_name, email, username, password_hash, theme_preference, notifications_enabled, created_at)
         VALUES (?, ?, ?, ?, 'light', 1, ?)`
      )
      .run(cleanName, cleanEmail, cleanUsername, passwordHash, nowIso);

    const newUserId = Number(insertRes.lastInsertRowid);
    const { token, maxAgeMs } = signSessionToken(
      { id: newUserId, email: cleanEmail, username: cleanUsername },
      true
    );
    setSessionCookie(res, token, maxAgeMs);

    res.status(201).json({
      token,
      user: {
        id: newUserId,
        full_name: cleanName,
        email: cleanEmail,
        username: cleanUsername,
        theme_preference: 'light',
        notifications_enabled: true,
        created_at: nowIso,
      },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Unable to complete registration right now.' });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { identifier, password, remember_me } = req.body as Record<string, unknown>;
    const cleanId = typeof identifier === 'string' ? identifier.trim() : '';
    const cleanPassword = typeof password === 'string' ? password : '';
    const rememberMe = Boolean(remember_me);

    if (!cleanId || !cleanPassword) {
      res.status(400).json({ error: 'Please enter both your email/username and password.' });
      return;
    }

    const row = db
      .prepare(
        `SELECT id, full_name, email, username, password_hash, theme_preference, notifications_enabled, created_at
         FROM Users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)`
      )
      .get(cleanId, cleanId) as
      | {
          id: number;
          full_name: string;
          email: string;
          username: string;
          password_hash: string;
          theme_preference: string;
          notifications_enabled: number;
          created_at: string;
        }
      | undefined;

    if (!row) {
      res.status(401).json({ error: 'Invalid credentials. Please check your email/username and password.' });
      return;
    }

    const valid = await verifyPassword(cleanPassword, row.password_hash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid credentials. Please check your email/username and password.' });
      return;
    }

    const { token, maxAgeMs } = signSessionToken(
      { id: row.id, email: row.email, username: row.username },
      rememberMe
    );
    if (rememberMe) {
      setSessionCookie(res, token, maxAgeMs);
    } else {
      clearSessionCookie(res);
    }

    res.json({
      token,
      user: {
        id: row.id,
        full_name: row.full_name,
        email: row.email,
        username: row.username,
        theme_preference: row.theme_preference === 'dark' ? 'dark' : 'light',
        notifications_enabled: Boolean(row.notifications_enabled),
        created_at: row.created_at,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed due to a server error.' });
  }
});

app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  revokeSessionToken(req.tokenJti);
  clearSessionCookie(res);
  res.json({ message: 'Logged out successfully.' });
});

app.post('/api/auth/forgot-password', (req: Request, res: Response) => {
  try {
    const { email } = req.body as { email?: string };
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!EMAIL_REGEX.test(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid registered email address.' });
      return;
    }

    const userRow = db
      .prepare('SELECT id FROM Users WHERE LOWER(email) = LOWER(?)')
      .get(cleanEmail) as { id: number } | undefined;

    if (!userRow) {
      res.json({
        message:
          'If an account matches this email, a verification reset code has been generated for local demo recovery.',
      });
      return;
    }

    const resetCode = crypto.randomBytes(4).toString('hex').toUpperCase();
    const tokenHash = hashResetToken(resetCode);
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    db.prepare(
      `INSERT INTO Password_Reset_Tokens (user_id, token_hash, expires_at, used) VALUES (?, ?, ?, 0)`
    ).run(userRow.id, tokenHash, expiresAt);

    // Since this local academic server does not send external SMTP emails, return the one-time code cleanly for local reset testing
    res.json({
      message: 'A one-time password reset code has been issued (valid for 15 minutes).',
      local_reset_code: resetCode,
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Unable to initiate password reset.' });
  }
});

app.post('/api/auth/reset-password', async (req: Request, res: Response) => {
  try {
    const { email, reset_code, new_password } = req.body as {
      email?: string;
      reset_code?: string;
      new_password?: string;
    };

    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    const cleanCode = typeof reset_code === 'string' ? reset_code.trim().toUpperCase() : '';
    const cleanPassword = typeof new_password === 'string' ? new_password : '';

    if (!EMAIL_REGEX.test(cleanEmail) || !cleanCode || cleanPassword.length < 8) {
      res.status(400).json({
        error: 'Provide a valid email, reset code, and a new password of at least 8 characters.',
      });
      return;
    }

    const userRow = db
      .prepare('SELECT id FROM Users WHERE LOWER(email) = LOWER(?)')
      .get(cleanEmail) as { id: number } | undefined;

    if (!userRow) {
      res.status(400).json({ error: 'Invalid email or reset code.' });
      return;
    }

    const tokenHash = hashResetToken(cleanCode);
    const tokenRow = db
      .prepare(
        `SELECT id, expires_at, used FROM Password_Reset_Tokens
         WHERE user_id = ? AND token_hash = ? ORDER BY id DESC LIMIT 1`
      )
      .get(userRow.id, tokenHash) as
      | { id: number; expires_at: string; used: number }
      | undefined;

    if (!tokenRow || tokenRow.used || new Date(tokenRow.expires_at).getTime() < Date.now()) {
      res.status(400).json({ error: 'Reset code is invalid or expired.' });
      return;
    }

    const newHash = await hashPassword(cleanPassword);
    db.prepare('UPDATE Users SET password_hash = ? WHERE id = ?').run(newHash, userRow.id);
    db.prepare('UPDATE Password_Reset_Tokens SET used = 1 WHERE id = ?').run(tokenRow.id);

    res.json({ message: 'Password updated successfully. You can now sign in with your new password.' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Unable to reset password.' });
  }
});

app.get('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const stats = db
    .prepare(
      `SELECT COUNT(*) AS total_detections, COALESCE(SUM(total_objects), 0) AS total_objects
       FROM Detection_History WHERE user_id = ?`
    )
    .get(user.id) as { total_detections: number; total_objects: number };

  const topCat = db
    .prepare(
      `SELECT o.category, COUNT(*) AS cnt
       FROM Detected_Objects o
       INNER JOIN Detection_History h ON h.id = o.detection_id
       WHERE h.user_id = ?
       GROUP BY o.category
       ORDER BY cnt DESC
       LIMIT 1`
    )
    .get(user.id) as { category: string; cnt: number } | undefined;

  res.json({
    user: {
      ...user,
      total_detections: Number(stats.total_detections) || 0,
      total_objects_detected: Number(stats.total_objects) || 0,
      most_common_category: topCat?.category || null,
    },
  });
});

app.put('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const { full_name, email, username } = req.body as Record<string, unknown>;

  const cleanName = typeof full_name === 'string' ? full_name.trim() : user.full_name;
  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : user.email;
  const cleanUsername = typeof username === 'string' ? username.trim() : user.username;

  if (cleanName.length < 2 || cleanName.length > 80) {
    res.status(400).json({ error: 'Full name must be between 2 and 80 characters.' });
    return;
  }
  if (!EMAIL_REGEX.test(cleanEmail)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (!USERNAME_REGEX.test(cleanUsername)) {
    res.status(400).json({ error: 'Username must be 3–30 alphanumeric characters (._- allowed).' });
    return;
  }

  const emailTaken = db
    .prepare('SELECT id FROM Users WHERE LOWER(email) = LOWER(?) AND id != ?')
    .get(cleanEmail, user.id);
  if (emailTaken) {
    res.status(409).json({ error: 'This email address is already used by another account.' });
    return;
  }

  const usernameTaken = db
    .prepare('SELECT id FROM Users WHERE LOWER(username) = LOWER(?) AND id != ?')
    .get(cleanUsername, user.id);
  if (usernameTaken) {
    res.status(409).json({ error: 'This username is already taken.' });
    return;
  }

  db.prepare('UPDATE Users SET full_name = ?, email = ?, username = ? WHERE id = ?').run(
    cleanName,
    cleanEmail,
    cleanUsername,
    user.id
  );

  res.json({
    message: 'Profile updated successfully.',
    user: {
      ...user,
      full_name: cleanName,
      email: cleanEmail,
      username: cleanUsername,
    },
  });
});

app.put('/api/auth/password', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const { current_password, new_password } = req.body as {
      current_password?: string;
      new_password?: string;
    };

    if (!current_password || !new_password || new_password.length < 8) {
      res.status(400).json({
        error: 'Provide your current password and a new password of at least 8 characters.',
      });
      return;
    }

    const row = db
      .prepare('SELECT password_hash FROM Users WHERE id = ?')
      .get(user.id) as { password_hash: string } | undefined;

    if (!row || !(await verifyPassword(current_password, row.password_hash))) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }

    const updatedHash = await hashPassword(new_password);
    db.prepare('UPDATE Users SET password_hash = ? WHERE id = ?').run(updatedHash, user.id);
    res.json({ message: 'Password changed successfully.' });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ error: 'Unable to change password right now.' });
  }
});

app.put('/api/auth/preferences', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const { theme_preference, notifications_enabled } = req.body as {
    theme_preference?: string;
    notifications_enabled?: boolean;
  };

  const nextTheme =
    theme_preference === 'dark' || theme_preference === 'light'
      ? theme_preference
      : user.theme_preference;
  const nextNotif =
    typeof notifications_enabled === 'boolean'
      ? notifications_enabled
      : user.notifications_enabled;

  db.prepare(
    'UPDATE Users SET theme_preference = ?, notifications_enabled = ? WHERE id = ?'
  ).run(nextTheme, nextNotif ? 1 : 0, user.id);

  res.json({
    message: 'Preferences saved.',
    user: {
      ...user,
      theme_preference: nextTheme,
      notifications_enabled: nextNotif,
    },
  });
});

// ===========================
// WASTE DETECTION ENDPOINTS
// ===========================

app.post(
  '/api/detect/upload',
  requireAuth,
  (req: AuthenticatedRequest, res: Response, next) => {
    upload.single('image')(req, res, (err: unknown) => {
      if (err) {
        const message = err instanceof Error ? err.message : 'File upload error.';
        res.status(400).json({ error: message });
        return;
      }
      next();
    });
  },
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const file = req.file;
      if (!file || !file.buffer) {
        res.status(400).json({ error: 'Please select an image file (JPG, PNG, or WEBP) to analyze.' });
        return;
      }

      const detectedMime = detectImageSignature(file.buffer);
      if (!detectedMime) {
        res.status(400).json({
          error: 'Invalid or corrupted image file. Only genuine JPG, PNG, and WEBP images are accepted.',
        });
        return;
      }

      const rawConf = Number(req.body?.confidence_threshold);
      const confidenceThreshold = Number.isFinite(rawConf) ? rawConf : DEFAULT_CONFIDENCE_THRESHOLD;

      const result = await detectWasteObjects(file.buffer, detectedMime, confidenceThreshold);
      const record = saveImageAndPersistDetection(
        req.user!.id,
        file.buffer,
        detectedMime,
        'upload',
        result.objects,
        result.inference_engine,
        result.summary_note
      );

      res.json({
        detection: record,
        disclaimer: DECOMPOSITION_DISCLAIMER,
      });
    } catch (err) {
      console.error('Upload detection error:', err);
      const msg = err instanceof Error ? err.message : 'Waste detection analysis failed.';
      const status = msg.toLowerCase().includes('not configured') ? 503 : 500;
      res.status(status).json({ error: msg });
    }
  }
);

app.post('/api/detect/live', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { image_data, confidence_threshold } = req.body as {
      image_data?: string;
      confidence_threshold?: number;
    };

    if (typeof image_data !== 'string' || !image_data.startsWith('data:image/')) {
      res.status(400).json({ error: 'Invalid camera frame payload. Please capture a fresh image.' });
      return;
    }

    const match = image_data.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/i);
    if (!match) {
      res.status(400).json({ error: 'Unsupported camera image format.' });
      return;
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 10 * 1024 * 1024) {
      res.status(400).json({ error: 'Captured image exceeds the 10 MB size limit.' });
      return;
    }

    const detectedMime = detectImageSignature(buffer);
    if (!detectedMime) {
      res.status(400).json({ error: 'Captured frame is not a valid JPG, PNG, or WEBP image.' });
      return;
    }

    const rawConf = Number(confidence_threshold);
    const threshold = Number.isFinite(rawConf) ? rawConf : DEFAULT_CONFIDENCE_THRESHOLD;

    const result = await detectWasteObjects(buffer, detectedMime, threshold);
    const record = saveImageAndPersistDetection(
      req.user!.id,
      buffer,
      detectedMime,
      'camera',
      result.objects,
      result.inference_engine,
      result.summary_note
    );

    res.json({
      detection: record,
      disclaimer: DECOMPOSITION_DISCLAIMER,
    });
  } catch (err) {
    console.error('Live camera detection error:', err);
    const msg = err instanceof Error ? err.message : 'Live camera waste analysis failed.';
    const status = msg.toLowerCase().includes('not configured') ? 503 : 500;
    res.status(status).json({ error: msg });
  }
});

// Serve uploaded/captured image strictly to its authenticated owner
app.get('/api/detect/image/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const detectionId = Number(req.params.id);
  if (!Number.isInteger(detectionId) || detectionId <= 0) {
    res.status(400).json({ error: 'Invalid detection ID.' });
    return;
  }

  const row = db
    .prepare('SELECT image_path FROM Detection_History WHERE id = ? AND user_id = ?')
    .get(detectionId, req.user!.id) as { image_path: string } | undefined;

  if (!row) {
    res.status(404).json({ error: 'Detection image not found.' });
    return;
  }

  const resolvedPath = path.resolve(UPLOADS_DIR, path.basename(row.image_path));
  if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
    res.status(404).json({ error: 'Stored image file not found on disk.' });
    return;
  }

  res.sendFile(resolvedPath);
});

// ===========================
// HISTORY ENDPOINTS
// ===========================

app.get('/api/detect/history', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
  const dateFrom = typeof req.query.dateFrom === 'string' ? req.query.dateFrom.trim() : '';
  const dateTo = typeof req.query.dateTo === 'string' ? req.query.dateTo.trim() : '';

  const whereClauses: string[] = ['h.user_id = ?'];
  const params: Array<string | number> = [userId];

  if (dateFrom) {
    whereClauses.push('date(h.detection_date) >= date(?)');
    params.push(dateFrom);
  }
  if (dateTo) {
    whereClauses.push('date(h.detection_date) <= date(?)');
    params.push(dateTo);
  }
  if (category && category !== 'All') {
    whereClauses.push(
      'EXISTS (SELECT 1 FROM Detected_Objects o WHERE o.detection_id = h.id AND o.category = ?)'
    );
    params.push(category);
  }
  if (search) {
    whereClauses.push(
      `(EXISTS (SELECT 1 FROM Detected_Objects o WHERE o.detection_id = h.id AND (LOWER(o.object_name) LIKE ? OR LOWER(o.category) LIKE ?))
        OR LOWER(h.summary_note) LIKE ?)`
    );
    const likePattern = `%${search}%`;
    params.push(likePattern, likePattern, likePattern);
  }

  const sql = `
    SELECT h.id, h.user_id, h.image_path, h.source_type, h.detection_date,
           h.total_objects, h.inference_engine, h.summary_note, h.created_at
    FROM Detection_History h
    WHERE ${whereClauses.join(' AND ')}
    ORDER BY h.detection_date DESC, h.id DESC
    LIMIT 200
  `;

  const rows = db.prepare(sql).all(...params) as Array<{
    id: number;
    user_id: number;
    image_path: string;
    source_type: string;
    detection_date: string;
    total_objects: number;
    inference_engine: string;
    summary_note: string;
    created_at: string;
  }>;

  const history = rows.map(hydrateDetectionRecord);
  res.json({ history });
});

app.get('/api/detect/history/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const detectionId = Number(req.params.id);
  if (!Number.isInteger(detectionId) || detectionId <= 0) {
    res.status(400).json({ error: 'Invalid detection ID.' });
    return;
  }

  const row = db
    .prepare(
      `SELECT id, user_id, image_path, source_type, detection_date, total_objects, inference_engine, summary_note, created_at
       FROM Detection_History WHERE id = ? AND user_id = ?`
    )
    .get(detectionId, req.user!.id) as
    | {
        id: number;
        user_id: number;
        image_path: string;
        source_type: string;
        detection_date: string;
        total_objects: number;
        inference_engine: string;
        summary_note: string;
        created_at: string;
      }
    | undefined;

  if (!row) {
    res.status(404).json({ error: 'Detection record not found.' });
    return;
  }

  res.json({ detection: hydrateDetectionRecord(row) });
});

app.delete('/api/detect/history/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const detectionId = Number(req.params.id);
  if (!Number.isInteger(detectionId) || detectionId <= 0) {
    res.status(400).json({ error: 'Invalid detection ID.' });
    return;
  }

  const row = db
    .prepare('SELECT image_path FROM Detection_History WHERE id = ? AND user_id = ?')
    .get(detectionId, req.user!.id) as { image_path: string } | undefined;

  if (!row) {
    res.status(404).json({ error: 'Detection record not found or unauthorized.' });
    return;
  }

  db.prepare('DELETE FROM Detection_History WHERE id = ? AND user_id = ?').run(
    detectionId,
    req.user!.id
  );

  const filePath = path.resolve(UPLOADS_DIR, path.basename(row.image_path));
  if (filePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(filePath)) {
    try {
      fs.unlinkSync(filePath);
    } catch {
      // ignore disk cleanup failure
    }
  }

  res.json({ message: 'Detection record deleted successfully.' });
});

app.delete('/api/detect/history', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const rows = db
    .prepare('SELECT image_path FROM Detection_History WHERE user_id = ?')
    .all(req.user!.id) as Array<{ image_path: string }>;

  db.prepare('DELETE FROM Detection_History WHERE user_id = ?').run(req.user!.id);

  for (const row of rows) {
    const filePath = path.resolve(UPLOADS_DIR, path.basename(row.image_path));
    if (filePath.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(filePath)) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // ignore disk cleanup failure
      }
    }
  }

  res.json({ message: 'All detection history cleared successfully.' });
});

// ===========================
// ANALYTICS ENDPOINTS
// ===========================

function getRangeCutoff(range: string): { normalizedRange: 'today' | '7d' | '30d' | 'all'; cutoffIso: string | null } {
  const now = new Date();
  if (range === 'today') {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return { normalizedRange: 'today', cutoffIso: start.toISOString() };
  }
  if (range === '7d') {
    const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return { normalizedRange: '7d', cutoffIso: start.toISOString() };
  }
  if (range === '30d') {
    const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return { normalizedRange: '30d', cutoffIso: start.toISOString() };
  }
  return { normalizedRange: 'all', cutoffIso: null };
}

app.get('/api/analytics/summary', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const rawRange = typeof req.query.range === 'string' ? req.query.range : 'all';
  const { normalizedRange, cutoffIso } = getRangeCutoff(rawRange);

  const dateFilter = cutoffIso ? ' AND h.detection_date >= ?' : '';
  const queryParams: Array<string | number> = cutoffIso ? [userId, cutoffIso] : [userId];

  const imageCountRow = db
    .prepare(
      `SELECT COUNT(*) AS total_images FROM Detection_History h WHERE h.user_id = ?${dateFilter}`
    )
    .get(...queryParams) as { total_images: number };

  const objRows = db
    .prepare(
      `SELECT o.category, o.classification_group, h.detection_date
       FROM Detected_Objects o
       INNER JOIN Detection_History h ON h.id = o.detection_id
       WHERE h.user_id = ?${dateFilter}`
    )
    .all(...queryParams) as Array<{
    category: string;
    classification_group: string;
    detection_date: string;
  }>;

  const historyDateRows = db
    .prepare(
      `SELECT h.id, h.detection_date, h.total_objects
       FROM Detection_History h
       WHERE h.user_id = ?${dateFilter}
       ORDER BY h.detection_date ASC`
    )
    .all(...queryParams) as Array<{ id: number; detection_date: string; total_objects: number }>;

  const totalObjects = objRows.length;
  let totalRecyclable = 0;
  let totalBiodegradable = 0;
  let totalNonRecyclable = 0;

  const catCounts = new Map<WasteCategoryName, number>();
  for (const name of WASTE_CATEGORY_NAMES) {
    catCounts.set(name, 0);
  }

  for (const row of objRows) {
    const cat = normalizeWasteCategory(row.category);
    const meta = CATEGORY_MAP[cat];
    catCounts.set(cat, (catCounts.get(cat) || 0) + 1);
    if (meta.classification_group === 'Recyclable') totalRecyclable++;
    else if (meta.classification_group === 'Biodegradable') totalBiodegradable++;
    else totalNonRecyclable++;
  }

  const categoryDistribution: CategoryDistributionItem[] = Array.from(catCounts.entries())
    .map(([category, count]) => {
      const meta = CATEGORY_MAP[category];
      const percentage = totalObjects > 0 ? Math.round((count / totalObjects) * 1000) / 10 : 0;
      return {
        category,
        count,
        percentage,
        classification_group: meta.classification_group,
        color_hex: meta.color_hex,
      };
    })
    .sort((a, b) => b.count - a.count);

  const topCategory = categoryDistribution.find((c) => c.count > 0) || null;

  const groupDistribution: Array<{
    name: ClassificationGroup;
    value: number;
    percentage: number;
    color: string;
  }> = [
    {
      name: 'Recyclable',
      value: totalRecyclable,
      percentage: totalObjects > 0 ? Math.round((totalRecyclable / totalObjects) * 1000) / 10 : 0,
      color: '#15803D',
    },
    {
      name: 'Biodegradable',
      value: totalBiodegradable,
      percentage:
        totalObjects > 0 ? Math.round((totalBiodegradable / totalObjects) * 1000) / 10 : 0,
      color: '#65A30D',
    },
    {
      name: 'Non-recyclable',
      value: totalNonRecyclable,
      percentage:
        totalObjects > 0 ? Math.round((totalNonRecyclable / totalObjects) * 1000) / 10 : 0,
      color: '#DC2626',
    },
  ];

  // Aggregate daily timeline
  const timelineMap = new Map<
    string,
    {
      date: string;
      images: number;
      objects: number;
      recyclable: number;
      biodegradable: number;
      non_recyclable: number;
    }
  >();

  for (const h of historyDateRows) {
    const dayKey = h.detection_date.slice(0, 10);
    if (!timelineMap.has(dayKey)) {
      timelineMap.set(dayKey, {
        date: dayKey,
        images: 0,
        objects: 0,
        recyclable: 0,
        biodegradable: 0,
        non_recyclable: 0,
      });
    }
    const entry = timelineMap.get(dayKey)!;
    entry.images += 1;
  }

  for (const o of objRows) {
    const dayKey = o.detection_date.slice(0, 10);
    if (!timelineMap.has(dayKey)) {
      timelineMap.set(dayKey, {
        date: dayKey,
        images: 0,
        objects: 0,
        recyclable: 0,
        biodegradable: 0,
        non_recyclable: 0,
      });
    }
    const entry = timelineMap.get(dayKey)!;
    entry.objects += 1;
    const grp = CATEGORY_MAP[normalizeWasteCategory(o.category)].classification_group;
    if (grp === 'Recyclable') entry.recyclable += 1;
    else if (grp === 'Biodegradable') entry.biodegradable += 1;
    else entry.non_recyclable += 1;
  }

  const activityOverTime = Array.from(timelineMap.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  const recentRows = db
    .prepare(
      `SELECT id, user_id, image_path, source_type, detection_date, total_objects, inference_engine, summary_note, created_at
       FROM Detection_History
       WHERE user_id = ?
       ORDER BY detection_date DESC, id DESC
       LIMIT 5`
    )
    .all(userId) as Array<{
    id: number;
    user_id: number;
    image_path: string;
    source_type: string;
    detection_date: string;
    total_objects: number;
    inference_engine: string;
    summary_note: string;
    created_at: string;
  }>;

  res.json({
    range: normalizedRange,
    total_images_analyzed: Number(imageCountRow.total_images) || 0,
    total_objects_detected: totalObjects,
    total_recyclable: totalRecyclable,
    total_biodegradable: totalBiodegradable,
    total_non_recyclable: totalNonRecyclable,
    most_common_waste: topCategory ? topCategory.category : null,
    most_common_count: topCategory ? topCategory.count : 0,
    recyclable_rate:
      totalObjects > 0
        ? Math.round(((totalRecyclable + totalBiodegradable) / totalObjects) * 1000) / 10
        : 0,
    category_distribution: categoryDistribution,
    group_distribution: groupDistribution,
    activity_over_time: activityOverTime,
    recent_detections: recentRows.map(hydrateDetectionRecord),
  });
});

app.get('/api/analytics/categories', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const userId = req.user!.id;
  const rawRange = typeof req.query.range === 'string' ? req.query.range : 'all';
  const { normalizedRange, cutoffIso } = getRangeCutoff(rawRange);
  const dateFilter = cutoffIso ? ' AND h.detection_date >= ?' : '';
  const queryParams: Array<string | number> = cutoffIso ? [userId, cutoffIso] : [userId];

  const rows = db
    .prepare(
      `SELECT o.category, COUNT(*) AS count, AVG(o.confidence) AS avg_confidence
       FROM Detected_Objects o
       INNER JOIN Detection_History h ON h.id = o.detection_id
       WHERE h.user_id = ?${dateFilter}
       GROUP BY o.category
       ORDER BY count DESC`
    )
    .all(...queryParams) as Array<{ category: string; count: number; avg_confidence: number }>;

  const total = rows.reduce((sum, r) => sum + Number(r.count), 0);
  const categories = rows.map((r) => {
    const cat = normalizeWasteCategory(r.category);
    const meta = CATEGORY_MAP[cat];
    const count = Number(r.count);
    return {
      category: cat,
      count,
      percentage: total > 0 ? Math.round((count / total) * 1000) / 10 : 0,
      avg_confidence: Math.round(Number(r.avg_confidence) * 1000) / 1000,
      classification_group: meta.classification_group,
      color_hex: meta.color_hex,
    };
  });

  res.json({ range: normalizedRange, total_objects: total, categories });
});

// ===========================
// WASTE REFERENCE ENDPOINTS
// ===========================

app.get('/api/waste/categories', (_req: Request, res: Response) => {
  const rows = db
    .prepare(
      `SELECT id, category_name, classification_group, description, common_examples,
              decomposition_range, decomposition_factors, environmental_impact,
              recycling_possibility, preparation_method, recycling_instructions,
              reuse_suggestions, environmental_benefit, disposal_method,
              reference_source, color_hex
       FROM Waste_Categories ORDER BY id ASC`
    )
    .all() as Array<Record<string, unknown>>;

  const categories = rows.map((r) => ({
    ...r,
    common_examples: JSON.parse(String(r.common_examples || '[]')),
    recycling_instructions: JSON.parse(String(r.recycling_instructions || '[]')),
    reuse_suggestions: JSON.parse(String(r.reuse_suggestions || '[]')),
  }));

  res.json({
    categories,
    disclaimer: DECOMPOSITION_DISCLAIMER,
  });
});

app.get('/api/waste/recycling-guide', (_req: Request, res: Response) => {
  const rows = db
    .prepare(
      `SELECT id, category_name, classification_group, recycling_possibility,
              preparation_method, recycling_instructions, reuse_suggestions,
              environmental_benefit, disposal_method, reference_source, color_hex
       FROM Waste_Categories ORDER BY id ASC`
    )
    .all() as Array<Record<string, unknown>>;

  const guides = rows.map((r) => ({
    ...r,
    recycling_instructions: JSON.parse(String(r.recycling_instructions || '[]')),
    reuse_suggestions: JSON.parse(String(r.reuse_suggestions || '[]')),
  }));

  res.json({
    guides,
    disclaimer: DECOMPOSITION_DISCLAIMER,
    waste_reduction_tips: [
      'Choose refillable bottles, cloth shopping totes, and reusable food containers to curb single-use plastics.',
      'Rinse and dry recyclable containers briefly so food grease never spoils paper and cardboard bales.',
      'Flatten corrugated shipping boxes to triple bin efficiency and lower collection transport emissions.',
      'Start a small countertop compost caddy for fruit peels, vegetable trimmings, and coffee grounds.',
      'Collect old batteries, chargers, and small electronics in a dedicated e-waste box for quarterly certified drop-off.',
    ],
  });
});

app.get('/api/ml/pipeline-info', (_req: Request, res: Response) => {
  res.json(getMLPipelineStatus());
});

// ===========================
// VITE / STATIC FRONTEND SERVING
// ===========================

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `MACHINE LEARNING BASED SMART WASTE MANAGEMENT AND RECYCLING SYSTEM running on http://0.0.0.0:${PORT}`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
