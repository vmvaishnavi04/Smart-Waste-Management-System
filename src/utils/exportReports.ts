import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { DetectionRecord, UserProfile } from '../types';
import { api, PROJECT_TITLE } from '../services/api';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  // Neutralize spreadsheet formula prefixes
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function exportDetectionToCSV(detection: DetectionRecord, user: UserProfile): void {
  const headerLines = [
    ['Project Title', PROJECT_TITLE],
    ['User', `${user.full_name} (${user.email})`],
    ['Report Generated', new Date().toLocaleString()],
    ['Detection ID', detection.id],
    ['Detection Date', new Date(detection.detection_date).toLocaleString()],
    ['Source', detection.source_type === 'camera' ? 'Live Camera Capture' : 'Image Upload'],
    ['Total Objects Detected', detection.total_objects],
    ['Inference Engine', detection.inference_engine],
    [],
    [
      'Object #',
      'Detected Object',
      'Waste Category',
      'Group',
      'Confidence (%)',
      'Estimated Decomposition Range',
      'Recommended Disposal Method',
      'Preparation Method',
      'Reference Source',
    ],
  ];

  const objectRows = detection.detected_objects.map((obj, idx) => [
    idx + 1,
    obj.object_name,
    obj.category,
    obj.classification_group,
    (obj.confidence * 100).toFixed(1),
    obj.decomposition_estimate,
    obj.recycling_method,
    obj.preparation_method,
    obj.reference_source,
  ]);

  const distributionRows = [
    [],
    ['Category Distribution Summary'],
    ['Category', 'Object Count', 'Percentage (%)', 'Classification Group'],
    ...detection.category_distribution.map((c) => [
      c.category,
      c.count,
      c.percentage.toFixed(1),
      c.classification_group,
    ]),
  ];

  const csvContent = [...headerLines, ...objectRows, ...distributionRows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `waste-detection-report-${detection.id}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportHistoryListToCSV(history: DetectionRecord[], user: UserProfile): void {
  const rows: Array<Array<string | number>> = [
    ['Project Title', PROJECT_TITLE],
    ['User', `${user.full_name} (${user.email})`],
    ['Report Generated', new Date().toLocaleString()],
    ['Total Analyses', history.length],
    [],
    [
      'Detection ID',
      'Date & Time',
      'Source',
      'Total Objects',
      'Categories Detected',
      'Summary Note',
    ],
  ];

  for (const rec of history) {
    const catSummary =
      rec.category_distribution.length > 0
        ? rec.category_distribution.map((c) => `${c.category}: ${c.count} (${c.percentage}%)`).join('; ')
        : 'None detected';
    rows.push([
      rec.id,
      new Date(rec.detection_date).toLocaleString(),
      rec.source_type === 'camera' ? 'Live Camera' : 'Image Upload',
      rec.total_objects,
      catSummary,
      rec.summary_note || '',
    ]);
  }

  const csvContent = rows.map((r) => r.map(escapeCsvCell).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `smart-waste-history-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

async function renderAnnotatedImageDataUrl(detection: DetectionRecord): Promise<string | null> {
  try {
    const blob = await api.fetchProtectedImageBlob(detection.image_path);
    const objectUrl = URL.createObjectURL(blob);
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Image decode failed'));
        el.src = objectUrl;
      });

      const maxW = 900;
      const scale = Math.min(1, maxW / img.naturalWidth);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      // Draw bounding boxes cleanly onto the exported report image
      const palette: Record<string, string> = {
        Plastic: '#2563EB',
        Paper: '#0D9488',
        Cardboard: '#B45309',
        Glass: '#0284C7',
        Metal: '#475569',
        'Organic waste': '#16A34A',
        'E-waste': '#DC2626',
        'Textile waste': '#7C3AED',
        'Other / Unknown waste': '#64748B',
      };

      for (const obj of detection.detected_objects) {
        const x = (obj.bbox.x / 100) * canvas.width;
        const y = (obj.bbox.y / 100) * canvas.height;
        const w = (obj.bbox.width / 100) * canvas.width;
        const h = (obj.bbox.height / 100) * canvas.height;
        const color = palette[obj.category] || '#15803D';

        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, w, h);

        const label = `${obj.category} (${Math.round(obj.confidence * 100)}%)`;
        ctx.font = '600 13px sans-serif';
        const textW = ctx.measureText(label).width;
        const labelY = Math.max(20, y);
        ctx.fillStyle = color;
        ctx.fillRect(x, labelY - 20, textW + 12, 20);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(label, x + 6, labelY - 5);
      }

      return canvas.toDataURL('image/jpeg', 0.88);
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  } catch {
    return null;
  }
}

export async function exportDetectionToPDF(
  detection: DetectionRecord,
  user: UserProfile
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 14;

  // Forest green banner header
  doc.setFillColor(12, 41, 28);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(PROJECT_TITLE, margin, 11, { maxWidth: pageW - margin * 2 });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(187, 247, 208);
  doc.text(
    `Waste Detection & Segregation Analysis Report  |  Record #${detection.id}`,
    margin,
    22
  );

  // User & metadata block
  let cursorY = 36;
  doc.setTextColor(15, 36, 25);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('User Details:', margin, cursorY);
  doc.setFont('helvetica', 'normal');
  doc.text(`${user.full_name} (@${user.username})  |  ${user.email}`, margin + 25, cursorY);

  cursorY += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.text('Report Date:', margin, cursorY);
  doc.setFont('helvetica', 'normal');
  doc.text(new Date().toLocaleString(), margin + 25, cursorY);

  cursorY += 5.5;
  doc.setFont('helvetica', 'bold');
  doc.text('Analyzed On:', margin, cursorY);
  doc.setFont('helvetica', 'normal');
  doc.text(
    `${new Date(detection.detection_date).toLocaleString()}  |  Source: ${
      detection.source_type === 'camera' ? 'Live Camera' : 'Image Upload'
    }  |  Total Objects: ${detection.total_objects}`,
    margin + 25,
    cursorY
  );

  // Annotated image + Graphical Category Bar Chart side-by-side
  cursorY += 8;
  const annotatedImg = await renderAnnotatedImageDataUrl(detection);
  if (annotatedImg) {
    doc.addImage(annotatedImg, 'JPEG', margin, cursorY, 92, 66);
  } else {
    doc.setDrawColor(200, 215, 205);
    doc.rect(margin, cursorY, 92, 66);
    doc.text('Image preview unavailable', margin + 22, cursorY + 34);
  }

  // Right column: Graphical Category Percentage Bars
  const chartX = margin + 98;
  const chartW = pageW - chartX - margin;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 36, 25);
  doc.text('Category-Wise Distribution', chartX, cursorY + 4);

  let barY = cursorY + 11;
  if (detection.category_distribution.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(90, 105, 95);
    doc.text('No waste objects detected in this capture.', chartX, barY);
  } else {
    for (const item of detection.category_distribution.slice(0, 7)) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(15, 36, 25);
      doc.text(`${item.category}`, chartX, barY);
      doc.text(`${item.count} (${item.percentage}%)`, chartX + chartW, barY, { align: 'right' });

      // Track
      doc.setFillColor(232, 240, 235);
      doc.rect(chartX, barY + 1.5, chartW, 3, 'F');
      // Bar fill
      doc.setFillColor(21, 128, 61);
      doc.rect(chartX, barY + 1.5, Math.max(2, (chartW * item.percentage) / 100), 3, 'F');
      barY += 8.2;
    }
  }

  cursorY += 74;

  // Detected objects table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 36, 25);
  doc.text('Segregated Waste Objects & Recommendations', margin, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    margin: { left: margin, right: margin },
    head: [['#', 'Detected Item', 'Category', 'Conf.', 'Decomposition Estimate', 'Disposal & Recycling']],
    body:
      detection.detected_objects.length > 0
        ? detection.detected_objects.map((obj, idx) => [
            String(idx + 1),
            obj.object_name,
            `${obj.category}\n(${obj.classification_group})`,
            `${(obj.confidence * 100).toFixed(1)}%`,
            obj.decomposition_estimate,
            `${obj.recycling_method}\nPrep: ${obj.preparation_method}`,
          ])
        : [['-', 'No recognizable waste objects detected', '-', '-', '-', '-']],
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      textColor: [15, 36, 25],
      lineColor: [218, 228, 222],
      lineWidth: 0.2,
    },
    headStyles: {
      fillColor: [21, 128, 61],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
    },
    columnStyles: {
      0: { cellWidth: 8 },
      1: { cellWidth: 32 },
      2: { cellWidth: 26 },
      3: { cellWidth: 14 },
      4: { cellWidth: 42 },
      5: { cellWidth: 60 },
    },
  });

  // Footer disclaimer
  const finalY =
    (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? 250;
  const noteY = Math.min(doc.internal.pageSize.getHeight() - 18, finalY + 10);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.5);
  doc.setTextColor(75, 95, 85);
  doc.text(
    'Scientific Note: Decomposition ranges are approximate estimates (US EPA, NOAA Marine Debris Program, UNEP) that vary by temperature, moisture, oxygen, material composition, and landfill vs. composting conditions. Decomposition duration is distinct from recycling turnaround time.',
    margin,
    noteY,
    { maxWidth: pageW - margin * 2 }
  );

  doc.save(`smart-waste-report-${detection.id}.pdf`);
}
