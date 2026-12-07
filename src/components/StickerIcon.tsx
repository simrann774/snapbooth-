import { useEffect, useRef } from 'react';
import type { StickerId } from '../types/photobooth';
import { drawSticker } from '../utils/stickerCanvas';

interface StickerIconProps {
  stickerId: StickerId;
  size?: number;
  className?: string;
}

export function StickerIcon({ stickerId, size = 36, className = '' }: StickerIconProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.translate(size / 2, size / 2);
    drawSticker(ctx, stickerId, size * 0.8);
    ctx.restore();
  }, [stickerId, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width: size, height: size }}
      className={className}
      aria-hidden="true"
    />
  );
}
