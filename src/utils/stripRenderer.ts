import type {
  CaptionFont,
  CapturedPhoto,
  LayoutOrientation,
  PhotoCount,
  StripConfig,
} from '../types/photobooth';
import { renderFilteredPhotoToCanvas } from './canvasFilters';
import { drawSticker } from './stickerCanvas';

export interface StripSlotRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface StripLayoutGeometry {
  width: number;
  height: number;
  slots: StripSlotRect[];
  footerY: number;
  footerHeight: number;
}

export function getStripLayoutGeometry(
  photoCount: PhotoCount,
  orientation: LayoutOrientation
): StripLayoutGeometry {
  if (orientation === 'vertical') {
    const width = 760;
    const paddingX = 56;
    const paddingTop = 56;
    const gap = 28;
    const footerHeight = photoCount === 1 ? 216 : 156;
    const slotWidth = width - paddingX * 2; // 648
    const slotHeight = photoCount === 1 ? slotWidth : Math.round((slotWidth * 3) / 4); // Polaroid 1:1 for 1-up, 4:3 for strips

    const slots: StripSlotRect[] = [];
    for (let i = 0; i < photoCount; i++) {
      slots.push({
        x: paddingX,
        y: paddingTop + i * (slotHeight + gap),
        width: slotWidth,
        height: slotHeight,
      });
    }

    const lastBottom = slots[slots.length - 1].y + slotHeight;
    return {
      width,
      height: lastBottom + footerHeight,
      slots,
      footerY: lastBottom,
      footerHeight,
    };
  }

  // Square 1200x1200 layout
  const size = 1200;
  const padding = 64;
  const gap = 28;
  const footerHeight = 160;
  const contentWidth = size - padding * 2; // 1072
  const contentHeight = size - padding - footerHeight; // 976

  const slots: StripSlotRect[] = [];

  if (photoCount === 1) {
    const slotWidth = 1000;
    const slotHeight = 750;
    slots.push({
      x: (size - slotWidth) / 2,
      y: padding + Math.round((contentHeight - slotHeight) / 2),
      width: slotWidth,
      height: slotHeight,
    });
  } else if (photoCount === 2) {
    const slotWidth = (contentWidth - gap) / 2; // 522
    const slotHeight = 680;
    const y = padding + Math.round((contentHeight - slotHeight) / 2);
    slots.push(
      { x: padding, y, width: slotWidth, height: slotHeight },
      { x: padding + slotWidth + gap, y, width: slotWidth, height: slotHeight }
    );
  } else if (photoCount === 3) {
    const topWidth = (contentWidth - gap) / 2; // 522
    const rowHeight = 446;
    const bottomWidth = 680;
    slots.push(
      { x: padding, y: padding, width: topWidth, height: rowHeight },
      { x: padding + topWidth + gap, y: padding, width: topWidth, height: rowHeight },
      {
        x: Math.round((size - bottomWidth) / 2),
        y: padding + rowHeight + gap,
        width: bottomWidth,
        height: rowHeight,
      }
    );
  } else {
    const cellW = (contentWidth - gap) / 2; // 522
    const cellH = 446;
    slots.push(
      { x: padding, y: padding, width: cellW, height: cellH },
      { x: padding + cellW + gap, y: padding, width: cellW, height: cellH },
      { x: padding, y: padding + cellH + gap, width: cellW, height: cellH },
      { x: padding + cellW + gap, y: padding + cellH + gap, width: cellW, height: cellH }
    );
  }

  return {
    width: size,
    height: size,
    slots,
    footerY: size - footerHeight,
    footerHeight,
  };
}

function getCanvasFontFamily(font: CaptionFont): string {
  switch (font) {
    case 'serif':
      return '"Playfair Display", Georgia, serif';
    case 'mono':
      return '"JetBrains Mono", ui-monospace, monospace';
    case 'hand':
      return '"Caveat", cursive, sans-serif';
    case 'sans':
    default:
      return '"Plus Jakarta Sans", system-ui, sans-serif';
  }
}

function drawPatternBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: StripConfig
): void {
  ctx.fillStyle = config.backgroundColor;
  ctx.fillRect(0, 0, width, height);

  if (config.pattern === 'dots') {
    ctx.save();
    ctx.fillStyle = config.borderColor;
    ctx.globalAlpha = 0.45;
    const step = 34;
    for (let y = 18; y < height; y += step) {
      for (let x = 18; x < width; x += step) {
        ctx.beginPath();
        ctx.arc(x + ((y / step) % 2 === 0 ? 0 : step / 2), y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  } else if (config.pattern === 'checker') {
    ctx.save();
    ctx.fillStyle = config.borderColor;
    ctx.globalAlpha = 0.22;
    const cell = 44;
    for (let y = 0; y < height; y += cell) {
      for (let x = 0; x < width; x += cell) {
        if ((Math.floor(x / cell) + Math.floor(y / cell)) % 2 === 0) {
          ctx.fillRect(x, y, cell, cell);
        }
      }
    }
    ctx.restore();
  } else if (config.pattern === 'film') {
    // 35mm sprocket holes along outer margins
    ctx.save();
    ctx.fillStyle = config.borderColor;
    ctx.globalAlpha = 0.85;
    const holeW = 16;
    const holeH = 26;
    const stepY = 48;
    for (let y = 24; y < height - 24; y += stepY) {
      ctx.beginPath();
      ctx.roundRect(14, y, holeW, holeH, 4);
      ctx.roundRect(width - 14 - holeW, y, holeW, holeH, 4);
      ctx.fill();
    }
    ctx.restore();
  } else if (config.pattern === 'stripes') {
    ctx.save();
    ctx.strokeStyle = config.borderColor;
    ctx.globalAlpha = 0.24;
    ctx.lineWidth = 18;
    const step = 48;
    for (let i = -height; i < width + height; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + height, height);
      ctx.stroke();
    }
    ctx.restore();
  } else if (config.pattern === 'grid') {
    ctx.save();
    ctx.strokeStyle = config.borderColor;
    ctx.globalAlpha = 0.26;
    ctx.lineWidth = 1.5;
    const step = 36;
    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  } else if (config.pattern === 'confetti') {
    ctx.save();
    const colors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853', '#A855F7'];
    for (let i = 0; i < 95; i++) {
      const cx = ((i * 197 + 31) % width);
      const cy = ((i * 313 + 73) % height);
      ctx.fillStyle = colors[i % colors.length];
      ctx.globalAlpha = 0.52;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i * 37) % 360);
      if (i % 3 === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-6, -3, 12, 6);
      }
      ctx.restore();
    }
    ctx.restore();
  } else if (config.pattern === 'waves') {
    ctx.save();
    ctx.strokeStyle = config.borderColor;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 4;
    const stepY = 44;
    for (let y = 20; y < height + 20; y += stepY) {
      ctx.beginPath();
      for (let x = 0; x <= width; x += 20) {
        const wy = y + Math.sin((x / width) * Math.PI * 4) * 10;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

/**
 * Renders the complete photobooth strip (background, borders, filtered photos,
 * date, caption, custom text overlays, and stickers) onto an HTMLCanvasElement.
 */
export async function renderPhotoStripCanvas(
  photos: CapturedPhoto[],
  config: StripConfig
): Promise<HTMLCanvasElement> {
  const layout = getStripLayoutGeometry(config.photoCount, config.orientation);
  const canvas = document.createElement('canvas');
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // 1. Background & pattern
  drawPatternBackdrop(ctx, layout.width, layout.height, config);

  // Outer frame border if enabled
  if (config.borderWidth > 0) {
    ctx.save();
    ctx.strokeStyle = config.borderColor;
    ctx.lineWidth = config.borderWidth * 2;
    ctx.strokeRect(
      config.borderWidth,
      config.borderWidth,
      layout.width - config.borderWidth * 2,
      layout.height - config.borderWidth * 2
    );
    ctx.restore();
  }

  // 2. Load selected photos in parallel
  const slotImages = await Promise.all(
    layout.slots.map(async (_, idx) => {
      const photoIndex = config.selectedIndices[idx] ?? idx;
      const photo = photos[photoIndex] ?? photos[idx % Math.max(photos.length, 1)];
      if (!photo) return null;
      return loadImage(photo.dataUrl);
    })
  );

  // 3. Render each photo frame with filter + brightness/contrast + corner radius
  const cornerRadius = config.cornerStyle === 'rounded' ? 20 : 0;

  layout.slots.forEach((slot, idx) => {
    const img = slotImages[idx];
    ctx.save();

    // Subtle soft frame shadow
    ctx.shadowColor = 'rgba(35, 31, 32, 0.08)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.beginPath();
    ctx.roundRect(slot.x, slot.y, slot.width, slot.height, cornerRadius);
    ctx.fillStyle = '#EFE9E4';
    ctx.fill();
    ctx.restore();

    if (img) {
      const filteredCanvas = renderFilteredPhotoToCanvas(
        img,
        img.naturalWidth || img.width,
        img.naturalHeight || img.height,
        slot.width,
        slot.height,
        config.filter,
        config.brightness,
        config.contrast
      );

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(slot.x, slot.y, slot.width, slot.height, cornerRadius);
      ctx.clip();
      ctx.drawImage(filteredCanvas, slot.x, slot.y, slot.width, slot.height);

      // Lower-right Google DevFest 2026 stamp on every clicked picture
      const badgeFontSize = Math.max(12, Math.round(slot.width * 0.024));
      ctx.font = `600 ${badgeFontSize}px "Plus Jakarta Sans", sans-serif`;
      const stampText = 'Google DevFest 2026';
      const textWidth = ctx.measureText(stampText).width;
      const padX = Math.round(badgeFontSize * 0.65);
      const padY = Math.round(badgeFontSize * 0.42);
      const dotArea = Math.round(badgeFontSize * 1.15);
      const pillW = textWidth + padX * 2 + dotArea;
      const pillH = badgeFontSize + padY * 2;
      const margin = Math.round(slot.width * 0.028);
      const pillX = slot.x + slot.width - margin - pillW;
      const pillY = slot.y + slot.height - margin - pillH;

      ctx.fillStyle = 'rgba(24, 24, 27, 0.56)';
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
      ctx.fill();

      // Tiny 4-color accent dots
      const dotR = Math.max(2, badgeFontSize * 0.16);
      const dotBaseX = pillX + padX + dotR;
      const dotY = pillY + pillH / 2;
      ['#4285F4', '#EA4335', '#FBBC04', '#34A853'].forEach((col, dIdx) => {
        ctx.beginPath();
        ctx.arc(dotBaseX + dIdx * (dotR * 2.1), dotY, dotR, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
      });

      ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(stampText, pillX + padX + dotArea, pillY + pillH / 2 + 0.5);
      ctx.restore();
    }

    if (config.showFrameBorders) {
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(slot.x, slot.y, slot.width, slot.height, cornerRadius);
      ctx.lineWidth = 3;
      ctx.strokeStyle = config.borderColor;
      ctx.stroke();
      ctx.restore();
    }
  });

  // 4. Render footer caption & date stamp
  const centerX = layout.width / 2;
  const footerMidY = layout.footerY + layout.footerHeight * 0.45;
  const hasCaption = config.caption.trim().length > 0;
  const hasDate = config.showDate && config.dateText.trim().length > 0;

  ctx.save();
  ctx.fillStyle = config.textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (hasCaption) {
    const fontSize = config.captionFont === 'hand' ? 48 : 36;
    const weight = config.captionFont === 'serif' ? '600' : '500';
    ctx.font = `${weight} ${fontSize}px ${getCanvasFontFamily(config.captionFont)}`;
    ctx.fillText(
      config.caption.trim(),
      centerX,
      hasDate ? footerMidY - 14 : footerMidY + 4,
      layout.width - 120
    );
  } else {
    ctx.globalAlpha = 0.72;
    ctx.font = `600 22px "Playfair Display", Georgia, serif`;
    ctx.fillText('SNAPBOOTH STUDIO', centerX, hasDate ? footerMidY - 12 : footerMidY);
  }

  if (hasDate) {
    ctx.globalAlpha = 0.65;
    ctx.font = `500 18px "JetBrains Mono", monospace`;
    ctx.fillText(
      config.dateText.trim(),
      centerX,
      hasCaption ? footerMidY + 32 : footerMidY + 22,
      layout.width - 120
    );
  }
  ctx.restore();

  // 5. Render custom floating text overlays
  for (const overlay of config.textOverlays) {
    if (!overlay.text.trim()) continue;
    ctx.save();
    ctx.translate(overlay.x * layout.width, overlay.y * layout.height);
    ctx.rotate((overlay.rotation * Math.PI) / 180);
    ctx.fillStyle = overlay.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const pxSize = Math.round((overlay.size / 100) * Math.min(layout.width, layout.height) * 0.08 + 18);
    ctx.font = `600 ${pxSize}px ${getCanvasFontFamily(config.captionFont)}`;
    ctx.shadowColor = 'rgba(255,255,255,0.55)';
    ctx.shadowBlur = 6;
    ctx.fillText(overlay.text, 0, 0);
    ctx.restore();
  }

  // 6. Render decorative stickers
  const baseStickerSize = Math.round(Math.min(layout.width, layout.height) * 0.11);
  for (const sticker of config.stickers) {
    ctx.save();
    ctx.translate(sticker.x * layout.width, sticker.y * layout.height);
    ctx.rotate((sticker.rotation * Math.PI) / 180);
    drawSticker(ctx, sticker.stickerId, baseStickerSize * sticker.scale);
    ctx.restore();
  }

  return canvas;
}
