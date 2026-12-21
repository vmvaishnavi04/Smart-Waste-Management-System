import type {
  AnalyticsSummary,
  DetectionRecord,
  MLPipelineInfo,
  UserProfile,
  WasteCategoryInfo,
} from '../types';

export const PROJECT_TITLE = 'MACHINE LEARNING BASED SMART WASTE MANAGEMENT AND RECYCLING SYSTEM';

// Keep auth token strictly in JS memory (never localStorage/sessionStorage)
let inMemoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryToken;
}

function buildHeaders(extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'SmartWasteClient',
    ...extra,
  };
  if (inMemoryToken) {
    headers['Authorization'] = `Bearer ${inMemoryToken}`;
  }
  return headers;
}

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      ...options,
      credentials: 'include',
      headers: buildHeaders(
        options.body instanceof FormData
          ? (options.headers as Record<string, string> | undefined)
          : { 'Content-Type': 'application/json', ...(options.headers as Record<string, string> | undefined) }
      ),
    });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : 'Network error';
    if (rawMsg.toLowerCase().includes('failed to fetch') || rawMsg.toLowerCase().includes('networkerror')) {
      throw new Error(
        'Could not reach the detection server. Please check your connection, try a smaller image, or try again in a moment.'
      );
    }
    throw new Error(rawMsg);
  }

  const rawText = await res.text();
  let data = {} as { error?: string } & T;
  if (rawText) {
    try {
      data = JSON.parse(rawText) as { error?: string } & T;
    } catch {
      if (!res.ok) {
        throw new Error(`Server returned an unexpected response (HTTP ${res.status}). Please try again.`);
      }
    }
  }
  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export const api = {
  // Authentication
  async register(payload: {
    full_name: string;
    email: string;
    username: string;
    password: string;
    confirm_password: string;
  }): Promise<{ token: string; user: UserProfile }> {
    const res = await requestJson<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  async login(payload: {
    identifier: string;
    password: string;
    remember_me: boolean;
  }): Promise<{ token: string; user: UserProfile }> {
    const res = await requestJson<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  async logout(): Promise<void> {
    try {
      await requestJson('/api/auth/logout', { method: 'POST' });
    } finally {
      setAuthToken(null);
    }
  },

  async forgotPassword(email: string): Promise<{ message: string; local_reset_code?: string }> {
    return requestJson('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(payload: {
    email: string;
    reset_code: string;
    new_password: string;
  }): Promise<{ message: string }> {
    return requestJson('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async getProfile(): Promise<{ user: UserProfile }> {
    return requestJson('/api/auth/profile');
  },

  async updateProfile(payload: {
    full_name: string;
    email: string;
    username: string;
  }): Promise<{ message: string; user: UserProfile }> {
    return requestJson('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async changePassword(payload: {
    current_password: string;
    new_password: string;
  }): Promise<{ message: string }> {
    return requestJson('/api/auth/password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async updatePreferences(payload: {
    theme_preference?: 'light' | 'dark';
    notifications_enabled?: boolean;
  }): Promise<{ message: string; user: UserProfile }> {
    return requestJson('/api/auth/preferences', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  // Detection
  async detectUpload(
    file: File,
    confidenceThreshold: number
  ): Promise<{ detection: DetectionRecord; disclaimer: string }> {
    const form = new FormData();
    form.append('image', file);
    form.append('confidence_threshold', String(confidenceThreshold));
    return requestJson('/api/detect/upload', {
      method: 'POST',
      body: form,
    });
  },

  async detectLive(
    imageDataUrl: string,
    confidenceThreshold: number
  ): Promise<{ detection: DetectionRecord; disclaimer: string }> {
    return requestJson('/api/detect/live', {
      method: 'POST',
      body: JSON.stringify({
        image_data: imageDataUrl,
        confidence_threshold: confidenceThreshold,
      }),
    });
  },

  async fetchProtectedImageBlob(imagePath: string): Promise<Blob> {
    const res = await fetch(imagePath, {
      credentials: 'include',
      headers: buildHeaders(),
    });
    if (!res.ok) {
      throw new Error('Could not load protected detection image.');
    }
    return res.blob();
  },

  // History
  async getHistory(params?: {
    category?: string;
    search?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<{ history: DetectionRecord[] }> {
    const qs = new URLSearchParams();
    if (params?.category && params.category !== 'All') qs.set('category', params.category);
    if (params?.search) qs.set('search', params.search);
    if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
    if (params?.dateTo) qs.set('dateTo', params.dateTo);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return requestJson(`/api/detect/history${suffix}`);
  },

  async getHistoryDetail(id: number): Promise<{ detection: DetectionRecord }> {
    return requestJson(`/api/detect/history/${id}`);
  },

  async deleteHistoryItem(id: number): Promise<{ message: string }> {
    return requestJson(`/api/detect/history/${id}`, { method: 'DELETE' });
  },

  async clearHistory(): Promise<{ message: string }> {
    return requestJson('/api/detect/history', { method: 'DELETE' });
  },

  // Analytics
  async getAnalyticsSummary(
    range: 'today' | '7d' | '30d' | 'all' = 'all'
  ): Promise<AnalyticsSummary> {
    return requestJson(`/api/analytics/summary?range=${encodeURIComponent(range)}`);
  },

  // Reference Data
  async getWasteCategories(): Promise<{ categories: WasteCategoryInfo[]; disclaimer: string }> {
    return requestJson('/api/waste/categories');
  },

  async getRecyclingGuide(): Promise<{
    guides: WasteCategoryInfo[];
    disclaimer: string;
    waste_reduction_tips: string[];
  }> {
    return requestJson('/api/waste/recycling-guide');
  },

  async getMLPipelineInfo(): Promise<MLPipelineInfo> {
    return requestJson('/api/ml/pipeline-info');
  },
};
