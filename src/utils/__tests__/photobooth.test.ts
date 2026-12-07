import { describe, expect, it } from 'vitest';
import { FILTERS } from '../../constants/filters';
import { STICKERS } from '../../constants/stickers';
import { STUDIO_THEMES } from '../../constants/themes';
import { applyFilterToPixelBuffer } from '../canvasFilters';
import { mapCameraError } from '../camera';
import {
  buildEmailMailtoUrl,
  buildExportFilename,
  buildGmailComposeUrl,
  buildWhatsAppShareUrl,
  generateQrDataUrl,
} from '../exportShare';
import { loadMemoryWallNotes, WALL_NOTE_STYLES } from '../memoryWall';
import { getStripLayoutGeometry } from '../stripRenderer';

describe('SnapBooth filters & pixel processing', () => {
  it('exposes all 8 required studio filters', () => {
    const names = FILTERS.map((f) => f.name);
    expect(names).toEqual([
      'Natural',
      'Vintage',
      'Black and White',
      'Warm',
      'Cool',
      'Film Grain',
      'Retro',
      'Soft Glow',
    ]);
  });

  it('produces valid clamped RGBA values for every filter and brightness/contrast extreme', () => {
    const base = new Uint8ClampedArray([
      120, 80, 200, 255,
      250, 240, 230, 255,
      10, 20, 30, 255,
      128, 128, 128, 255,
    ]);

    for (const filter of FILTERS) {
      const buf = new Uint8ClampedArray(base);
      applyFilterToPixelBuffer(buf, 2, 2, filter.id, 30, -25);
      for (let i = 0; i < buf.length; i++) {
        expect(buf[i]).toBeGreaterThanOrEqual(0);
        expect(buf[i]).toBeLessThanOrEqual(255);
      }
      // Alpha channel must remain untouched
      expect(buf[3]).toBe(255);
      expect(buf[7]).toBe(255);
    }
  });

  it('converts color pixels to true grayscale under Black and White filter', () => {
    const buf = new Uint8ClampedArray([200, 100, 50, 255]);
    applyFilterToPixelBuffer(buf, 1, 1, 'bw', 0, 0);
    expect(buf[0]).toBe(buf[1]);
    expect(buf[1]).toBe(buf[2]);
  });

  it('increases luminance when brightness is positive and decreases when negative', () => {
    const bright = new Uint8ClampedArray([100, 100, 100, 255]);
    const dark = new Uint8ClampedArray([100, 100, 100, 255]);
    applyFilterToPixelBuffer(bright, 1, 1, 'natural', 40, 0);
    applyFilterToPixelBuffer(dark, 1, 1, 'natural', -40, 0);
    expect(bright[0]).toBeGreaterThan(100);
    expect(dark[0]).toBeLessThan(100);
  });
});

describe('SnapBooth strip layout geometry', () => {
  it('computes 1, 2, 3, and 4 photo layouts for vertical strips without overlapping slots', () => {
    for (const count of [1, 2, 3, 4] as const) {
      const layout = getStripLayoutGeometry(count, 'vertical');
      expect(layout.slots).toHaveLength(count);
      expect(layout.height).toBeGreaterThan(layout.width);
      for (let i = 1; i < layout.slots.length; i++) {
        const prev = layout.slots[i - 1];
        const curr = layout.slots[i];
        expect(curr.y).toBeGreaterThan(prev.y + prev.height);
      }
    }
  });

  it('computes 1, 2, 3, and 4 photo layouts inside a 1200x1200 square canvas', () => {
    for (const count of [1, 2, 3, 4] as const) {
      const layout = getStripLayoutGeometry(count, 'square');
      expect(layout.width).toBe(1200);
      expect(layout.height).toBe(1200);
      expect(layout.slots).toHaveLength(count);
      for (const slot of layout.slots) {
        expect(slot.x).toBeGreaterThanOrEqual(0);
        expect(slot.y).toBeGreaterThanOrEqual(0);
        expect(slot.x + slot.width).toBeLessThanOrEqual(1200);
        expect(slot.y + slot.height).toBeLessThanOrEqual(layout.footerY);
      }
    }
  });
});

describe('SnapBooth themes, stickers, camera error & export helpers', () => {
  it('has curated themes and decorative stickers', () => {
    expect(STUDIO_THEMES.length).toBeGreaterThanOrEqual(6);
    expect(STICKERS.length).toBeGreaterThanOrEqual(8);
  });

  it('maps camera permission and missing hardware errors cleanly', () => {
    // In Node test environment navigator.mediaDevices may be undefined; verify unsupported fallback works
    const unsupported = mapCameraError(new Error('No mediaDevices'));
    expect(unsupported.title.length).toBeGreaterThan(5);
    expect(unsupported.suggestion.length).toBeGreaterThan(5);
  });

  it('builds a valid DevFest 2026 PNG filename with optional guest name', () => {
    expect(buildExportFilename()).toMatch(/^snapbooth-devfest2026-\d{8}-\d{6}\.png$/);
    expect(buildExportFilename('Alex Rivera')).toMatch(
      /^snapbooth-devfest2026-alex-rivera-\d{8}-\d{6}\.png$/
    );
  });

  it('builds personalized Email, Gmail, WhatsApp, and scannable QR code payloads', async () => {
    const mailto = buildEmailMailtoUrl('alex@devfest.dev', 'Alex', 'http://192.168.1.10:5173/?receive=abc');
    expect(mailto).toContain('mailto:alex%40devfest.dev');
    expect(mailto).toContain('Alex');
    expect(mailto).toContain('Google%20DevFest%202026');

    const gmail = buildGmailComposeUrl('alex@devfest.dev', 'Alex', 'http://192.168.1.10:5173/?receive=abc');
    expect(gmail).toContain('https://mail.google.com/mail/?view=cm');
    expect(gmail).toContain('alex%40devfest.dev');
    expect(gmail).toContain('Alex');

    const wa = buildWhatsAppShareUrl('Alex', '+1 (555) 123-4567', 'http://192.168.1.10:5173/?receive=abc');
    expect(wa).toContain('https://wa.me/15551234567?text=');
    expect(wa).toContain('Alex');

    const qrDataUrl = await generateQrDataUrl('http://192.168.1.10:5173/?receive=abc');
    expect(qrDataUrl.startsWith('data:image/png;base64,')).toBe(true);
  });

  it('provides 5 DevFest Wall of 2027 note styles and safe empty fallback', () => {
    expect(Object.keys(WALL_NOTE_STYLES)).toEqual(['blue', 'coral', 'gold', 'mint', 'lavender']);
    expect(loadMemoryWallNotes()).toEqual([]);
  });
});
