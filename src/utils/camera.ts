import type { CameraDeviceInfo, CameraErrorState } from '../types/photobooth';

export function isMediaDevicesSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.mediaDevices !== 'undefined' &&
    typeof navigator.mediaDevices.getUserMedia === 'function'
  );
}

export function mapCameraError(err: unknown): CameraErrorState {
  if (!isMediaDevicesSupported()) {
    return {
      type: 'unsupported',
      title: 'Camera API unavailable',
      message: 'Your browser or connection does not support webcam access here.',
      suggestion: 'Open SnapBooth in a modern browser over HTTPS or localhost.',
    };
  }

  const name = err instanceof DOMException || err instanceof Error ? err.name : '';

  switch (name) {
    case 'NotAllowedError':
    case 'PermissionDeniedError':
    case 'SecurityError':
      return {
        type: 'permission-denied',
        title: 'Camera permission needed',
        message: 'SnapBooth needs access to your camera to take live photos. Everything stays in your browser.',
        suggestion: 'Click the camera icon in your browser address bar, allow camera access, and press Retry.',
      };
    case 'NotFoundError':
    case 'DevicesNotFoundError':
      return {
        type: 'not-found',
        title: 'No camera detected',
        message: 'We could not find a connected webcam on this device.',
        suggestion: 'Connect or enable a camera in your system settings, then click Retry.',
      };
    case 'NotReadableError':
    case 'TrackStartError':
      return {
        type: 'in-use',
        title: 'Camera is busy',
        message: 'Another application or browser tab is currently using your camera.',
        suggestion: 'Close Zoom, Meet, or other camera tabs and click Retry.',
      };
    case 'OverconstrainedError':
    case 'ConstraintNotSatisfiedError':
      return {
        type: 'overconstrained',
        title: 'Camera mode unsupported',
        message: 'The requested camera lens or resolution is not supported by this device.',
        suggestion: 'Switch back to the default camera or click Retry.',
      };
    default:
      return {
        type: 'unknown',
        title: 'Could not start camera',
        message: err instanceof Error && err.message ? err.message : 'An unexpected camera error occurred.',
        suggestion: 'Check your camera connection and browser permissions, then click Retry.',
      };
  }
}

export async function listVideoInputDevices(): Promise<CameraDeviceInfo[]> {
  if (!isMediaDevicesSupported() || typeof navigator.mediaDevices.enumerateDevices !== 'function') {
    return [];
  }

  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices
    .filter((d) => d.kind === 'videoinput')
    .map((d, index) => ({
      deviceId: d.deviceId,
      label: d.label || `Camera ${index + 1}`,
    }));
}

export function stopMediaStream(stream: MediaStream | null): void {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

export function captureVideoFrame(
  video: HTMLVideoElement,
  mirrored: boolean,
  targetAspect = 4 / 3
): { dataUrl: string; width: number; height: number } | null {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;

  const videoAspect = vw / vh;
  let sx = 0;
  let sy = 0;
  let sw = vw;
  let sh = vh;

  // Center-crop to consistent studio 4:3 framing
  if (videoAspect > targetAspect) {
    sw = Math.round(vh * targetAspect);
    sx = Math.round((vw - sw) / 2);
  } else if (videoAspect < targetAspect) {
    sh = Math.round(vw / targetAspect);
    sy = Math.round((vh - sh) / 2);
  }

  // Export crisp high-res frame up to 1200x900
  const outWidth = Math.min(1200, sw);
  const outHeight = Math.round(outWidth / targetAspect);

  const canvas = document.createElement('canvas');
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.save();
  if (mirrored) {
    ctx.translate(outWidth, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, outWidth, outHeight);
  ctx.restore();

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: outWidth,
    height: outHeight,
  };
}
