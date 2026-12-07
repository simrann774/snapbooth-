import type { StickerId } from '../types/photobooth';

export function drawSticker(
  ctx: CanvasRenderingContext2D,
  stickerId: StickerId,
  size: number
): void {
  const r = size / 2;
  ctx.save();
  ctx.shadowColor = 'rgba(35, 31, 32, 0.16)';
  ctx.shadowBlur = size * 0.08;
  ctx.shadowOffsetY = size * 0.04;

  switch (stickerId) {
    case 'devfest': {
      const w = size * 1.18;
      const h = size * 0.46;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, h / 2);
      ctx.fillStyle = '#FFFDF9';
      ctx.fill();
      ctx.lineWidth = size * 0.04;
      ctx.strokeStyle = '#4285F4';
      ctx.stroke();

      // 4 pastel Google dots on the left
      ctx.shadowColor = 'transparent';
      const dotColors = ['#4285F4', '#EA4335', '#FBBC04', '#34A853'];
      const dotR = size * 0.036;
      dotColors.forEach((col, i) => {
        ctx.beginPath();
        ctx.arc(-w * 0.34 + i * (dotR * 2.3), -h * 0.16, dotR, 0, Math.PI * 2);
        ctx.fillStyle = col;
        ctx.fill();
      });

      ctx.fillStyle = '#202124';
      ctx.font = `700 ${Math.round(size * 0.155)}px "Plus Jakarta Sans", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText("DEVFEST '26", 0, h * 0.14);
      break;
    }

    case 'code': {
      const w = size * 0.9;
      const h = size * 0.56;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, size * 0.12);
      ctx.fillStyle = '#E4F3EA';
      ctx.fill();
      ctx.lineWidth = size * 0.04;
      ctx.strokeStyle = '#34A853';
      ctx.stroke();

      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#185A34';
      ctx.font = `700 ${Math.round(size * 0.25)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('</>', 0, size * 0.01);
      break;
    }

    case 'heart': {
      ctx.beginPath();
      ctx.moveTo(0, r * 0.72);
      ctx.bezierCurveTo(-r * 1.1, r * 0.05, -r * 0.95, -r * 0.85, 0, -r * 0.25);
      ctx.bezierCurveTo(r * 0.95, -r * 0.85, r * 1.1, r * 0.05, 0, r * 0.72);
      ctx.closePath();
      ctx.fillStyle = '#E86F82';
      ctx.fill();
      ctx.lineWidth = size * 0.045;
      ctx.strokeStyle = '#FFFDF9';
      ctx.stroke();

      // Gloss highlight
      ctx.shadowColor = 'transparent';
      ctx.beginPath();
      ctx.ellipse(-r * 0.35, -r * 0.25, r * 0.14, r * 0.08, -0.6, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fill();
      break;
    }

    case 'sparkle': {
      const drawFourPoint = (cx: number, cy: number, rad: number, fill: string) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy - rad);
        ctx.quadraticCurveTo(cx, cy, cx + rad, cy);
        ctx.quadraticCurveTo(cx, cy, cx, cy + rad);
        ctx.quadraticCurveTo(cx, cy, cx - rad, cy);
        ctx.quadraticCurveTo(cx, cy, cx, cy - rad);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      };
      drawFourPoint(-r * 0.08, -r * 0.05, r * 0.74, '#F1BF53');
      ctx.lineWidth = size * 0.03;
      ctx.strokeStyle = '#FFF8E1';
      ctx.stroke();
      drawFourPoint(r * 0.56, -r * 0.52, r * 0.28, '#FCE18A');
      drawFourPoint(r * 0.45, r * 0.48, r * 0.22, '#F7CE68');
      break;
    }

    case 'star': {
      ctx.beginPath();
      const spikes = 5;
      const outer = r * 0.82;
      const inner = r * 0.38;
      for (let i = 0; i < spikes * 2; i++) {
        const rad = i % 2 === 0 ? outer : inner;
        const angle = (i * Math.PI) / spikes - Math.PI / 2;
        const px = Math.cos(angle) * rad;
        const py = Math.sin(angle) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#F5C451';
      ctx.fill();
      ctx.lineWidth = size * 0.05;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#FFFDF9';
      ctx.stroke();
      break;
    }

    case 'bow': {
      ctx.fillStyle = '#EE8FA7';
      ctx.strokeStyle = '#FFFDF9';
      ctx.lineWidth = size * 0.04;
      ctx.lineJoin = 'round';

      // Tails
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, r * 0.08);
      ctx.lineTo(-r * 0.45, r * 0.72);
      ctx.lineTo(-r * 0.18, r * 0.62);
      ctx.lineTo(-r * 0.02, r * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(r * 0.1, r * 0.08);
      ctx.lineTo(r * 0.45, r * 0.72);
      ctx.lineTo(r * 0.18, r * 0.62);
      ctx.lineTo(r * 0.02, r * 0.15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Left loop
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-r * 0.95, -r * 0.75, -r * 0.95, r * 0.45, 0, r * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right loop
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(r * 0.95, -r * 0.75, r * 0.95, r * 0.45, 0, r * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Center knot
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = '#E47390';
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'cherry': {
      // Stems
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#5F8F5B';
      ctx.lineWidth = size * 0.055;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.32, r * 0.18);
      ctx.quadraticCurveTo(-r * 0.15, -r * 0.55, r * 0.08, -r * 0.68);
      ctx.quadraticCurveTo(r * 0.25, -r * 0.3, r * 0.34, r * 0.22);
      ctx.stroke();

      // Leaf
      ctx.beginPath();
      ctx.ellipse(r * 0.24, -r * 0.6, r * 0.22, r * 0.11, -0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#73A86E';
      ctx.fill();

      // Cherries
      ctx.shadowColor = 'rgba(35, 31, 32, 0.16)';
      for (const [cx, cy] of [
        [-r * 0.34, r * 0.34],
        [r * 0.34, r * 0.38],
      ]) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.32, 0, Math.PI * 2);
        ctx.fillStyle = '#D94B64';
        ctx.fill();
        ctx.lineWidth = size * 0.035;
        ctx.strokeStyle = '#FFFDF9';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx - r * 0.1, cy - r * 0.1, r * 0.07, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fill();
      }
      break;
    }

    case 'daisy': {
      const petals = 8;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#E8DFD5';
      ctx.lineWidth = size * 0.025;
      for (let i = 0; i < petals; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI * 2) / petals);
        ctx.beginPath();
        ctx.ellipse(0, -r * 0.45, r * 0.22, r * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = '#F3C14B';
      ctx.fill();
      break;
    }

    case 'butterfly': {
      ctx.fillStyle = '#9E85DA';
      ctx.strokeStyle = '#FFFDF9';
      ctx.lineWidth = size * 0.035;

      for (const dir of [-1, 1]) {
        // Upper wing
        ctx.beginPath();
        ctx.ellipse(dir * r * 0.42, -r * 0.2, r * 0.42, r * 0.3, dir * 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Lower wing
        ctx.beginPath();
        ctx.ellipse(dir * r * 0.32, r * 0.28, r * 0.3, r * 0.24, dir * -0.45, 0, Math.PI * 2);
        ctx.fillStyle = '#B8A4E8';
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#9E85DA';
      }

      // Body
      ctx.beginPath();
      ctx.roundRect(-r * 0.08, -r * 0.38, r * 0.16, r * 0.76, r * 0.08);
      ctx.fillStyle = '#3B2F4A';
      ctx.fill();
      break;
    }

    case 'smile': {
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
      ctx.fillStyle = '#F7CD63';
      ctx.fill();
      ctx.lineWidth = size * 0.05;
      ctx.strokeStyle = '#FFFDF9';
      ctx.stroke();

      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#2F2824';
      ctx.beginPath();
      ctx.arc(-r * 0.25, -r * 0.14, r * 0.085, 0, Math.PI * 2);
      ctx.arc(r * 0.25, -r * 0.14, r * 0.085, 0, Math.PI * 2);
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, r * 0.05, r * 0.36, 0.2, Math.PI - 0.2);
      ctx.lineWidth = size * 0.07;
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#2F2824';
      ctx.stroke();
      break;
    }

    case 'stamp': {
      ctx.rotate(-0.12);
      const w = size * 0.88;
      const h = size * 0.42;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, size * 0.08);
      ctx.fillStyle = '#FDF8F5';
      ctx.fill();
      ctx.lineWidth = size * 0.045;
      ctx.strokeStyle = '#D85C6A';
      ctx.stroke();

      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#D85C6A';
      ctx.font = `700 ${Math.round(size * 0.21)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SNAP!', 0, size * 0.01);
      break;
    }
  }

  ctx.restore();
}
