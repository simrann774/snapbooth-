import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  FlipHorizontal2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  SwitchCamera,
  User,
  X,
} from 'lucide-react';
import { FILTERS, getFilterById } from '../constants/filters';
import { useCamera } from '../hooks/useCamera';
import type { CapturedPhoto, FilterId } from '../types/photobooth';

interface CameraBoothProps {
  guestName: string;
  photos: CapturedPhoto[];
  activeFilter: FilterId;
  retakeSlotIndex: number | null;
  onGuestNameChange: (name: string) => void;
  onFilterChange: (filter: FilterId) => void;
  onPhotosChange: (photos: CapturedPhoto[]) => void;
  onClearRetakeSlot: () => void;
  onProceedToEditor: () => void;
  onBackHome: () => void;
}

type CapturePhase =
  | { mode: 'idle' }
  | { mode: 'counting'; targetSlot: number; secondsLeft: number; totalInRun: number; currentInRun: number }
  | { mode: 'interval'; nextSlot: number; totalInRun: number; currentInRun: number };

function playShutterBeep(isSnap: boolean): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = isSnap ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isSnap ? 880 : 520, ctx.currentTime);
    gain.gain.setValueAtTime(isSnap ? 0.08 : 0.035, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (isSnap ? 0.12 : 0.07));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (isSnap ? 0.13 : 0.08));
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 220);
  } catch {
    // Ignore audio context blocks
  }
}

export function CameraBooth({
  guestName,
  photos,
  activeFilter,
  retakeSlotIndex,
  onGuestNameChange,
  onFilterChange,
  onPhotosChange,
  onClearRetakeSlot,
  onProceedToEditor,
  onBackHome,
}: CameraBoothProps) {
  const camera = useCamera(true);
  const [phase, setPhase] = useState<CapturePhase>({ mode: 'idle' });
  const [flashKey, setFlashKey] = useState(0);
  const [showFlash, setShowFlash] = useState(false);
  const [nameRequiredWarning, setNameRequiredWarning] = useState(false);

  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const cancelledRef = useRef(false);
  const photosRef = useRef(photos);
  photosRef.current = photos;

  const filterDef = getFilterById(activeFilter);
  const isCapturing = phase.mode !== 'idle';
  const allFourCaptured = photos.length === 4 && photos.every(Boolean);

  // Stop active capture timer sequence on unmount
  useEffect(() => {
    return () => {
      cancelledRef.current = true;
    };
  }, []);

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, ms);
    });

  const triggerShutter = useCallback(
    (slotIndex: number): boolean => {
      const captured = camera.captureFrame();
      if (!captured) return false;

      playShutterBeep(true);
      setFlashKey((k) => k + 1);
      setShowFlash(true);
      window.setTimeout(() => setShowFlash(false), 380);

      const newPhoto: CapturedPhoto = {
        id: `photo-${slotIndex}-${Date.now()}`,
        dataUrl: captured.dataUrl,
        width: captured.width,
        height: captured.height,
        capturedAt: Date.now(),
      };

      const next = [...photosRef.current];
      next[slotIndex] = newPhoto;
      photosRef.current = next;
      onPhotosChange(next);
      return true;
    },
    [camera, onPhotosChange]
  );

  const runCountdownAndCapture = useCallback(
    async (slotsToCapture: number[]) => {
      if (!camera.isReady || isCapturing) return;
      cancelledRef.current = false;

      for (let idx = 0; idx < slotsToCapture.length; idx++) {
        if (cancelledRef.current) break;
        const slot = slotsToCapture[idx];

        // 3-second countdown before first shot (and 2s quick pose interval or 3s? Let's use 3s on first/single shot and 1.5s short interval between 4 auto shots!)
        if (idx === 0) {
          for (let sec = 3; sec >= 1; sec--) {
            if (cancelledRef.current) break;
            playShutterBeep(false);
            setPhase({
              mode: 'counting',
              targetSlot: slot,
              secondsLeft: sec,
              totalInRun: slotsToCapture.length,
              currentInRun: idx + 1,
            });
            await sleep(950);
          }
        } else {
          setPhase({
            mode: 'interval',
            nextSlot: slot,
            totalInRun: slotsToCapture.length,
            currentInRun: idx + 1,
          });
          await sleep(850);
          for (let sec = 2; sec >= 1; sec--) {
            if (cancelledRef.current) break;
            playShutterBeep(false);
            setPhase({
              mode: 'counting',
              targetSlot: slot,
              secondsLeft: sec,
              totalInRun: slotsToCapture.length,
              currentInRun: idx + 1,
            });
            await sleep(750);
          }
        }

        if (cancelledRef.current) break;
        triggerShutter(slot);
      }

      setPhase({ mode: 'idle' });
      if (slotsToCapture.length === 1 && retakeSlotIndex !== null) {
        onClearRetakeSlot();
      }
    },
    [camera.isReady, isCapturing, onClearRetakeSlot, retakeSlotIndex, triggerShutter]
  );

  const handleStartSessionCapture = () => {
    if (!guestName.trim()) {
      setNameRequiredWarning(true);
      nameInputRef.current?.focus();
      return;
    }
    setNameRequiredWarning(false);
    if (retakeSlotIndex !== null) {
      void runCountdownAndCapture([retakeSlotIndex]);
      return;
    }
    // Reset existing session and capture 4 fresh photos
    onPhotosChange([]);
    photosRef.current = [];
    void runCountdownAndCapture([0, 1, 2, 3]);
  };

  const handleRetakeSingle = (slotIndex: number) => {
    if (isCapturing || !camera.isReady) return;
    void runCountdownAndCapture([slotIndex]);
  };

  const handleRetakeAll = () => {
    if (isCapturing) return;
    onClearRetakeSlot();
    onPhotosChange([]);
    photosRef.current = [];
  };

  const handleCancelCapture = () => {
    cancelledRef.current = true;
    setPhase({ mode: 'idle' });
  };

  return (
    <div className="min-h-screen bg-[#FDF8F5] text-[#231F20]">
      {/* Studio Top Bar */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
        <button
          type="button"
          onClick={() => {
            camera.stopCamera();
            onBackHome();
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E7DCD5] bg-white/85 px-4 py-2 text-xs font-semibold text-[#5C514D] transition hover:bg-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Home</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="font-serif-editorial text-lg font-semibold">SnapBooth</span>
          <span className="hidden rounded-full bg-[#E8F0FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#174EA6] sm:inline-block">
            Google DevFest 2026
          </span>
        </div>

        <button
          type="button"
          disabled={!allFourCaptured || isCapturing}
          onClick={() => {
            camera.stopCamera();
            onProceedToEditor();
          }}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#231F20] px-4 py-2 text-xs font-semibold text-[#FDF8F5] transition hover:bg-[#3A3436] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Strip Editor</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 pb-12 sm:px-6 lg:grid-cols-12">
        {/* Left/Main Camera Viewport */}
        <section className="lg:col-span-8">
          <div className="relative overflow-hidden rounded-[28px] border border-[#EAE0D7] bg-[#1E1A19] shadow-[0_24px_55px_-20px_rgba(35,31,32,0.28)]">
            {/* Aspect-ratio 4:3 viewfinder */}
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#221D1C]">
              <video
                ref={camera.videoRef}
                autoPlay
                playsInline
                muted
                className={`h-full w-full object-cover transition-transform duration-300 ${
                  camera.mirrored ? '-scale-x-100' : ''
                }`}
                style={{ filter: filterDef.cssPreview }}
              />

              {/* Subtle live overlay for Soft Glow / Film Grain */}
              {camera.isReady && filterDef.hasGlowOverlay && (
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-rose-100/15 via-white/10 to-amber-50/15 mix-blend-screen"
                  aria-hidden="true"
                />
              )}
              {camera.isReady && filterDef.hasGrainOverlay && (
                <div
                  className="pointer-events-none absolute inset-0 opacity-20 mix-blend-overlay"
                  style={{
                    backgroundImage:
                      'radial-gradient(rgba(255,255,255,0.45) 1px, transparent 0)',
                    backgroundSize: '3px 3px',
                  }}
                  aria-hidden="true"
                />
              )}

              {/* Viewfinder corner guides & DevFest 2026 lower-right preview badge */}
              {camera.isReady && (
                <>
                  <div className="pointer-events-none absolute inset-4 rounded-2xl border border-white/15" />
                  <div className="pointer-events-none absolute right-6 bottom-6 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-semibold text-white/95 backdrop-blur-xs">
                    <span className="flex items-center gap-0.5" aria-hidden="true">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#4285F4]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-[#EA4335]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-[#FBBC04]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-[#34A853]" />
                    </span>
                    <span>Google DevFest 2026</span>
                  </div>
                </>
              )}

              {/* Camera Loading State */}
              {camera.isLoading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#231F20]/85 px-6 text-center text-[#FDF8F5] backdrop-blur-sm">
                  <div className="mb-4 h-10 w-10 animate-spin rounded-full border-2 border-[#F6DFDC] border-t-transparent" />
                  <p className="font-serif-editorial text-xl font-medium">
                    Opening studio camera…
                  </p>
                  <p className="mt-1.5 max-w-xs text-xs text-[#D6CBC6]">
                    Please allow webcam access in your browser prompt if asked.
                  </p>
                </div>
              )}

              {/* Camera Error / Permission State */}
              {camera.error && !camera.isLoading && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#FDF8F5] px-6 py-8 text-center text-[#231F20]">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FCE5E3] text-[#B34B53]">
                    <AlertCircle className="h-7 w-7" />
                  </div>
                  <h2 className="font-serif-editorial text-2xl font-semibold">
                    {camera.error.title}
                  </h2>
                  <p className="mt-2 max-w-md text-sm text-[#5F5450]">{camera.error.message}</p>
                  <p className="mt-2 max-w-md rounded-xl bg-[#F5EDE8] px-4 py-2.5 text-xs text-[#6E615C]">
                    {camera.error.suggestion}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => void camera.startCamera()}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#231F20] px-6 py-3 text-sm font-semibold text-[#FDF8F5] transition hover:bg-[#3A3436]"
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>Retry Camera</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Countdown / Interval Overlay */}
              {phase.mode === 'counting' && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/20">
                  <span className="mb-2 rounded-full bg-black/45 px-3.5 py-1 text-xs font-semibold tracking-wider text-white/95 uppercase backdrop-blur-sm">
                    {retakeSlotIndex !== null || phase.totalInRun === 1
                      ? `Retaking Photo ${phase.targetSlot + 1}`
                      : `Photo ${phase.currentInRun} of ${phase.totalInRun}`}
                  </span>
                  <div
                    key={`${phase.targetSlot}-${phase.secondsLeft}`}
                    className="animate-countdown-pop flex h-28 w-28 items-center justify-center rounded-full border-2 border-white/60 bg-black/35 font-serif-editorial text-6xl font-bold text-white shadow-2xl backdrop-blur-md sm:h-32 sm:w-32 sm:text-7xl"
                  >
                    {phase.secondsLeft}
                  </div>
                </div>
              )}

              {phase.mode === 'interval' && (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-black/15">
                  <div className="rounded-full bg-white/90 px-5 py-2.5 text-sm font-semibold text-[#231F20] shadow-lg backdrop-blur-md">
                    Nice! Next pose ({phase.currentInRun} of {phase.totalInRun})…
                  </div>
                </div>
              )}

              {/* Shutter Flash */}
              {showFlash && (
                <div
                  key={flashKey}
                  className="animate-shutter-flash pointer-events-none absolute inset-0 bg-white"
                  aria-hidden="true"
                />
              )}

              {/* Top Overlay Status & Camera Toggles */}
              {camera.isReady && (
                <div className="absolute top-4 right-4 left-4 flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 rounded-full bg-black/45 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <span>{filterDef.name}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={camera.toggleMirror}
                      disabled={isCapturing}
                      title={camera.mirrored ? 'Mirror mode ON' : 'Mirror mode OFF'}
                      aria-pressed={camera.mirrored}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium backdrop-blur-md transition disabled:opacity-50 ${
                        camera.mirrored
                          ? 'bg-white text-[#231F20] shadow-sm'
                          : 'bg-black/45 text-white hover:bg-black/60'
                      }`}
                    >
                      <FlipHorizontal2 className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Mirror</span>
                    </button>

                    {camera.canSwitchCamera && (
                      <button
                        type="button"
                        onClick={() => void camera.switchCamera()}
                        disabled={isCapturing || camera.isLoading}
                        title="Switch front/back camera"
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md transition hover:bg-black/60 disabled:opacity-50"
                      >
                        <SwitchCamera className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Switch</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Camera Notice Banner */}
              {camera.notice && (
                <div className="absolute right-4 bottom-4 left-4 flex items-center justify-between rounded-2xl bg-black/75 px-4 py-2.5 text-xs text-white backdrop-blur-md">
                  <span>{camera.notice}</span>
                  <button
                    type="button"
                    onClick={camera.clearNotice}
                    className="ml-3 cursor-pointer rounded-full p-1 hover:bg-white/15"
                    aria-label="Dismiss notice"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Bottom Camera Controls Bar */}
            <div className="flex flex-col gap-4 bg-white px-5 py-4 sm:px-6">
              {/* Live Filter Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {FILTERS.map((filter) => {
                  const selected = filter.id === activeFilter;
                  return (
                    <button
                      key={filter.id}
                      type="button"
                      disabled={isCapturing}
                      onClick={() => onFilterChange(filter.id)}
                      className={`group flex shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                        selected
                          ? 'border-[#231F20] bg-[#231F20] text-[#FDF8F5]'
                          : 'border-[#EAE0D7] bg-[#FAF6F2] text-[#5B504C] hover:border-[#D4C4BA]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/10"
                        style={{ background: filter.swatch }}
                      />
                      <span>{filter.name}</span>
                    </button>
                  );
                })}
              </div>

              {/* Primary Shutter Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="text-xs text-[#756965]">
                  {retakeSlotIndex !== null ? (
                    <span className="font-medium text-[#A2585D]">
                      Single retake mode: Photo #{retakeSlotIndex + 1}
                    </span>
                  ) : allFourCaptured ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-[#477359]">
                      <Check className="h-3.5 w-3.5" />
                      All 4 photos captured! Ready for Strip Editor.
                    </span>
                  ) : (
                    <span>3s countdown · Auto-captures 4 poses</span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {isCapturing ? (
                    <button
                      type="button"
                      onClick={handleCancelCapture}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E2D3CB] bg-[#FAF3EF] px-5 py-3 text-sm font-semibold text-[#5C4E49] transition hover:bg-[#F3E7E1]"
                    >
                      <X className="h-4 w-4" />
                      <span>Cancel</span>
                    </button>
                  ) : (
                    <>
                      {photos.length > 0 && (
                        <button
                          type="button"
                          onClick={handleRetakeAll}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E5D8D0] bg-white px-4 py-3 text-xs font-semibold text-[#5F5450] transition hover:bg-[#FAF5F2]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          <span>Retake All</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={!camera.isReady}
                        onClick={handleStartSessionCapture}
                        className="inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-[#D96B73] px-7 py-3.5 text-sm font-semibold text-white shadow-[0_12px_26px_-8px_rgba(217,107,115,0.6)] transition hover:-translate-y-0.5 hover:bg-[#CA5B64] active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        <Camera className="h-5 w-5" />
                        <span>
                          {retakeSlotIndex !== null
                            ? `Capture Photo #${retakeSlotIndex + 1}`
                            : allFourCaptured
                            ? 'Retake Session'
                            : 'Capture 4 Photos'}
                        </span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Right/Bottom 4-Frame Capture Tray */}
        <aside className="lg:col-span-4">
          {/* Guest Name Badge / Prompt before clicking pictures */}
          <div
            className={`mb-4 rounded-[24px] border bg-white p-4 shadow-xs transition ${
              nameRequiredWarning
                ? 'border-[#EA4335] ring-2 ring-[#FCE8E6]'
                : 'border-[#EAE0D7]'
            }`}
          >
            <label
              htmlFor="booth-guest-name"
              className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#5F6368] uppercase"
            >
              <User className="h-3.5 w-3.5 text-[#1A73E8]" />
              <span>Your Name (shown at delivery)</span>
            </label>
            <input
              ref={nameInputRef}
              id="booth-guest-name"
              type="text"
              maxLength={40}
              disabled={isCapturing}
              placeholder="Enter your name before capturing…"
              value={guestName}
              onChange={(e) => {
                onGuestNameChange(e.target.value);
                if (nameRequiredWarning && e.target.value.trim()) {
                  setNameRequiredWarning(false);
                }
              }}
              className="w-full rounded-xl border border-[#E5D8D0] bg-[#FAF8F6] px-3.5 py-2 text-sm font-medium text-[#202124] outline-none focus:border-[#1A73E8] focus:bg-white"
            />
            {nameRequiredWarning && (
              <p className="mt-1.5 text-xs font-medium text-[#C5221F]">
                Please type your name before clicking pictures!
              </p>
            )}
          </div>

          <div className="rounded-[28px] border border-[#EAE0D7] bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-serif-editorial text-lg font-semibold text-[#231F20]">
                  {guestName.trim() ? `${guestName.trim()}'s 4 Poses` : 'Your 4 Poses'}
                </h2>
                <p className="text-xs text-[#796D68]">
                  Retake any single pose or customize your strip
                </p>
              </div>
              <span className="font-mono-stamp rounded-full bg-[#F5ECE7] px-2.5 py-1 text-xs font-medium text-[#6C5E58]">
                {photos.filter(Boolean).length}/4
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 lg:grid-cols-2">
              {[0, 1, 2, 3].map((slotIdx) => {
                const photo = photos[slotIdx];
                const isTarget =
                  (phase.mode === 'counting' && phase.targetSlot === slotIdx) ||
                  (phase.mode === 'interval' && phase.nextSlot === slotIdx) ||
                  retakeSlotIndex === slotIdx;

                return (
                  <div
                    key={slotIdx}
                    className={`group relative aspect-[4/3] overflow-hidden rounded-2xl border transition ${
                      isTarget
                        ? 'border-[#D96B73] ring-2 ring-[#F6D0D3]'
                        : 'border-[#EAE0D7] bg-[#FAF6F2]'
                    }`}
                  >
                    {photo ? (
                      <>
                        <img
                          src={photo.dataUrl}
                          alt={`Captured pose ${slotIdx + 1}`}
                          className="h-full w-full object-cover"
                          style={{ filter: filterDef.cssPreview }}
                        />
                        <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/55 via-black/20 to-transparent p-2">
                          <span className="font-mono-stamp text-[10px] font-semibold text-white">
                            #{slotIdx + 1}
                          </span>
                          <button
                            type="button"
                            disabled={isCapturing || !camera.isReady}
                            onClick={() => handleRetakeSingle(slotIdx)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#231F20] shadow-xs transition hover:bg-white disabled:opacity-50"
                          >
                            <RotateCcw className="h-2.5 w-2.5" />
                            <span>Retake</span>
                          </button>
                        </div>
                        <span className="pointer-events-none absolute right-1.5 bottom-1.5 rounded-full bg-black/55 px-2 py-0.5 text-[8px] font-semibold text-white backdrop-blur-xs">
                          Google DevFest 2026
                        </span>
                      </>
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center text-center">
                        <span className="font-mono-stamp text-xs font-semibold text-[#B4A6A0]">
                          0{slotIdx + 1}
                        </span>
                        <span className="mt-1 text-[11px] text-[#9E908A]">
                          {isTarget ? 'Get ready…' : 'Empty'}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {allFourCaptured && (
              <button
                type="button"
                disabled={isCapturing}
                onClick={() => {
                  camera.stopCamera();
                  onProceedToEditor();
                }}
                className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#231F20] px-5 py-3.5 text-sm font-semibold text-[#FDF8F5] shadow-md transition hover:bg-[#3A3436] disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4 text-[#F3C5A2]" />
                <span>Customize &amp; Export Strip</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </aside>
      </main>
    </div>
  );
}
