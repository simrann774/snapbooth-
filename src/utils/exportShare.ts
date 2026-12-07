import QRCode from 'qrcode';

export function buildExportFilename(guestName?: string): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(
    now.getHours()
  )}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const slug = (guestName || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  return slug
    ? `snapbooth-devfest2026-${slug}-${stamp}.png`
    : `snapbooth-devfest2026-${stamp}.png`;
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error('Could not encode PNG image.'));
        }
      },
      'image/png',
      1.0
    );
  });
}

export function downloadPngBlob(blob: Blob, filename = buildExportFilename()): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function isWebShareFileSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    const probe = new File([new Uint8Array([1])], 'probe.png', { type: 'image/png' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

export type ShareResult =
  | { status: 'shared' }
  | { status: 'cancelled' }
  | { status: 'unsupported'; message: string };

/**
 * Invokes navigator.share synchronously before awaiting so browser transient user activation is preserved.
 */
export function sharePngBlob(
  blob: Blob,
  filename = buildExportFilename(),
  guestName?: string
): Promise<ShareResult> {
  if (!isWebShareFileSupported()) {
    return Promise.resolve({
      status: 'unsupported',
      message: 'Native file sharing is unavailable in this browser. Your PNG is saved locally.',
    });
  }

  const file = new File([blob], filename, { type: 'image/png' });
  const greeting = guestName?.trim()
    ? `${guestName.trim()}'s Google DevFest 2026 SnapBooth Strip`
    : 'Google DevFest 2026 SnapBooth Strip';

  try {
    return navigator
      .share({
        title: greeting,
        text: `${greeting} — Captured at SnapBooth`,
        files: [file],
      })
      .then((): ShareResult => ({ status: 'shared' }))
      .catch((err): ShareResult => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return { status: 'cancelled' };
        }
        return {
          status: 'unsupported',
          message: 'Could not open native share sheet on this device. Your PNG has been saved.',
        };
      });
  } catch {
    return Promise.resolve({
      status: 'unsupported',
      message: 'Could not open native share sheet on this device. Your PNG has been saved.',
    });
  }
}

export async function generateQrDataUrl(payload: string): Promise<string> {
  return QRCode.toDataURL(payload, {
    width: 340,
    margin: 2,
    color: {
      dark: '#202124',
      light: '#FFFDF9',
    },
    errorCorrectionLevel: 'M',
  });
}

export interface LocalQrHandoffResult {
  id: string;
  receiveUrl: string;
  localUrl: string;
}

export async function createLocalQrHandoff(
  imageDataUrl: string,
  guestName: string
): Promise<LocalQrHandoffResult | null> {
  try {
    const res = await fetch('/api/local-share', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageDataUrl, guestName }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Partial<LocalQrHandoffResult>;
    if (!data.id || !data.receiveUrl || !data.localUrl) return null;
    return {
      id: data.id,
      receiveUrl: data.receiveUrl,
      localUrl: data.localUrl,
    };
  } catch {
    return null;
  }
}

export async function copyPngBlobToClipboard(blob: Blob): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard?.write ||
    typeof ClipboardItem === 'undefined'
  ) {
    return false;
  }
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch {
    return false;
  }
}

export function buildEmailMailtoUrl(email: string, guestName: string, receiveUrl?: string | null): string {
  const safeName = guestName.trim() || 'DevFest Guest';
  const subject = encodeURIComponent(`${safeName}'s Google DevFest 2026 Photo Strip`);
  const linkLine = receiveUrl ? `\nLocal Booth Link (same Wi-Fi): ${receiveUrl}\n` : '\n';
  const body = encodeURIComponent(
    `Hi ${safeName},\n\nHere is your SnapBooth photo strip from Google DevFest 2026!${linkLine}\n(Press Ctrl+V to paste your copied PNG or attach the downloaded file.)\n\n— SnapBooth × Google DevFest 2026`
  );
  return `mailto:${encodeURIComponent(email.trim())}?subject=${subject}&body=${body}`;
}

export function buildGmailComposeUrl(email: string, guestName: string, receiveUrl?: string | null): string {
  const safeName = guestName.trim() || 'DevFest Guest';
  const subject = encodeURIComponent(`${safeName}'s Google DevFest 2026 Photo Strip`);
  const linkLine = receiveUrl ? `\nLocal Booth Link (same Wi-Fi): ${receiveUrl}\n` : '\n';
  const body = encodeURIComponent(
    `Hi ${safeName},\n\nHere is your SnapBooth photo strip from Google DevFest 2026!${linkLine}\n(Press Ctrl+V in this email to paste your photo strip directly, or attach the downloaded PNG.)`
  );
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    email.trim()
  )}&su=${subject}&body=${body}`;
}

export function buildWhatsAppShareUrl(guestName: string, phone?: string, receiveUrl?: string | null): string {
  const safeName = guestName.trim() || 'DevFest Guest';
  const linkPart = receiveUrl ? ` ${receiveUrl}` : '';
  const text = encodeURIComponent(
    `Hey! Check out ${safeName}'s photo strip from Google DevFest 2026! 📸✨${linkPart}`
  );
  const digits = (phone || '').replace(/[^\d]/g, '');
  if (digits) {
    return `https://wa.me/${digits}?text=${text}`;
  }
  return `https://wa.me/?text=${text}`;
}

export function isWebBluetoothSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'bluetooth' in navigator &&
    typeof (navigator as Navigator & { bluetooth?: { requestDevice?: unknown } }).bluetooth
      ?.requestDevice === 'function'
  );
}

/**
 * Calls navigator.bluetooth.requestDevice synchronously to preserve transient user activation.
 */
export function requestNearbyBluetoothDevice(): Promise<
  | { status: 'paired'; deviceName: string }
  | { status: 'cancelled' }
  | { status: 'unsupported'; message: string }
> {
  if (!isWebBluetoothSupported()) {
    return Promise.resolve({
      status: 'unsupported',
      message:
        'Web Bluetooth pairing is unavailable in this browser. Your PNG was saved so you can send it via system Bluetooth.',
    });
  }

  try {
    const navBt = navigator as Navigator & {
      bluetooth: {
        requestDevice: (opts: { acceptAllDevices: boolean }) => Promise<{ name?: string; id: string }>;
      };
    };
    return navBt.bluetooth
      .requestDevice({ acceptAllDevices: true })
      .then((device) => ({
        status: 'paired' as const,
        deviceName: device.name || `Bluetooth Device (${device.id.slice(0, 6)})`,
      }))
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'NotFoundError') {
          return { status: 'cancelled' as const };
        }
        return {
          status: 'unsupported' as const,
          message:
            err instanceof Error
              ? err.message
              : 'Bluetooth pairing could not start on this device.',
        };
      });
  } catch {
    return Promise.resolve({
      status: 'unsupported',
      message: 'Bluetooth pairing could not start on this device.',
    });
  }
}
