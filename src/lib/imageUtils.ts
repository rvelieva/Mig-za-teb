// Compress user-uploaded daily photos client-side so they stay fast and safe in localStorage.
export async function compressImageToDataUrl(file: File, maxDim = 900, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Не успяхме да прочетем файла.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Невалидно изображение.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Браузърът не поддържа обработка на снимки.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

// Generate a downloadable 1080x1350 story PNG card for the daily quote & fortune.
export function downloadFortuneStoryPng(params: {
  dateLabel: string;
  quote: string;
  quoteAuthor: string;
  fortune: string;
}) {
  const w = 1080;
  const h = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background warm cream
  ctx.fillStyle = '#FAF7F2';
  ctx.fillRect(0, 0, w, h);

  // Inner soft card
  const pad = 78;
  ctx.fillStyle = '#FFFDF9';
  ctx.strokeStyle = '#E6DDD0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, 28);
  ctx.fill();
  ctx.stroke();

  // Brand top
  ctx.fillStyle = '#3A5A40';
  ctx.font = '600 40px "Playfair Display", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Миг за теб', w / 2, pad + 110);

  ctx.fillStyle = '#6B6056';
  ctx.font = '500 24px "Manrope", system-ui, sans-serif';
  ctx.fillText(params.dateLabel, w / 2, pad + 162);

  // Thin divider
  ctx.strokeStyle = '#E6DDD0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 120, pad + 215);
  ctx.lineTo(w / 2 + 120, pad + 215);
  ctx.stroke();

  // Wrapped text helper
  const drawWrapped = (text: string, x: number, y: number, maxWidth: number, lineHeight: number) => {
    const words = text.split(/\s+/);
    let line = '';
    let curY = y;
    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + ' ';
      if (ctx.measureText(testLine).width > maxWidth && i > 0) {
        ctx.fillText(line.trim(), x, curY);
        line = words[i] + ' ';
        curY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line.trim()) {
      ctx.fillText(line.trim(), x, curY);
      curY += lineHeight;
    }
    return curY;
  };

  // Quote
  ctx.fillStyle = '#6B6056';
  ctx.font = '500 22px "Manrope", system-ui, sans-serif';
  ctx.fillText('Цитат за теб', w / 2, 430);

  ctx.fillStyle = '#26201B';
  ctx.font = 'italic 500 44px "Playfair Display", Georgia, serif';
  const afterQuoteY = drawWrapped(`„${params.quote}“`, w / 2, 510, w - pad * 2 - 160, 62);

  ctx.fillStyle = '#6B6056';
  ctx.font = '500 24px "Manrope", system-ui, sans-serif';
  ctx.fillText(`— ${params.quoteAuthor}`, w / 2, afterQuoteY + 28);

  // Fortune box
  const fy = Math.max(820, afterQuoteY + 120);
  ctx.fillStyle = '#F6ECDB';
  ctx.beginPath();
  ctx.roundRect(pad + 68, fy, w - (pad + 68) * 2, 230, 18);
  ctx.fill();

  ctx.fillStyle = '#8F6023';
  ctx.font = '600 22px "Manrope", system-ui, sans-serif';
  ctx.fillText('Късметче за деня', w / 2, fy + 58);

  ctx.fillStyle = '#26201B';
  ctx.font = '500 30px "Manrope", system-ui, sans-serif';
  drawWrapped(params.fortune, w / 2, fy + 116, w - (pad + 110) * 2, 44);

  const link = document.createElement('a');
  link.download = `mig-za-teb-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawNotebookBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
) {
  // Warm desk outer background
  ctx.fillStyle = '#F3ECE2';
  ctx.fillRect(0, 0, w, h);

  // Subtle desk dots
  ctx.fillStyle = 'rgba(139, 125, 110, 0.14)';
  for (let y = 24; y < h; y += 28) {
    for (let x = 24; x < w; x += 28) {
      ctx.beginPath();
      ctx.arc(x, y, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Paper sheet
  const m = 44;
  ctx.save();
  ctx.shadowColor = 'rgba(38, 32, 27, 0.14)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.roundRect(m, m, w - m * 2, h - m * 2, 18);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#E2D8C7';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(m, m, w - m * 2, h - m * 2, 18);
  ctx.stroke();

  // Horizontal ruled lines
  ctx.strokeStyle = 'rgba(194, 178, 154, 0.36)';
  ctx.lineWidth = 1.5;
  for (let y = m + 160; y < h - m - 40; y += 46) {
    ctx.beginPath();
    ctx.moveTo(m + 2, y);
    ctx.lineTo(w - m - 2, y);
    ctx.stroke();
  }

  // Margin red line
  ctx.strokeStyle = 'rgba(176, 98, 92, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(m + 108, m);
  ctx.lineTo(m + 108, h - m);
  ctx.stroke();

  // Binder holes
  const holeCount = 8;
  const startY = m + 90;
  const endY = h - m - 90;
  for (let i = 0; i < holeCount; i++) {
    const cy = startY + ((endY - startY) / (holeCount - 1)) * i;
    ctx.fillStyle = '#F3ECE2';
    ctx.beginPath();
    ctx.arc(m + 50, cy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D5C9B8';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawWrappedLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4
): number {
  const words = text.split(/\s+/);
  let line = '';
  let curY = y;
  let lineNum = 0;
  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + ' ';
    if (ctx.measureText(testLine).width > maxWidth && i > 0) {
      lineNum++;
      if (lineNum >= maxLines) {
        ctx.fillText(`${line.trim()}…`, x, curY);
        return curY + lineHeight;
      }
      ctx.fillText(line.trim(), x, curY);
      line = words[i] + ' ';
      curY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, curY);
    curY += lineHeight;
  }
  return curY;
}

export async function downloadDayNotebookPng(params: {
  dateLabel: string;
  tasks: Array<{ title: string; done: boolean; time?: string; priorityLabel: string }>;
  classes: Array<{ title: string; time: string; kindLabel: string }>;
  rewardLabel?: string | null;
  rewardClaimed?: boolean;
  quote?: string | null;
  quoteAuthor?: string | null;
  photoDataUrl?: string | null;
}) {
  const w = 1080;
  const h = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  drawNotebookBackdrop(ctx, w, h);
  const x = 186;
  const maxW = w - x - 92;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#8B7D6E';
  ctx.font = '500 22px "Manrope", system-ui, sans-serif';
  ctx.fillText(`Миг за теб  ·  ${params.dateLabel}`, x, 118);

  ctx.fillStyle = '#26201B';
  ctx.font = 'italic 600 50px "Playfair Display", Georgia, serif';
  ctx.fillText('Лист за деня', x, 178);

  let curY = 236;

  // Classes section
  if (params.classes.length > 0) {
    ctx.fillStyle = '#3A5A40';
    ctx.font = '600 22px "Manrope", system-ui, sans-serif';
    ctx.fillText('По програма', x, curY);
    curY += 38;

    params.classes.slice(0, 4).forEach((c) => {
      ctx.fillStyle = '#6B6056';
      ctx.font = '500 22px "IBM Plex Mono", monospace';
      ctx.fillText(c.time, x, curY);
      ctx.fillStyle = '#26201B';
      ctx.font = '500 24px "Manrope", system-ui, sans-serif';
      ctx.fillText(`${c.title} (${c.kindLabel})`, x + 96, curY);
      curY += 40;
    });
    curY += 20;
  }

  // Tasks section
  ctx.fillStyle = '#3A5A40';
  ctx.font = '600 22px "Manrope", system-ui, sans-serif';
  const doneCount = params.tasks.filter((t) => t.done).length;
  ctx.fillText(`Задачи (${doneCount}/${params.tasks.length})`, x, curY);
  curY += 44;

  const visibleTasks = params.tasks.slice(0, 11);
  if (visibleTasks.length === 0) {
    ctx.fillStyle = '#6B6056';
    ctx.font = 'italic 24px "Manrope", system-ui, sans-serif';
    ctx.fillText('Чист лист за днес.', x, curY);
    curY += 48;
  } else {
    visibleTasks.forEach((t) => {
      // Check circle
      ctx.beginPath();
      ctx.arc(x + 12, curY - 8, 11, 0, Math.PI * 2);
      if (t.done) {
        ctx.fillStyle = '#3A5A40';
        ctx.fill();
        ctx.strokeStyle = '#FFFDF9';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + 7, curY - 8);
        ctx.lineTo(x + 11, curY - 4);
        ctx.lineTo(x + 18, curY - 12);
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#9B8C7B';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.fillStyle = t.done ? '#8B7D6E' : '#26201B';
      ctx.font = '500 25px "Manrope", system-ui, sans-serif';
      const label = t.time ? `${t.time}  ${t.title}` : t.title;
      const truncated = label.length > 48 ? `${label.slice(0, 47)}…` : label;
      ctx.fillText(truncated, x + 38, curY);
      if (t.done) {
        const tw = ctx.measureText(truncated).width;
        ctx.strokeStyle = 'rgba(158, 75, 75, 0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 38, curY - 8);
        ctx.lineTo(x + 38 + tw, curY - 8);
        ctx.stroke();
      }
      curY += 46;
    });
  }

  // Optional daily photo as mini polaroid on bottom right
  if (params.photoDataUrl) {
    const img = await loadImg(params.photoDataUrl);
    if (img) {
      const pw = 290;
      const ph = 220;
      const px = w - 92 - pw;
      const py = h - 380;
      ctx.save();
      ctx.translate(px + pw / 2, py + ph / 2);
      ctx.rotate(0.035);
      ctx.shadowColor = 'rgba(38, 32, 27, 0.22)';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(-pw / 2 - 12, -ph / 2 - 12, pw + 24, ph + 54);
      ctx.restore();

      ctx.save();
      ctx.translate(px + pw / 2, py + ph / 2);
      ctx.rotate(0.035);
      const ratio = Math.max(pw / img.width, ph / img.height);
      const sw = pw / ratio;
      const sh = ph / ratio;
      ctx.drawImage(
        img,
        (img.width - sw) / 2,
        (img.height - sh) / 2,
        sw,
        sh,
        -pw / 2,
        -ph / 2,
        pw,
        ph
      );
      ctx.fillStyle = '#6B6056';
      ctx.font = '500 17px "Manrope", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Снимка от деня', 0, ph / 2 + 28);
      ctx.restore();
    }
  }

  // Reward & quote footer
  const textMaxW = params.photoDataUrl ? maxW - 330 : maxW;
  let footY = Math.max(curY + 40, h - 320);

  if (params.rewardLabel) {
    ctx.fillStyle = '#8F6023';
    ctx.font = '600 20px "Manrope", system-ui, sans-serif';
    ctx.fillText(
      params.rewardClaimed ? 'Малка награда (взета)' : 'Малка награда за деня',
      x,
      footY
    );
    ctx.fillStyle = '#26201B';
    ctx.font = '500 25px "Manrope", system-ui, sans-serif';
    footY = drawWrappedLines(ctx, params.rewardLabel, x, footY + 34, textMaxW, 34, 2) + 22;
  }

  if (params.quote) {
    ctx.fillStyle = '#26201B';
    ctx.font = 'italic 500 26px "Playfair Display", Georgia, serif';
    footY = drawWrappedLines(ctx, `„${params.quote}“`, x, footY + 12, textMaxW, 36, 3);
    if (params.quoteAuthor) {
      ctx.fillStyle = '#6B6056';
      ctx.font = '500 20px "Manrope", system-ui, sans-serif';
      ctx.fillText(`— ${params.quoteAuthor}`, x, footY + 8);
    }
  }

  const link = document.createElement('a');
  link.download = `mig-za-teb-den-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export async function downloadMonthNotebookPng(params: {
  periodLabel: string;
  completedCount: number;
  totalCount: number;
  photoItems: Array<{ date: string; dataUrl: string; caption: string }>;
  topQuote: { quote: string; author: string } | null;
}) {
  const w = 1200;
  const h = 1500;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  drawNotebookBackdrop(ctx, w, h);
  const x = 186;
  const maxW = w - x - 92;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#8B7D6E';
  ctx.font = '500 22px "Manrope", system-ui, sans-serif';
  ctx.fillText('Миг за теб  ·  Спомен-колаж', x, 118);

  ctx.fillStyle = '#26201B';
  ctx.font = 'italic 600 52px "Playfair Display", Georgia, serif';
  ctx.fillText(params.periodLabel, x, 180);

  ctx.fillStyle = '#6B6056';
  ctx.font = '500 23px "Manrope", system-ui, sans-serif';
  ctx.fillText(
    `${params.completedCount}/${params.totalCount} задачи  ·  ${params.photoItems.length} снимки`,
    x,
    228
  );

  // Photos grid (up to 6 polaroids)
  let curY = 278;
  const photosToDraw = params.photoItems.slice(0, 6);
  if (photosToDraw.length > 0) {
    const cols = 3;
    const gap = 28;
    const cardW = (maxW - gap * (cols - 1)) / cols;
    const cardH = 228;

    for (let i = 0; i < photosToDraw.length; i++) {
      const p = photosToDraw[i];
      const img = await loadImg(p.dataUrl);
      const col = i % cols;
      const row = Math.floor(i / cols);
      const px = x + col * (cardW + gap);
      const py = curY + row * (cardH + 34);

      ctx.save();
      ctx.shadowColor = 'rgba(38, 32, 27, 0.16)';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#FFFDF9';
      ctx.fillRect(px, py, cardW, cardH);
      ctx.restore();

      if (img) {
        const iw = cardW - 18;
        const ih = cardH - 52;
        const ratio = Math.max(iw / img.width, ih / img.height);
        const sw = iw / ratio;
        const sh = ih / ratio;
        ctx.drawImage(
          img,
          (img.width - sw) / 2,
          (img.height - sh) / 2,
          sw,
          sh,
          px + 9,
          py + 9,
          iw,
          ih
        );
      }

      ctx.fillStyle = '#6B6056';
      ctx.font = '500 16px "IBM Plex Mono", monospace';
      ctx.fillText(p.date, px + 10, py + cardH - 16);
    }

    const rows = Math.ceil(photosToDraw.length / cols);
    curY += rows * (cardH + 34) + 28;
  }

  if (params.topQuote) {
    curY = Math.max(curY + 36, h - 240);
    ctx.fillStyle = '#26201B';
    ctx.font = 'italic 500 30px "Playfair Display", Georgia, serif';
    const nextY = drawWrappedLines(ctx, `„${params.topQuote.quote}“`, x, curY, maxW, 42, 3);
    ctx.fillStyle = '#6B6056';
    ctx.font = '500 20px "Manrope", system-ui, sans-serif';
    ctx.fillText(`— ${params.topQuote.author}`, x, nextY + 12);
  }

  const link = document.createElement('a');
  link.download = `mig-za-teb-spomen-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function downloadAchievementsPng(params: {
  monthLabel: string;
  headline: string;
  summary: string;
  highlights: string[];
  completedCount: number;
  totalCount: number;
  totalMinutes: number;
  gentleAdvice: string;
}) {
  const w = 1080;
  const h = 1440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  drawNotebookBackdrop(ctx, w, h);
  const x = 186;
  const maxW = w - x - 92;

  ctx.textAlign = 'left';
  ctx.fillStyle = '#8B7D6E';
  ctx.font = '500 22px "Manrope", system-ui, sans-serif';
  ctx.fillText(`Миг за теб  ·  ${params.monthLabel}`, x, 118);

  ctx.fillStyle = '#26201B';
  ctx.font = 'italic 600 50px "Playfair Display", Georgia, serif';
  ctx.fillText('Твоите постижения', x, 178);

  // Subtle metrics row
  const hours = Math.floor(params.totalMinutes / 60);
  const mins = params.totalMinutes % 60;
  const timeText = hours > 0 ? `${hours} ч ${mins} мин` : `${mins} мин`;
  ctx.fillStyle = '#3A5A40';
  ctx.font = '600 23px "IBM Plex Mono", monospace';
  ctx.fillText(`${params.completedCount}/${params.totalCount} задачи  ·  ${timeText}`, x, 232);

  let curY = 304;
  ctx.fillStyle = '#26201B';
  ctx.font = 'italic 600 34px "Playfair Display", Georgia, serif';
  curY = drawWrappedLines(ctx, params.headline, x, curY, maxW, 44, 3) + 20;

  ctx.fillStyle = '#544A40';
  ctx.font = '400 25px "Manrope", system-ui, sans-serif';
  curY = drawWrappedLines(ctx, params.summary, x, curY, maxW, 38, 5) + 34;

  if (params.highlights.length > 0) {
    ctx.fillStyle = '#3A5A40';
    ctx.font = '600 22px "Manrope", system-ui, sans-serif';
    ctx.fillText('Най-важните ти победи', x, curY);
    curY += 42;

    params.highlights.slice(0, 5).forEach((item, idx) => {
      ctx.fillStyle = '#8F6023';
      ctx.font = '600 22px "IBM Plex Mono", monospace';
      ctx.fillText(`${idx + 1}.`, x, curY);
      ctx.fillStyle = '#26201B';
      ctx.font = '500 24px "Manrope", system-ui, sans-serif';
      curY = drawWrappedLines(ctx, item, x + 40, curY, maxW - 40, 34, 2) + 18;
    });
  }

  if (params.gentleAdvice) {
    const footY = Math.max(curY + 34, h - 220);
    ctx.fillStyle = '#8F6023';
    ctx.font = '600 20px "Manrope", system-ui, sans-serif';
    ctx.fillText('За следващия месец', x, footY);
    ctx.fillStyle = '#26201B';
    ctx.font = 'italic 500 24px "Playfair Display", Georgia, serif';
    drawWrappedLines(ctx, params.gentleAdvice, x, footY + 36, maxW, 35, 3);
  }

  const link = document.createElement('a');
  link.download = `mig-za-teb-postijenia-${Date.now()}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}


