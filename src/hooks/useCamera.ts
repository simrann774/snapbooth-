import { useCallback, useEffect, useRef, useState } from 'react';
import type { CameraDeviceInfo, CameraErrorState } from '../types/photobooth';
import {
  captureVideoFrame,
  isMediaDevicesSupported,
  listVideoInputDevices,
  mapCameraError,
  stopMediaStream,
} from '../utils/camera';

export interface UseCameraResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  isLoading: boolean;
  isReady: boolean;
  error: CameraErrorState | null;
  notice: string | null;
  facingMode: 'user' | 'environment';
  mirrored: boolean;
  devices: CameraDeviceInfo[];
  activeDeviceId: string | null;
  canSwitchCamera: boolean;
  startCamera: (opts?: { facing?: 'user' | 'environment'; deviceId?: string | null }) => Promise<void>;
  stopCamera: () => void;
  toggleMirror: () => void;
  switchCamera: () => Promise<void>;
  captureFrame: () => { dataUrl: string; width: number; height: number } | null;
  clearNotice: () => void;
}

export function useCamera(autoStart = false): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<CameraErrorState | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [mirrored, setMirrored] = useState(true);
  const [devices, setDevices] = useState<CameraDeviceInfo[]>([]);
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);

  const isTouchDevice =
    typeof window !== 'undefined' &&
    (navigator.maxTouchPoints > 0 || window.matchMedia?.('(pointer: coarse)').matches);

  const canSwitchCamera = devices.length > 1 || Boolean(isTouchDevice);

  const stopCamera = useCallback(() => {
    stopMediaStream(streamRef.current);
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsReady(false);
  }, []);

  const attachStreamToVideo = useCallback(async (stream: MediaStream) => {
    const video = videoRef.current;
    if (!video) return;
    video.srcObject = stream;
    try {
      await video.play();
    } catch {
      // Autoplay might settle on loadedmetadata
    }
  }, []);

  const startCamera = useCallback(
    async (opts?: { facing?: 'user' | 'environment'; deviceId?: string | null }) => {
      if (!isMediaDevicesSupported()) {
        setError(mapCameraError(new Error('Unsupported')));
        setIsReady(false);
        setIsLoading(false);
        return;
      }

      const targetFacing = opts?.facing ?? facingMode;
      const targetDeviceId = opts?.deviceId !== undefined ? opts.deviceId : activeDeviceId;

      setIsLoading(true);
      setError(null);
      setNotice(null);
      stopMediaStream(streamRef.current);
      streamRef.current = null;
      setIsReady(false);

      const videoConstraints: MediaTrackConstraints = targetDeviceId
        ? {
            deviceId: { exact: targetDeviceId },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          }
        : {
            facingMode: opts?.facing ? { exact: targetFacing } : { ideal: targetFacing },
            width: { ideal: 1280 },
            height: { ideal: 960 },
          };

      try {
        let stream: MediaStream;
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: videoConstraints,
            audio: false,
          });
        } catch (firstErr) {
          // If exact facingMode failed when no explicit fallback was intended, retry without exact
          if (
            !targetDeviceId &&
            opts?.facing &&
            firstErr instanceof DOMException &&
            (firstErr.name === 'OverconstrainedError' || firstErr.name === 'ConstraintNotSatisfiedError')
          ) {
            throw firstErr;
          }
          if (targetDeviceId) {
            // Fallback to default camera if stored deviceId became unavailable
            stream = await navigator.mediaDevices.getUserMedia({
              video: { facingMode: { ideal: targetFacing }, width: { ideal: 1280 }, height: { ideal: 960 } },
              audio: false,
            });
          } else {
            throw firstErr;
          }
        }

        streamRef.current = stream;
        const track = stream.getVideoTracks()[0];
        const settings = track?.getSettings();
        if (settings?.deviceId) {
          setActiveDeviceId(settings.deviceId);
        }
        if (settings?.facingMode === 'environment' || settings?.facingMode === 'user') {
          setFacingMode(settings.facingMode);
          setMirrored(settings.facingMode === 'user');
        }

        await attachStreamToVideo(stream);

        const enumerated = await listVideoInputDevices();
        setDevices(enumerated);
        setIsReady(true);
      } catch (err) {
        setError(mapCameraError(err));
        setIsReady(false);
      } finally {
        setIsLoading(false);
      }
    },
    [activeDeviceId, attachStreamToVideo, facingMode]
  );

  const switchCamera = useCallback(async () => {
    setNotice(null);

    // If multiple devices are enumerated, cycle through them
    if (devices.length > 1) {
      const currentIdx = devices.findIndex((d) => d.deviceId === activeDeviceId);
      const nextDevice = devices[(currentIdx + 1) % devices.length];
      const looksRear = /back|rear|environment/i.test(nextDevice.label);
      setMirrored(!looksRear);
      setFacingMode(looksRear ? 'environment' : 'user');
      await startCamera({ deviceId: nextDevice.deviceId });
      return;
    }

    // Otherwise try switching facingMode (front <-> back on mobile/tablets)
    const nextFacing: 'user' | 'environment' = facingMode === 'user' ? 'environment' : 'user';
    const prevFacing = facingMode;
    try {
      setIsLoading(true);
      stopMediaStream(streamRef.current);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { exact: nextFacing }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setFacingMode(nextFacing);
      setMirrored(nextFacing === 'user');
      const settings = stream.getVideoTracks()[0]?.getSettings();
      if (settings?.deviceId) setActiveDeviceId(settings.deviceId);
      await attachStreamToVideo(stream);
      setIsReady(true);
      setIsLoading(false);
    } catch {
      setNotice(`No ${nextFacing === 'environment' ? 'rear' : 'front'} camera found on this device.`);
      await startCamera({ facing: prevFacing, deviceId: null });
    }
  }, [activeDeviceId, attachStreamToVideo, devices, facingMode, startCamera]);

  const toggleMirror = useCallback(() => {
    setMirrored((prev) => !prev);
  }, []);

  const captureFrame = useCallback(() => {
    if (!videoRef.current || !isReady) return null;
    return captureVideoFrame(videoRef.current, mirrored);
  }, [isReady, mirrored]);

  useEffect(() => {
    if (autoStart) {
      void startCamera();
    }
    return () => {
      stopMediaStream(streamRef.current);
      streamRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart]);

  // Listen for device hot-plugging
  useEffect(() => {
    if (!isMediaDevicesSupported() || typeof navigator.mediaDevices.addEventListener !== 'function') {
      return;
    }
    const handleDeviceChange = async () => {
      try {
        const updated = await listVideoInputDevices();
        setDevices(updated);
      } catch {
        // Ignore enumeration errors on device change
      }
    };
    navigator.mediaDevices.addEventListener('devicechange', handleDeviceChange);
    return () => {
      navigator.mediaDevices.removeEventListener('devicechange', handleDeviceChange);
    };
  }, []);

  return {
    videoRef,
    isLoading,
    isReady,
    error,
    notice,
    facingMode,
    mirrored,
    devices,
    activeDeviceId,
    canSwitchCamera,
    startCamera,
    stopCamera,
    toggleMirror,
    switchCamera,
    captureFrame,
    clearNotice: () => setNotice(null),
  };
}
