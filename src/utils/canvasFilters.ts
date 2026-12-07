import type { FilterId } from '../types/photobooth';

function clampByte(value: number): number {
  if (value <= 0) return 0;
  if (value >= 255) return 255;
  return Math.round(value);
}

/** Deterministic fast hash for repeatable analog film grain without flicker */
function grainNoise(x: number, y: number, seed: number): number {
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >> 13)) * 1274126177;
  n = n ^ (n >> 16);
  return ((n & 0xff) / 255) - 0.5;
}

/**
 * Pure pixel-level filter + brightness/contrast processor.
 * Runs entirely in-browser on RGBA Uint8ClampedArray buffers.
 */
export function applyFilterToPixelBuffer(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  filterId: FilterId,
  brightness = 0,
  contrast = 0
): void {
  // Map brightness (-50..50) to additive offset (-64..64)
  const brightnessOffset = (brightness / 50) * 64;
  // Map contrast (-50..50) to multiplier
  const cVal = (contrast / 50) * 127;
  const contrastFactor = (259 * (cVal + 255)) / (255 * (259 - cVal));

  const cx = width * 0.5;
  const cy = height * 0.5;
  const maxDistSq = cx * cx + cy * cy || 1;

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    switch (filterId) {
      case 'natural': {
        // Subtle clarity
        r = (r - 128) * 1.02 + 128;
        g = (g - 128) * 1.02 + 128;
        b = (b - 128) * 1.02 + 128;
        break;
      }

      case 'vintage': {
        // Warm faded film with lifted blacks & soft sepia midtones
        const sr = r * 0.393 + g * 0.769 + b * 0.189;
        const sg = r * 0.349 + g * 0.686 + b * 0.168;
        const sb = r * 0.272 + g * 0.534 + b * 0.131;
        r = r * 0.58 + sr * 0.42;
        g = g * 0.58 + sg * 0.42;
        b = b * 0.58 + sb * 0.42;
        // Fade blacks + lower contrast
        r = r * 0.88 + 20;
        g = g * 0.87 + 16;
        b = b * 0.84 + 14;
        // Gentle edge vignette
        const px = (i >> 2) % width;
        const py = Math.floor((i >> 2) / width);
        const dx = px - cx;
        const dy = py - cy;
        const distRatio = (dx * dx + dy * dy) / maxDistSq;
        const vig = 1 - Math.max(0, distRatio - 0.32) * 0.28;
        r *= vig;
        g *= vig;
        b *= vig;
        break;
      }

      case 'bw': {
        // Rich studio monochrome with slight S-curve
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        const contrasted = (lum - 128) * 1.18 + 130;
        r = contrasted;
        g = contrasted;
        b = contrasted;
        break;
      }

      case 'warm': {
        // Golden hour sunlit warmth
        r = r * 1.09 + 10;
        g = g * 1.03 + 4;
        b = b * 0.91 - 4;
        break;
      }

      case 'cool': {
        // Airy pastel cool tone
        r = r * 0.93;
        g = g * 1.01 + 4;
        b = b * 1.1 + 10;
        break;
      }

      case 'filmGrain': {
        // Crisp 35mm tonal curve + luminance grain
        const px = (i >> 2) % width;
        const py = Math.floor((i >> 2) / width);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        // Slight desaturation for authentic film stock
        r = r * 0.84 + lum * 0.16;
        g = g * 0.84 + lum * 0.16;
        b = b * 0.84 + lum * 0.16;
        // Gentle contrast + lifted shadow floor
        r = (r - 128) * 1.09 + 128 + 5;
        g = (g - 128) * 1.09 + 128 + 4;
        b = (b - 128) * 1.09 + 128 + 3;
        const grain = grainNoise(px, py, 42) * 30;
        r += grain;
        g += grain;
        b += grain;
        break;
      }

      case 'retro': {
        // 70s instant print: warm highlights, teal-olive shadows, punchy midtones
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        const shadowWeight = 1 - lum;
        const highlightWeight = lum;
        r = (r - 128) * 1.08 + 128 + highlightWeight * 16 - shadowWeight * 4;
        g = (g - 128) * 1.06 + 128 + highlightWeight * 10 + shadowWeight * 8;
        b = (b - 128) * 1.02 + 128 - highlightWeight * 12 + shadowWeight * 12;
        break;
      }

      case 'softGlow': {
        // Dreamy pastel lift (bloom compositing also applied at canvas level)
        r = r * 0.94 + 22;
        g = g * 0.93 + 19;
        b = b * 0.95 + 21;
        break;
      }
    }

    // Apply user brightness & contrast adjustments
    if (brightness !== 0) {
      r += brightnessOffset;
      g += brightnessOffset;
      b += brightnessOffset;
    }

    if (contrast !== 0) {
      r = contrastFactor * (r - 128) + 128;
      g = contrastFactor * (g - 128) + 128;
      b = contrastFactor * (b - 128) + 128;
    }

    data[i] = clampByte(r);
    data[i + 1] = clampByte(g);
    data[i + 2] = clampByte(b);
  }
}

/**
 * Renders a source image onto a destination canvas of (targetWidth x targetHeight)
 * using object-fit: cover cropping, and applies the selected filter + adjustments.
 */
export function renderFilteredPhotoToCanvas(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
  filterId: FilterId,
  brightness = 0,
  contrast = 0
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  // Object-fit: cover crop
  const srcRatio = sourceWidth / sourceHeight;
  const dstRatio = targetWidth / targetHeight;
  let sx = 0;
  let sy = 0;
  let sw = sourceWidth;
  let sh = sourceHeight;

  if (srcRatio > dstRatio) {
    sw = sourceHeight * dstRatio;
    sx = (sourceWidth - sw) / 2;
  } else if (srcRatio < dstRatio) {
    sh = sourceWidth / dstRatio;
    sy = (sourceHeight - sh) / 2;
  }

  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, targetWidth, targetHeight);

  const imageData = ctx.getImageData(0, 0, targetWidth, targetHeight);
  applyFilterToPixelBuffer(
    imageData.data,
    targetWidth,
    targetHeight,
    filterId,
    brightness,
    contrast
  );
  ctx.putImageData(imageData, 0, 0);

  // Add dreamy halation/bloom pass for Soft Glow
  if (filterId === 'softGlow') {
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = targetWidth;
    glowCanvas.height = targetHeight;
    const gCtx = glowCanvas.getContext('2d');
    if (gCtx) {
      gCtx.filter = 'blur(10px) brightness(1.15)';
      gCtx.drawImage(canvas, 0, 0);
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = 0.3;
      ctx.drawImage(glowCanvas, 0, 0);
      ctx.restore();
    }
  }

  return canvas;
}
