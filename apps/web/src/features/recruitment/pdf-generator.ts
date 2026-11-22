import type { RecruitmentProfileData, RecruitmentTemplateKind } from './types';

const A4_WIDTH_PT = 595.28;
const A4_HEIGHT_PT = 841.89;
const CANVAS_WIDTH = 1654; // 200 DPI A4 width
const CANVAS_HEIGHT = 2339; // 200 DPI A4 height
const MARGIN_X = 112;
const TOP_Y = 104;
const BOTTOM_LIMIT_Y = CANVAS_HEIGHT - 104;
const CONTENT_WIDTH = CANVAS_WIDTH - MARGIN_X * 2;
const DOC_FONT = '"Times New Roman", Times, Georgia, serif';

export function slugifyVietnamese(value: string): string {
  const cleaned = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'cong-nhan';
}

export function buildPdfFilename(
  profile: RecruitmentProfileData,
  kind: RecruitmentTemplateKind,
): string {
  const nameSlug = slugifyVietnamese(profile.fullName.trim());
  const prefix =
    kind === 'so-yeu-ly-lich'
      ? 'so-yeu-ly-lich'
      : kind === 'don-xin-viec'
        ? 'don-xin-viec'
        : 'bo-ho-so-xin-viec';
  return `${prefix}-${nameSlug}.pdf`;
}

export interface RenderedJpegPage {
  jpegBytes: Uint8Array;
  widthPx: number;
  heightPx: number;
}

export function assembleJpegPagesIntoPdf(pages: RenderedJpegPage[]): Uint8Array {
  if (pages.length === 0) {
    throw new Error('At least one page is required to build a PDF document.');
  }

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;
  const offsets: number[] = [0];

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    offset += bytes.byteLength;
  };
  const pushText = (text: string) => {
    pushBytes(encoder.encode(text));
  };

  pushBytes(
    new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a,
    ]),
  );

  offsets[1] = offset;
  pushText('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  const pageObjectIds = pages.map((_, idx) => 3 + idx * 3);
  offsets[2] = offset;
  pushText(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`,
  );

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const pageObjId = 3 + i * 3;
    const contentObjId = pageObjId + 1;
    const imageObjId = pageObjId + 2;
    const imgName = `/Im${i + 1}`;

    offsets[pageObjId] = offset;
    pushText(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_WIDTH_PT.toFixed(2)} ${A4_HEIGHT_PT.toFixed(2)}] /Resources << /XObject << ${imgName} ${imageObjId} 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`,
    );

    const contentStream = `q ${A4_WIDTH_PT.toFixed(2)} 0 0 ${A4_HEIGHT_PT.toFixed(2)} 0 0 cm ${imgName} Do Q\n`;
    const contentBytes = encoder.encode(contentStream);
    offsets[contentObjId] = offset;
    pushText(`${contentObjId} 0 obj\n<< /Length ${contentBytes.byteLength} >>\nstream\n`);
    pushBytes(contentBytes);
    pushText('endstream\nendobj\n');

    offsets[imageObjId] = offset;
    pushText(
      `${imageObjId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${page.widthPx} /Height ${page.heightPx} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegBytes.byteLength} >>\nstream\n`,
    );
    pushBytes(page.jpegBytes);
    pushText('\nendstream\nendobj\n');
  }

  const totalObjects = 2 + pages.length * 3;
  const xrefOffset = offset;
  pushText(`xref\n0 ${totalObjects + 1}\n`);
  pushText('0000000000 65535 f \n');
  for (let id = 1; id <= totalObjects; id++) {
    pushText(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }
  pushText(
    `trailer\n<< /Size ${totalObjects + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  );

  const output = new Uint8Array(offset);
  let cursor = 0;
  for (const chunk of chunks) {
    output.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  return output;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64Index = dataUrl.indexOf(';base64,');
  if (base64Index === -1) {
    throw new Error('Expected base64 data URL.');
  }
  const base64 = dataUrl.slice(base64Index + 8);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function createA4Canvas(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không thể khởi tạo bộ vẽ PDF trên trình duyệt này.');
  }
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#111827';
  ctx.textBaseline = 'alphabetic';
  return { canvas, ctx };
}

function wrapTextLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const normalized = text.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [''];
  const paragraphs = normalized.split('\n');
  const lines: string[] = [];

  for (const paragraph of paragraphs) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      lines.push('');
      continue;
    }
    let currentLine = words[0];
    for (let i = 1; i < words.length; i++) {
      const candidate = `${currentLine} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        currentLine = candidate;
      } else {
        lines.push(currentLine);
        currentLine = words[i];
      }
    }
    lines.push(currentLine);
  }
  return lines;
}

function drawDottedLine(ctx: CanvasRenderingContext2D, startX: number, endX: number, y: number) {
  if (endX - startX < 18) return;
  ctx.save();
  ctx.strokeStyle = '#9ca3af';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([3, 6]);
  ctx.beginPath();
  ctx.moveTo(startX, y - 4);
  ctx.lineTo(endX, y - 4);
  ctx.stroke();
  ctx.restore();
}

function drawLabeledField(
  ctx: CanvasRenderingContext2D,
  label: string,
  value: string,
  x: number,
  y: number,
  maxWidth: number,
  options?: { uppercaseValue?: boolean; boldValue?: boolean; lineHeight?: number },
): number {
  const lineHeight = options?.lineHeight ?? 43;
  ctx.font = `400 25px ${DOC_FONT}`;
  ctx.fillStyle = '#111827';
  ctx.fillText(label, x, y);
  const labelWidth = ctx.measureText(`${label} `).width;
  const val = (options?.uppercaseValue ? value.toUpperCase() : value).trim();

  if (!val) {
    drawDottedLine(ctx, x + labelWidth, x + maxWidth, y);
    return y + lineHeight;
  }

  ctx.font = `${options?.boldValue ? '700' : '600'} 25px ${DOC_FONT}`;
  const firstLineMaxWidth = Math.max(110, maxWidth - labelWidth - 8);
  const words = val.split(/\s+/);
  let firstLine = '';
  let restIndex = 0;

  for (let i = 0; i < words.length; i++) {
    const candidate = firstLine ? `${firstLine} ${words[i]}` : words[i];
    if (ctx.measureText(candidate).width <= firstLineMaxWidth || !firstLine) {
      firstLine = candidate;
      restIndex = i + 1;
    } else {
      break;
    }
  }

  ctx.fillText(firstLine, x + labelWidth, y);
  const firstValWidth = ctx.measureText(firstLine).width;
  drawDottedLine(ctx, x + labelWidth + firstValWidth + 8, x + maxWidth, y);

  let currentY = y + lineHeight;
  if (restIndex < words.length) {
    const remainingText = words.slice(restIndex).join(' ');
    const extraLines = wrapTextLines(ctx, remainingText, maxWidth);
    for (const line of extraLines) {
      ctx.fillText(line, x, currentY);
      const w = ctx.measureText(line).width;
      drawDottedLine(ctx, x + w + 8, x + maxWidth, currentY);
      currentY += lineHeight;
    }
  }

  return currentY;
}

async function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function renderSoYeuLyLichCanvases(
  profile: RecruitmentProfileData,
): Promise<HTMLCanvasElement[]> {
  const pages: HTMLCanvasElement[] = [];
  let { canvas, ctx } = createA4Canvas();
  pages.push(canvas);

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > BOTTOM_LIMIT_Y) {
      const next = createA4Canvas();
      canvas = next.canvas;
      ctx = next.ctx;
      pages.push(canvas);
      y = TOP_Y;
    }
  };

  let y = TOP_Y;

  // Khung ảnh 4x6 bên trái
  const photoX = MARGIN_X;
  const photoY = y;
  const photoW = 195;
  const photoH = 275;

  ctx.save();
  ctx.strokeStyle = '#374151';
  ctx.lineWidth = 2;
  ctx.strokeRect(photoX, photoY, photoW, photoH);

  if (profile.portraitDataUrl) {
    const img = await loadImageElement(profile.portraitDataUrl);
    if (img && img.width > 0 && img.height > 0) {
      const scale = Math.max(photoW / img.width, photoH / img.height);
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const offsetX = photoX + (photoW - drawW) / 2;
      const offsetY = photoY + (photoH - drawH) / 2;
      ctx.beginPath();
      ctx.rect(photoX + 2, photoY + 2, photoW - 4, photoH - 4);
      ctx.clip();
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    }
  } else {
    ctx.fillStyle = '#4b5563';
    ctx.textAlign = 'center';
    ctx.font = `700 22px ${DOC_FONT}`;
    ctx.fillText('Ảnh 4x6', photoX + photoW / 2, photoY + 125);
    ctx.font = `italic 19px ${DOC_FONT}`;
    ctx.fillText('(Đóng dấu giáp lai)', photoX + photoW / 2, photoY + 160);
  }
  ctx.restore();

  // Quốc hiệu & Tiêu ngữ
  const headerCenterX = photoX + photoW + (CANVAS_WIDTH - MARGIN_X - (photoX + photoW)) / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#111827';
  ctx.font = `700 28px ${DOC_FONT}`;
  ctx.fillText('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', headerCenterX, y + 40);
  ctx.font = `700 26px ${DOC_FONT}`;
  ctx.fillText('Độc lập – Tự do – Hạnh phúc', headerCenterX, y + 80);

  ctx.beginPath();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2;
  ctx.moveTo(headerCenterX - 170, y + 96);
  ctx.lineTo(headerCenterX + 170, y + 96);
  ctx.stroke();

  ctx.font = `700 40px ${DOC_FONT}`;
  ctx.fillText('SƠ YẾU LÝ LỊCH TỰ THUẬT', headerCenterX, y + 185);

  ctx.textAlign = 'left';
  y = photoY + photoH + 42;

  // I. THÔNG TIN BẢN THÂN (16 mục chuẩn)
  ctx.font = `700 27px ${DOC_FONT}`;
  ctx.fillText('I. THÔNG TIN BẢN THÂN', MARGIN_X, y);
  y += 42;

  drawLabeledField(
    ctx,
    '1. Họ và tên (IN HOA):',
    profile.fullName,
    MARGIN_X,
    y,
    CONTENT_WIDTH * 0.72,
    { uppercaseValue: true, boldValue: true },
  );
  y = drawLabeledField(
    ctx,
    '2. Giới tính:',
    profile.gender,
    MARGIN_X + CONTENT_WIDTH * 0.74,
    y,
    CONTENT_WIDTH * 0.26,
  );

  drawLabeledField(ctx, '3. Sinh ngày:', profile.birthDate, MARGIN_X, y, CONTENT_WIDTH * 0.38);
  y = drawLabeledField(
    ctx,
    '4. Nơi sinh:',
    profile.birthPlace,
    MARGIN_X + CONTENT_WIDTH * 0.4,
    y,
    CONTENT_WIDTH * 0.6,
  );

  y = drawLabeledField(ctx, '5. Nguyên quán:', profile.hometown, MARGIN_X, y, CONTENT_WIDTH);
  y = drawLabeledField(
    ctx,
    '6. Nơi đăng ký thường trú:',
    profile.permanentAddress,
    MARGIN_X,
    y,
    CONTENT_WIDTH,
  );
  y = drawLabeledField(
    ctx,
    '7. Chỗ ở hiện nay:',
    profile.currentAddress,
    MARGIN_X,
    y,
    CONTENT_WIDTH,
  );

  drawLabeledField(ctx, '8. Điện thoại:', profile.phone, MARGIN_X, y, CONTENT_WIDTH * 0.36, {
    boldValue: true,
  });
  drawLabeledField(
    ctx,
    '9. Dân tộc:',
    profile.ethnicity,
    MARGIN_X + CONTENT_WIDTH * 0.38,
    y,
    CONTENT_WIDTH * 0.19,
  );
  drawLabeledField(
    ctx,
    '10. Tôn giáo:',
    profile.religion,
    MARGIN_X + CONTENT_WIDTH * 0.59,
    y,
    CONTENT_WIDTH * 0.19,
  );
  y = drawLabeledField(
    ctx,
    '11. Quốc tịch:',
    profile.nationality || 'Việt Nam',
    MARGIN_X + CONTENT_WIDTH * 0.8,
    y,
    CONTENT_WIDTH * 0.2,
  );

  drawLabeledField(ctx, '12. Số CCCD:', profile.idNumber, MARGIN_X, y, CONTENT_WIDTH * 0.38, {
    boldValue: true,
  });
  drawLabeledField(
    ctx,
    'Ngày cấp:',
    profile.idIssueDate,
    MARGIN_X + CONTENT_WIDTH * 0.4,
    y,
    CONTENT_WIDTH * 0.24,
  );
  y = drawLabeledField(
    ctx,
    'Nơi cấp:',
    profile.idIssuedBy,
    MARGIN_X + CONTENT_WIDTH * 0.66,
    y,
    CONTENT_WIDTH * 0.34,
  );

  drawLabeledField(
    ctx,
    '13. Trình độ văn hóa:',
    profile.educationLevel,
    MARGIN_X,
    y,
    CONTENT_WIDTH * 0.32,
  );
  drawLabeledField(
    ctx,
    '14. Chuyên môn:',
    profile.professionalSkill,
    MARGIN_X + CONTENT_WIDTH * 0.34,
    y,
    CONTENT_WIDTH * 0.36,
  );
  y = drawLabeledField(
    ctx,
    '15. Sức khỏe:',
    profile.healthStatus,
    MARGIN_X + CONTENT_WIDTH * 0.72,
    y,
    CONTENT_WIDTH * 0.28,
  );

  drawLabeledField(
    ctx,
    '16. Ngày vào Đoàn TNCS HCM:',
    profile.youthUnionDate,
    MARGIN_X,
    y,
    CONTENT_WIDTH * 0.52,
  );
  y = drawLabeledField(
    ctx,
    'Ngày vào Đảng CSVN (nếu có):',
    profile.partyJoinDate || 'Không',
    MARGIN_X + CONTENT_WIDTH * 0.54,
    y,
    CONTENT_WIDTH * 0.46,
  );

  y += 12;

  // II. HOÀN CẢNH GIA ĐÌNH
  ensureSpace(210);
  ctx.font = `700 27px ${DOC_FONT}`;
  ctx.fillStyle = '#111827';
  ctx.fillText('II. HOÀN CẢNH GIA ĐÌNH (Cha, Mẹ, Vợ/Chồng, Con, Anh chị em ruột)', MARGIN_X, y);
  y += 20;

  const famCols = [
    { header: 'Quan hệ', width: Math.round(CONTENT_WIDTH * 0.16) },
    { header: 'Họ và tên', width: Math.round(CONTENT_WIDTH * 0.27) },
    { header: 'Năm sinh', width: Math.round(CONTENT_WIDTH * 0.13) },
    {
      header: 'Nghề nghiệp, nơi công tác / chỗ ở hiện nay',
      width:
        CONTENT_WIDTH -
        Math.round(CONTENT_WIDTH * 0.16) -
        Math.round(CONTENT_WIDTH * 0.27) -
        Math.round(CONTENT_WIDTH * 0.13),
    },
  ];

  const drawTableHeader = (cols: { header: string; width: number }[]) => {
    const headerH = 50;
    let cellX = MARGIN_X;
    ctx.fillStyle = '#f3f4f6';
    ctx.fillRect(MARGIN_X, y, CONTENT_WIDTH, headerH);
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1.8;
    ctx.font = `700 23px ${DOC_FONT}`;
    ctx.fillStyle = '#111827';
    for (const col of cols) {
      ctx.strokeRect(cellX, y, col.width, headerH);
      ctx.fillText(col.header, cellX + 12, y + 33);
      cellX += col.width;
    }
    y += headerH;
  };

  drawTableHeader(famCols);

  for (const member of profile.familyMembers) {
    ctx.font = `400 23px ${DOC_FONT}`;
    const cellTexts = [
      member.relation,
      member.fullName,
      member.birthYear,
      member.occupationAndAddress,
    ];
    const wrappedCells = cellTexts.map((txt, idx) =>
      wrapTextLines(ctx, txt, famCols[idx].width - 24),
    );
    const maxLines = Math.max(1, ...wrappedCells.map((lines) => lines.length));
    const rowH = Math.max(48, maxLines * 31 + 16);

    ensureSpace(rowH + 10);
    let cellX = MARGIN_X;
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1.5;
    for (let c = 0; c < famCols.length; c++) {
      ctx.strokeRect(cellX, y, famCols[c].width, rowH);
      ctx.font = c === 1 ? `600 23px ${DOC_FONT}` : `400 23px ${DOC_FONT}`;
      ctx.fillStyle = '#111827';
      wrappedCells[c].forEach((line, lineIdx) => {
        ctx.fillText(line, cellX + 12, y + 31 + lineIdx * 31);
      });
      cellX += famCols[c].width;
    }
    y += rowH;
  }

  y += 34;

  // III. QUÁ TRÌNH HỌC TẬP VÀ LÀM VIỆC
  ensureSpace(190);
  ctx.font = `700 27px ${DOC_FONT}`;
  ctx.fillStyle = '#111827';
  ctx.fillText('III. QUÁ TRÌNH HỌC TẬP VÀ LÀM VIỆC', MARGIN_X, y);
  y += 20;

  const workCols = [
    { header: 'Từ tháng/năm đến tháng/năm', width: Math.round(CONTENT_WIDTH * 0.25) },
    { header: 'Nơi học tập / Công ty, đơn vị làm việc', width: Math.round(CONTENT_WIDTH * 0.42) },
    {
      header: 'Công việc / Chức vụ đảm nhận',
      width: CONTENT_WIDTH - Math.round(CONTENT_WIDTH * 0.25) - Math.round(CONTENT_WIDTH * 0.42),
    },
  ];

  drawTableHeader(workCols);

  for (const item of profile.workHistory) {
    ctx.font = `400 23px ${DOC_FONT}`;
    const cellTexts = [item.period, item.organization, item.roleAndDuties];
    const wrappedCells = cellTexts.map((txt, idx) =>
      wrapTextLines(ctx, txt, workCols[idx].width - 24),
    );
    const maxLines = Math.max(1, ...wrappedCells.map((lines) => lines.length));
    const rowH = Math.max(48, maxLines * 31 + 16);

    ensureSpace(rowH + 10);
    let cellX = MARGIN_X;
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1.5;
    for (let c = 0; c < workCols.length; c++) {
      ctx.strokeRect(cellX, y, workCols[c].width, rowH);
      ctx.font = `400 23px ${DOC_FONT}`;
      ctx.fillStyle = '#111827';
      wrappedCells[c].forEach((line, lineIdx) => {
        ctx.fillText(line, cellX + 12, y + 31 + lineIdx * 31);
      });
      cellX += workCols[c].width;
    }
    y += rowH;
  }

  y += 34;

  // IV. KHEN THƯỞNG VÀ KỶ LUẬT + V. LỜI CAM ĐOAN
  ensureSpace(310);
  ctx.font = `700 27px ${DOC_FONT}`;
  ctx.fillText('IV. KHEN THƯỞNG VÀ KỶ LUẬT', MARGIN_X, y);
  y += 38;

  drawLabeledField(
    ctx,
    '- Khen thưởng:',
    profile.rewards || 'Không',
    MARGIN_X,
    y,
    CONTENT_WIDTH * 0.5,
  );
  y = drawLabeledField(
    ctx,
    '- Kỷ luật:',
    profile.discipline || 'Không',
    MARGIN_X + CONTENT_WIDTH * 0.52,
    y,
    CONTENT_WIDTH * 0.48,
  );

  y += 6;
  ctx.font = `700 27px ${DOC_FONT}`;
  ctx.fillText('V. LỜI CAM ĐOAN', MARGIN_X, y);
  y += 36;

  ctx.font = `400 24px ${DOC_FONT}`;
  const pledge =
    'Tôi xin cam đoan bản khai Sơ yếu lý lịch trên đây là đúng sự thật. Nếu có điều gì không đúng, tôi xin chịu hoàn toàn trách nhiệm trước pháp luật và quy định của đơn vị.';
  for (const line of wrapTextLines(ctx, pledge, CONTENT_WIDTH)) {
    ctx.fillText(line, MARGIN_X, y);
    y += 34;
  }

  y += 18;
  const leftCenterX = MARGIN_X + CONTENT_WIDTH * 0.25;
  const rightCenterX = MARGIN_X + CONTENT_WIDTH * 0.75;
  const loc = profile.signingLocation.trim() || '................';
  const d = profile.signingDay.trim() || '....';
  const m = profile.signingMonth.trim() || '....';
  const yr = profile.signingYear.trim() || '2026';

  ctx.textAlign = 'center';
  ctx.font = `italic 23px ${DOC_FONT}`;
  ctx.fillText(`${loc}, ngày ${d} tháng ${m} năm ${yr}`, rightCenterX, y);
  y += 36;

  ctx.font = `700 25px ${DOC_FONT}`;
  ctx.fillText('XÁC NHẬN CỦA UBND XÃ, PHƯỜNG', leftCenterX, y);
  ctx.fillText('NGƯỜI KHAI LÝ LỊCH', rightCenterX, y);
  y += 30;

  ctx.font = `italic 21px ${DOC_FONT}`;
  ctx.fillStyle = '#374151';
  ctx.fillText('(Ký, ghi rõ họ tên và đóng dấu)', leftCenterX, y);
  ctx.fillText('(Ký và ghi rõ họ tên)', rightCenterX, y);

  if (profile.fullName.trim()) {
    ctx.font = `700 25px ${DOC_FONT}`;
    ctx.fillStyle = '#111827';
    ctx.fillText(profile.fullName.trim(), rightCenterX, Math.min(BOTTOM_LIMIT_Y, y + 120));
  }

  ctx.textAlign = 'left';
  return pages;
}

function renderDonXinViecCanvases(profile: RecruitmentProfileData): HTMLCanvasElement[] {
  const pages: HTMLCanvasElement[] = [];
  let { canvas, ctx } = createA4Canvas();
  pages.push(canvas);

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > BOTTOM_LIMIT_Y) {
      const next = createA4Canvas();
      canvas = next.canvas;
      ctx = next.ctx;
      pages.push(canvas);
      y = TOP_Y;
    }
  };

  let y = TOP_Y + 10;
  const centerX = CANVAS_WIDTH / 2;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#111827';
  ctx.font = `700 29px ${DOC_FONT}`;
  ctx.fillText('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', centerX, y);
  y += 40;
  ctx.font = `700 27px ${DOC_FONT}`;
  ctx.fillText('Độc lập – Tự do – Hạnh phúc', centerX, y);
  y += 18;

  ctx.beginPath();
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2.2;
  ctx.moveTo(centerX - 180, y);
  ctx.lineTo(centerX + 180, y);
  ctx.stroke();

  y += 76;
  ctx.font = `700 42px ${DOC_FONT}`;
  ctx.fillText('ĐƠN XIN VIỆC', centerX, y);

  y += 56;
  ctx.textAlign = 'left';

  ctx.font = `700 26px ${DOC_FONT}`;
  ctx.fillText('Kính gửi:', MARGIN_X + 30, y);
  y = drawLabeledField(
    ctx,
    '- Ban Giám đốc Công ty:',
    profile.targetCompany,
    MARGIN_X + 165,
    y,
    CONTENT_WIDTH - 165,
    { boldValue: true },
  );
  y = drawLabeledField(
    ctx,
    '- Bộ phận nhận hồ sơ:',
    profile.targetDepartment || 'Ban Giám đốc và Phòng Nhân sự',
    MARGIN_X + 165,
    y,
    CONTENT_WIDTH - 165,
  );

  y += 12;

  drawLabeledField(
    ctx,
    'Tên tôi là (IN HOA):',
    profile.fullName,
    MARGIN_X,
    y,
    CONTENT_WIDTH * 0.72,
    { uppercaseValue: true, boldValue: true },
  );
  y = drawLabeledField(
    ctx,
    'Giới tính:',
    profile.gender,
    MARGIN_X + CONTENT_WIDTH * 0.74,
    y,
    CONTENT_WIDTH * 0.26,
  );

  drawLabeledField(ctx, 'Sinh ngày:', profile.birthDate, MARGIN_X, y, CONTENT_WIDTH * 0.38);
  y = drawLabeledField(
    ctx,
    'Nơi sinh:',
    profile.birthPlace,
    MARGIN_X + CONTENT_WIDTH * 0.4,
    y,
    CONTENT_WIDTH * 0.6,
  );

  drawLabeledField(ctx, 'Số CCCD:', profile.idNumber, MARGIN_X, y, CONTENT_WIDTH * 0.38, {
    boldValue: true,
  });
  drawLabeledField(
    ctx,
    'Ngày cấp:',
    profile.idIssueDate,
    MARGIN_X + CONTENT_WIDTH * 0.4,
    y,
    CONTENT_WIDTH * 0.24,
  );
  y = drawLabeledField(
    ctx,
    'Nơi cấp:',
    profile.idIssuedBy,
    MARGIN_X + CONTENT_WIDTH * 0.66,
    y,
    CONTENT_WIDTH * 0.34,
  );

  y = drawLabeledField(
    ctx,
    'Nơi đăng ký thường trú:',
    profile.permanentAddress,
    MARGIN_X,
    y,
    CONTENT_WIDTH,
  );
  y = drawLabeledField(ctx, 'Chỗ ở hiện nay:', profile.currentAddress, MARGIN_X, y, CONTENT_WIDTH);

  drawLabeledField(ctx, 'Điện thoại:', profile.phone, MARGIN_X, y, CONTENT_WIDTH * 0.36, {
    boldValue: true,
  });
  drawLabeledField(
    ctx,
    'Trình độ văn hóa:',
    profile.educationLevel,
    MARGIN_X + CONTENT_WIDTH * 0.38,
    y,
    CONTENT_WIDTH * 0.26,
  );
  y = drawLabeledField(
    ctx,
    'Chuyên môn:',
    profile.professionalSkill,
    MARGIN_X + CONTENT_WIDTH * 0.66,
    y,
    CONTENT_WIDTH * 0.34,
  );

  y = drawLabeledField(
    ctx,
    'Tình trạng sức khỏe:',
    profile.healthStatus,
    MARGIN_X,
    y,
    CONTENT_WIDTH,
  );

  y += 12;

  y = drawLabeledField(
    ctx,
    'Thông qua thông tin tuyển dụng của Quý Công ty, tôi xin ứng tuyển vị trí:',
    profile.appliedPosition,
    MARGIN_X,
    y,
    CONTENT_WIDTH,
    { boldValue: true },
  );

  ctx.font = `400 25px ${DOC_FONT}`;
  const opening =
    'Nhận thấy bản thân có đủ sức khỏe, sự cẩn thận, chịu khó và phù hợp với các tiêu chí của Quý Công ty, tôi viết đơn này kính mong Ban Giám đốc và Phòng Nhân sự xem xét nhận tôi vào làm việc.';
  for (const line of wrapTextLines(ctx, opening, CONTENT_WIDTH)) {
    ensureSpace(38);
    ctx.fillText(line, MARGIN_X, y);
    y += 38;
  }

  y += 10;
  ctx.font = `700 25px ${DOC_FONT}`;
  ctx.fillText('Tóm tắt kinh nghiệm làm việc và phẩm chất cá nhân:', MARGIN_X, y);
  y += 38;

  ctx.font = `400 25px ${DOC_FONT}`;
  const introText =
    profile.selfIntroduction.trim() ||
    'Bản thân tôi có sức khỏe tốt, nhanh nhẹn, chịu khó học hỏi, sẵn sàng làm việc theo ca kíp và tăng ca theo sự phân công của quản lý.';
  for (const line of wrapTextLines(ctx, introText, CONTENT_WIDTH)) {
    ensureSpace(38);
    ctx.fillText(line, MARGIN_X, y);
    y += 38;
  }

  y += 12;
  ctx.font = `700 25px ${DOC_FONT}`;
  ctx.fillText('Nếu được tuyển dụng vào làm việc tại Quý Công ty, tôi xin cam kết:', MARGIN_X, y);
  y += 38;

  ctx.font = `400 25px ${DOC_FONT}`;
  const commitments = [
    '1. Chấp hành nghiêm chỉnh nội quy, quy chế lao động, quy định an toàn vệ sinh lao động và sự phân công ca kíp của Công ty.',
    '2. Chăm chỉ, cẩn thận, có tinh thần trách nhiệm cao và hoàn thành tốt định mức công việc được giao.',
    '3. Gắn bó lâu dài và đồng hành cùng sự phát triển của Quý Công ty.',
  ];

  for (const commitment of commitments) {
    for (const line of wrapTextLines(ctx, commitment, CONTENT_WIDTH)) {
      ensureSpace(38);
      ctx.fillText(line, MARGIN_X, y);
      y += 38;
    }
  }

  y += 10;
  const thankYou =
    'Tôi xin chân thành cảm ơn Ban Giám đốc cùng Phòng Nhân sự Công ty đã xem xét và tạo điều kiện giúp đỡ!';
  for (const line of wrapTextLines(ctx, thankYou, CONTENT_WIDTH)) {
    ensureSpace(38);
    ctx.fillText(line, MARGIN_X, y);
    y += 38;
  }

  ensureSpace(210);
  y += 18;
  const rightCenterX = MARGIN_X + CONTENT_WIDTH * 0.72;
  const loc = profile.signingLocation.trim() || '................';
  const d = profile.signingDay.trim() || '....';
  const m = profile.signingMonth.trim() || '....';
  const yr = profile.signingYear.trim() || '2026';

  ctx.textAlign = 'center';
  ctx.font = `italic 24px ${DOC_FONT}`;
  ctx.fillText(`${loc}, ngày ${d} tháng ${m} năm ${yr}`, rightCenterX, y);
  y += 38;
  ctx.font = `700 26px ${DOC_FONT}`;
  ctx.fillText('NGƯỜI LÀM ĐƠN', rightCenterX, y);
  y += 30;
  ctx.font = `italic 22px ${DOC_FONT}`;
  ctx.fillStyle = '#374151';
  ctx.fillText('(Ký và ghi rõ họ tên)', rightCenterX, y);

  if (profile.fullName.trim()) {
    ctx.font = `700 26px ${DOC_FONT}`;
    ctx.fillStyle = '#111827';
    ctx.fillText(profile.fullName.trim(), rightCenterX, Math.min(BOTTOM_LIMIT_Y, y + 120));
  }

  ctx.textAlign = 'left';
  return pages;
}

export async function generateRecruitmentPdfBlob(
  profile: RecruitmentProfileData,
  kind: RecruitmentTemplateKind,
): Promise<{ blob: Blob; filename: string; pageCount: number }> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Fallback system serif font
    }
  }

  const canvases: HTMLCanvasElement[] = [];
  if (kind === 'so-yeu-ly-lich' || kind === 'bo-ho-so') {
    const syllPages = await renderSoYeuLyLichCanvases(profile);
    canvases.push(...syllPages);
  }
  if (kind === 'don-xin-viec' || kind === 'bo-ho-so') {
    const dxvPages = renderDonXinViecCanvases(profile);
    canvases.push(...dxvPages);
  }

  const renderedPages: RenderedJpegPage[] = canvases.map((canvas) => {
    const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
    return {
      jpegBytes: dataUrlToUint8Array(dataUrl),
      widthPx: canvas.width,
      heightPx: canvas.height,
    };
  });

  const pdfBytes = assembleJpegPagesIntoPdf(renderedPages);
  const pdfBuffer = new ArrayBuffer(pdfBytes.byteLength);
  new Uint8Array(pdfBuffer).set(pdfBytes);
  const blob = new Blob([pdfBuffer], { type: 'application/pdf' });
  const filename = buildPdfFilename(profile, kind);

  return {
    blob,
    filename,
    pageCount: renderedPages.length,
  };
}

export async function downloadRecruitmentPdf(
  profile: RecruitmentProfileData,
  kind: RecruitmentTemplateKind,
): Promise<{ filename: string; pageCount: number }> {
  const { blob, filename, pageCount } = await generateRecruitmentPdfBlob(profile, kind);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 15_000);
  return { filename, pageCount };
}
