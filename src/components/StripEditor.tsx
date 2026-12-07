import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Camera,
  Check,
  Download,
  Image as ImageIcon,
  LayoutGrid,
  Mail,
  MessageCircle,
  Minus,
  Palette,
  Pin,
  Plus,
  QrCode,
  RotateCcw,
  RotateCw,
  Share2,
  Sliders,
  Sparkles,
  Square,
  Sticker as StickerIconLucide,
  Trash2,
  Type,
} from 'lucide-react';
import { FILTERS } from '../constants/filters';
import { STICKERS } from '../constants/stickers';
import { STUDIO_THEMES } from '../constants/themes';
import type {
  CaptionFont,
  CapturedPhoto,
  CustomTextOverlay,
  FrameCornerStyle,
  LayoutOrientation,
  PhotoCount,
  PlacedSticker,
  StickerId,
  StripAnimation,
  StripConfig,
  StripPattern,
} from '../types/photobooth';
import {
  buildExportFilename,
  canvasToPngBlob,
  downloadPngBlob,
  isWebShareFileSupported,
  sharePngBlob,
} from '../utils/exportShare';
import { getStripLayoutGeometry, renderPhotoStripCanvas } from '../utils/stripRenderer';
import { loadMemoryWallNotes } from '../utils/memoryWall';
import { DeliveryModal, type DeliveryChannel } from './DeliveryModal';
import { MemoryWallModal } from './MemoryWallModal';
import { StickerIcon } from './StickerIcon';

interface StripEditorProps {
  photos: CapturedPhoto[];
  config: StripConfig;
  onConfigChange: (updater: (prev: StripConfig) => StripConfig) => void;
  onRetakeSingle: (slotIndex: number) => void;
  onRetakeAll: () => void;
}

type EditorTab = 'layout' | 'filters' | 'style' | 'text' | 'stickers';

type DragTarget =
  | { kind: 'sticker'; id: string }
  | { kind: 'text'; id: string };

export function StripEditor({
  photos,
  config,
  onConfigChange,
  onRetakeSingle,
  onRetakeAll,
}: StripEditorProps) {
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewWrapRef = useRef<HTMLDivElement | null>(null);

  const [activeTab, setActiveTab] = useState<EditorTab>('layout');
  const [isRendering, setIsRendering] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [shareMessage, setShareMessage] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<DragTarget | null>(null);
  const [dragging, setDragging] = useState<DragTarget | null>(null);
  const [deliveryOpen, setDeliveryOpen] = useState(false);
  const [deliveryChannel, setDeliveryChannel] = useState<DeliveryChannel>('qr');
  const [wallOpen, setWallOpen] = useState(false);
  const [wallNotesCount, setWallNotesCount] = useState(() => loadMemoryWallNotes().length);
  const [stripPreviewDataUrl, setStripPreviewDataUrl] = useState<string | null>(null);

  // New floating text input state
  const [newOverlayText, setNewOverlayText] = useState('');
  const [newOverlayColor, setNewOverlayColor] = useState('#2E2724');

  const safeGuestName = config.guestName.trim() || 'DevFest Guest';
  const webShareSupported = isWebShareFileSupported();
  const layout = getStripLayoutGeometry(config.photoCount, config.orientation);

  // Render live Canvas preview whenever photos or config change
  useEffect(() => {
    let cancelled = false;
    setIsRendering(true);

    const timer = window.setTimeout(async () => {
      try {
        const rendered = await renderPhotoStripCanvas(photos, config);
        if (cancelled) return;
        const target = previewCanvasRef.current;
        if (!target) return;
        target.width = rendered.width;
        target.height = rendered.height;
        const ctx = target.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, target.width, target.height);
          ctx.drawImage(rendered, 0, 0);
        }
        setStripPreviewDataUrl(rendered.toDataURL('image/png'));
      } finally {
        if (!cancelled) setIsRendering(false);
      }
    }, 30);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [photos, config]);

  // Pointer drag handling for stickers & floating text overlays
  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragging || !previewWrapRef.current) return;
      const rect = previewWrapRef.current.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = Math.min(0.96, Math.max(0.04, (e.clientX - rect.left) / rect.width));
      const ny = Math.min(0.96, Math.max(0.04, (e.clientY - rect.top) / rect.height));

      if (dragging.kind === 'sticker') {
        onConfigChange((prev) => ({
          ...prev,
          stickers: prev.stickers.map((s) =>
            s.id === dragging.id ? { ...s, x: nx, y: ny } : s
          ),
        }));
      } else {
        onConfigChange((prev) => ({
          ...prev,
          textOverlays: prev.textOverlays.map((t) =>
            t.id === dragging.id ? { ...t, x: nx, y: ny } : t
          ),
        }));
      }
    },
    [dragging, onConfigChange]
  );

  const handlePointerUp = useCallback(() => {
    setDragging(null);
  }, []);

  const handleAddSticker = (stickerId: StickerId) => {
    const id = `stk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    // Stagger placement slightly so multiple added stickers don't stack on top of each other
    const offset = (config.stickers.length % 5) * 0.06;
    const newSticker: PlacedSticker = {
      id,
      stickerId,
      x: 0.22 + offset,
      y: 0.18 + offset,
      scale: 1,
      rotation: (config.stickers.length % 2 === 0 ? -8 : 8),
    };
    onConfigChange((prev) => ({
      ...prev,
      stickers: [...prev.stickers, newSticker],
    }));
    setSelectedItem({ kind: 'sticker', id });
  };

  const handleAddTextOverlay = () => {
    const trimmed = newOverlayText.trim();
    if (!trimmed) return;
    const id = `txt-${Date.now()}`;
    const item: CustomTextOverlay = {
      id,
      text: trimmed,
      x: 0.5,
      y: 0.14 + (config.textOverlays.length % 4) * 0.08,
      color: newOverlayColor,
      font: config.captionFont,
      size: 28,
      rotation: 0,
    };
    onConfigChange((prev) => ({
      ...prev,
      textOverlays: [...prev.textOverlays, item],
    }));
    setNewOverlayText('');
    setSelectedItem({ kind: 'text', id });
  };

  const generateStripBlob = useCallback(async (): Promise<Blob> => {
    const rendered = await renderPhotoStripCanvas(photos, config);
    return canvasToPngBlob(rendered);
  }, [photos, config]);

  const handleDownloadPng = async () => {
    setIsExporting(true);
    setShareMessage(null);
    try {
      const blob = await generateStripBlob();
      downloadPngBlob(blob, buildExportFilename(safeGuestName));
      setDownloadSuccess(true);
      setShareMessage(`Saved for ${safeGuestName}! Enjoy your Google DevFest 2026 pictures.`);
      window.setTimeout(() => setDownloadSuccess(false), 2600);
    } catch {
      setShareMessage('Unable to export PNG. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleSharePng = async () => {
    setIsExporting(true);
    setShareMessage(null);
    try {
      const blob = await generateStripBlob();
      const result = await sharePngBlob(blob, buildExportFilename(safeGuestName), safeGuestName);
      if (result.status === 'shared') {
        setShareMessage(`Shared for ${safeGuestName}!`);
      } else if (result.status === 'unsupported') {
        setShareMessage(result.message);
      }
    } catch {
      setShareMessage('Could not share image. Try downloading or using the Delivery options.');
    } finally {
      setIsExporting(false);
    }
  };

  const openDelivery = (ch: DeliveryChannel) => {
    setDeliveryChannel(ch);
    setDeliveryOpen(true);
  };

  const selectedSticker =
    selectedItem?.kind === 'sticker'
      ? config.stickers.find((s) => s.id === selectedItem.id) ?? null
      : null;

  const selectedOverlay =
    selectedItem?.kind === 'text'
      ? config.textOverlays.find((t) => t.id === selectedItem.id) ?? null
      : null;

  const tabs: Array<{ id: EditorTab; label: string; icon: React.ReactNode }> = [
    { id: 'layout', label: 'Layout', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
    { id: 'filters', label: 'Filters', icon: <Sliders className="h-3.5 w-3.5" /> },
    { id: 'style', label: 'Style', icon: <Palette className="h-3.5 w-3.5" /> },
    { id: 'text', label: 'Text', icon: <Type className="h-3.5 w-3.5" /> },
    { id: 'stickers', label: 'Stickers', icon: <StickerIconLucide className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="min-h-screen bg-[#FDF8F5] text-[#231F20]">
      {/* Top Studio Header */}
      <header className="sticky top-0 z-30 border-b border-[#EDE3DC] bg-[#FDF8F5]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onRetakeAll}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6DAD2] bg-white px-3.5 py-2 text-xs font-semibold text-[#5B504C] transition hover:bg-[#FAF5F2]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Retake All</span>
            </button>
            <div>
              <span className="font-serif-editorial text-lg font-semibold">Strip Studio</span>
              <span className="ml-2 hidden rounded-full bg-[#E8F0FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#174EA6] sm:inline-block">
                Ready for {safeGuestName}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openDelivery('qr')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D4E2FA] bg-[#E8F0FE] px-4 py-2 text-xs font-semibold text-[#174EA6] transition hover:bg-[#DCE9FD]"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>Deliver / Send</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={() => void handleSharePng()}
              title={
                webShareSupported
                  ? 'Share strip via Web Share API'
                  : 'Web Share availability depends on browser'
              }
              className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#E3D5CD] bg-white px-4 py-2 text-xs font-semibold text-[#3C3431] transition hover:bg-[#FAF4F0] disabled:opacity-50"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Share</span>
            </button>

            <button
              type="button"
              disabled={isExporting}
              onClick={() => void handleDownloadPng()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#4285F4] via-[#EA4335] to-[#FBBC04] px-5 py-2 text-xs font-bold text-white shadow-md transition hover:brightness-110 disabled:opacity-50"
            >
              {downloadSuccess ? (
                <>
                  <Check className="h-3.5 w-3.5 text-white" />
                  <span>Got It!</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  <span>{isExporting ? 'Crafting…' : 'Get It Now'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {shareMessage && (
          <div className="border-t border-[#EDE3DC] bg-[#FAF2ED] px-4 py-2 text-center text-xs text-[#695B56]">
            {shareMessage}
          </div>
        )}
      </header>

      <main className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-6 sm:px-6 lg:grid-cols-12">
        {/* Left: Live Strip Preview + Interactive Overlay Handles */}
        <section className="flex flex-col items-center lg:col-span-6">
          <div className="animate-strip-reveal relative flex w-full flex-col items-center rounded-[28px] border border-[#EDE3DC] bg-[#F6EFEA]/70 p-5 sm:p-8">
            <div className="mb-3 flex w-full items-center justify-between text-[11px] font-medium text-[#7C706B]">
              <span>
                {config.orientation === 'vertical' ? 'Vertical Strip' : 'Square Grid'} ·{' '}
                {config.photoCount} {config.photoCount === 1 ? 'Photo' : 'Photos'}
              </span>
              <span>
                {isRendering
                  ? 'Updating preview…'
                  : config.stickers.length > 0 || config.textOverlays.length > 0
                  ? 'Drag stickers or text to reposition'
                  : 'High-res PNG ready'}
              </span>
            </div>

            <div
              ref={previewWrapRef}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className={`relative inline-block overflow-hidden rounded-xl select-none touch-none ${
                config.animation === 'aurora'
                  ? 'animate-theme-aurora'
                  : config.animation === 'shimmer'
                  ? 'animate-theme-shimmer'
                  : config.animation === 'pulse'
                  ? 'animate-theme-pulse'
                  : ''
              }`}
              style={{
                aspectRatio: `${layout.width} / ${layout.height}`,
                maxHeight: '68vh',
                width: config.orientation === 'square' ? 'min(100%, 460px)' : 'auto',
              }}
            >
              <canvas
                ref={previewCanvasRef}
                onClick={() => setSelectedItem(null)}
                className="block h-full w-full max-h-[68vh] rounded-xl shadow-[0_24px_55px_-16px_rgba(35,31,32,0.28)]"
              />

              {/* Interactive drag handles synced to sticker normalized coordinates */}
              {config.stickers.map((stk) => {
                const isSelected =
                  selectedItem?.kind === 'sticker' && selectedItem.id === stk.id;
                return (
                  <button
                    key={stk.id}
                    type="button"
                    aria-label={`Move ${stk.stickerId} sticker`}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setSelectedItem({ kind: 'sticker', id: stk.id });
                      setDragging({ kind: 'sticker', id: stk.id });
                    }}
                    style={{
                      left: `${stk.x * 100}%`,
                      top: `${stk.y * 100}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`absolute h-11 w-11 cursor-grab rounded-full transition active:cursor-grabbing ${
                      isSelected
                        ? 'border-2 border-dashed border-[#D96B73] bg-white/15'
                        : 'border border-transparent hover:border-white/60'
                    }`}
                  />
                );
              })}

              {/* Interactive drag handles for floating text overlays */}
              {config.textOverlays.map((txt) => {
                const isSelected =
                  selectedItem?.kind === 'text' && selectedItem.id === txt.id;
                return (
                  <button
                    key={txt.id}
                    type="button"
                    aria-label={`Move text ${txt.text}`}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setSelectedItem({ kind: 'text', id: txt.id });
                      setDragging({ kind: 'text', id: txt.id });
                    }}
                    style={{
                      left: `${txt.x * 100}%`,
                      top: `${txt.y * 100}%`,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className={`absolute min-h-8 min-w-20 cursor-grab rounded-lg px-3 py-1 transition active:cursor-grabbing ${
                      isSelected
                        ? 'border-2 border-dashed border-[#D96B73] bg-white/15'
                        : 'border border-transparent hover:border-white/60'
                    }`}
                  />
                );
              })}
            </div>

            {/* Selected Sticker or Text Quick Toolbar */}
            {selectedSticker && (
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-full border border-[#E5D8D0] bg-white px-4 py-2 shadow-sm">
                <span className="text-xs font-semibold capitalize text-[#5B504C]">
                  {selectedSticker.stickerId}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onConfigChange((prev) => ({
                      ...prev,
                      stickers: prev.stickers.map((s) =>
                        s.id === selectedSticker.id
                          ? { ...s, scale: Math.max(0.55, +(s.scale - 0.15).toFixed(2)) }
                          : s
                      ),
                    }))
                  }
                  className="cursor-pointer rounded-full p-1.5 hover:bg-[#F5ECE7]"
                  aria-label="Shrink sticker"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onConfigChange((prev) => ({
                      ...prev,
                      stickers: prev.stickers.map((s) =>
                        s.id === selectedSticker.id
                          ? { ...s, scale: Math.min(2.1, +(s.scale + 0.15).toFixed(2)) }
                          : s
                      ),
                    }))
                  }
                  className="cursor-pointer rounded-full p-1.5 hover:bg-[#F5ECE7]"
                  aria-label="Enlarge sticker"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onConfigChange((prev) => ({
                      ...prev,
                      stickers: prev.stickers.map((s) =>
                        s.id === selectedSticker.id ? { ...s, rotation: s.rotation - 15 } : s
                      ),
                    }))
                  }
                  className="cursor-pointer rounded-full p-1.5 hover:bg-[#F5ECE7]"
                  aria-label="Rotate left"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onConfigChange((prev) => ({
                      ...prev,
                      stickers: prev.stickers.map((s) =>
                        s.id === selectedSticker.id ? { ...s, rotation: s.rotation + 15 } : s
                      ),
                    }))
                  }
                  className="cursor-pointer rounded-full p-1.5 hover:bg-[#F5ECE7]"
                  aria-label="Rotate right"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onConfigChange((prev) => ({
                      ...prev,
                      stickers: prev.stickers.filter((s) => s.id !== selectedSticker.id),
                    }));
                    setSelectedItem(null);
                  }}
                  className="cursor-pointer rounded-full p-1.5 text-[#B54B55] hover:bg-[#FCE8E8]"
                  aria-label="Delete sticker"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {selectedOverlay && (
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-full border border-[#E5D8D0] bg-white px-4 py-2 shadow-sm">
                <span className="max-w-32 truncate text-xs font-semibold text-[#5B504C]">
                  “{selectedOverlay.text}”
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onConfigChange((prev) => ({
                      ...prev,
                      textOverlays: prev.textOverlays.map((t) =>
                        t.id === selectedOverlay.id ? { ...t, size: Math.max(14, t.size - 6) } : t
                      ),
                    }))
                  }
                  className="cursor-pointer rounded-full p-1.5 hover:bg-[#F5ECE7]"
                  aria-label="Decrease text size"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onConfigChange((prev) => ({
                      ...prev,
                      textOverlays: prev.textOverlays.map((t) =>
                        t.id === selectedOverlay.id ? { ...t, size: Math.min(72, t.size + 6) } : t
                      ),
                    }))
                  }
                  className="cursor-pointer rounded-full p-1.5 hover:bg-[#F5ECE7]"
                  aria-label="Increase text size"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onConfigChange((prev) => ({
                      ...prev,
                      textOverlays: prev.textOverlays.map((t) =>
                        t.id === selectedOverlay.id ? { ...t, rotation: t.rotation - 10 } : t
                      ),
                    }))
                  }
                  className="cursor-pointer rounded-full p-1.5 hover:bg-[#F5ECE7]"
                  aria-label="Rotate text left"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onConfigChange((prev) => ({
                      ...prev,
                      textOverlays: prev.textOverlays.map((t) =>
                        t.id === selectedOverlay.id ? { ...t, rotation: t.rotation + 10 } : t
                      ),
                    }))
                  }
                  className="cursor-pointer rounded-full p-1.5 hover:bg-[#F5ECE7]"
                  aria-label="Rotate text right"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onConfigChange((prev) => ({
                      ...prev,
                      textOverlays: prev.textOverlays.filter((t) => t.id !== selectedOverlay.id),
                    }));
                    setSelectedItem(null);
                  }}
                  className="cursor-pointer rounded-full p-1.5 text-[#B54B55] hover:bg-[#FCE8E8]"
                  aria-label="Delete text overlay"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right: Studio Customization Panel */}
        <section className="lg:col-span-6">
          <div className="rounded-[28px] border border-[#EAE0D7] bg-white p-5 shadow-sm sm:p-6">
            {/* Pill Tab Switcher */}
            <div className="mb-6 flex items-center gap-1.5 overflow-x-auto rounded-2xl bg-[#F6EFEA] p-1.5 no-scrollbar">
              {tabs.map((tab) => {
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex flex-1 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-white text-[#231F20] shadow-xs'
                        : 'text-[#726560] hover:text-[#231F20]'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* TAB 1: LAYOUT & PHOTOS */}
            {activeTab === 'layout' && (
              <div className="space-y-6">
                <div>
                  <h3 className="mb-2.5 text-xs font-semibold tracking-wider text-[#7A6D68] uppercase">
                    Orientation
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {(
                      [
                        { id: 'vertical', label: 'Vertical Strip', desc: 'Classic tall booth' },
                        { id: 'square', label: 'Square Layout', desc: '1:1 grid / collage' },
                      ] as Array<{ id: LayoutOrientation; label: string; desc: string }>
                    ).map((opt) => {
                      const active = config.orientation === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onConfigChange((prev) => ({ ...prev, orientation: opt.id }))
                          }
                          className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left transition ${
                            active
                              ? 'border-[#231F20] bg-[#FAF6F2] ring-1 ring-[#231F20]'
                              : 'border-[#EAE0D7] hover:border-[#D3C4BA]'
                          }`}
                        >
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3E9E2] text-[#564A46]">
                            {opt.id === 'vertical' ? (
                              <div className="h-6 w-3 rounded-[3px] border-2 border-current" />
                            ) : (
                              <Square className="h-5 w-5" />
                            )}
                          </div>
                          <div>
                            <div className="text-sm font-semibold">{opt.label}</div>
                            <div className="text-[11px] text-[#7A6D68]">{opt.desc}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <h3 className="mb-2.5 text-xs font-semibold tracking-wider text-[#7A6D68] uppercase">
                    Number of Photos
                  </h3>
                  <div className="grid grid-cols-4 gap-2.5">
                    {([1, 2, 3, 4] as PhotoCount[]).map((count) => {
                      const active = config.photoCount === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          onClick={() =>
                            onConfigChange((prev) => ({ ...prev, photoCount: count }))
                          }
                          className={`cursor-pointer rounded-2xl border py-3 text-center text-sm font-semibold transition ${
                            active
                              ? 'border-[#231F20] bg-[#231F20] text-[#FDF8F5]'
                              : 'border-[#EAE0D7] bg-[#FAF6F2] text-[#4C423E] hover:border-[#D1C1B7]'
                          }`}
                        >
                          {count} {count === 1 ? 'Photo' : 'Photos'}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Slot selection & individual retake */}
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-xs font-semibold tracking-wider text-[#7A6D68] uppercase">
                      Captured Shots &amp; Retakes
                    </h3>
                    <span className="text-[11px] text-[#8A7D77]">
                      {config.photoCount < 4 ? 'Click to include/order shots' : 'Retake any pose'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {photos.map((photo, idx) => {
                      const activeSlotPosition = config.selectedIndices
                        .slice(0, config.photoCount)
                        .indexOf(idx);
                      const isIncluded = activeSlotPosition !== -1;

                      return (
                        <div
                          key={photo.id}
                          className={`overflow-hidden rounded-2xl border transition ${
                            isIncluded
                              ? 'border-[#231F20] ring-1 ring-[#231F20]/30'
                              : 'border-[#EAE0D7] opacity-70'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (config.photoCount === 4) return;
                              onConfigChange((prev) => {
                                const current = prev.selectedIndices.slice(0, prev.photoCount);
                                if (current.includes(idx)) {
                                  return prev;
                                }
                                const updated = [...current.slice(1), idx];
                                const rest = [0, 1, 2, 3].filter((n) => !updated.includes(n));
                                return {
                                  ...prev,
                                  selectedIndices: [...updated, ...rest],
                                };
                              });
                            }}
                            className="relative block aspect-[4/3] w-full cursor-pointer overflow-hidden bg-[#F5ECE7]"
                          >
                            <img
                              src={photo.dataUrl}
                              alt={`Pose ${idx + 1}`}
                              className="h-full w-full object-cover"
                            />
                            <span className="font-mono-stamp absolute top-1.5 left-1.5 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white">
                              #{idx + 1}
                            </span>
                            {isIncluded && config.photoCount < 4 && (
                              <span className="absolute top-1.5 right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#231F20] text-[10px] font-bold text-white">
                                <Check className="h-3 w-3" />
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => onRetakeSingle(idx)}
                            className="flex w-full cursor-pointer items-center justify-center gap-1 border-t border-[#EFE5DE] bg-[#FAF6F2] py-1.5 text-[11px] font-semibold text-[#5C504B] transition hover:bg-[#F2E7E0]"
                          >
                            <Camera className="h-3 w-3" />
                            <span>Retake</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: FILTERS & BRIGHTNESS / CONTRAST */}
            {activeTab === 'filters' && (
              <div className="space-y-6">
                <div>
                  <h3 className="mb-3 text-xs font-semibold tracking-wider text-[#7A6D68] uppercase">
                    Film &amp; Studio Filters
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {FILTERS.map((filter) => {
                      const active = config.filter === filter.id;
                      return (
                        <button
                          key={filter.id}
                          type="button"
                          onClick={() =>
                            onConfigChange((prev) => ({ ...prev, filter: filter.id }))
                          }
                          className={`flex cursor-pointer flex-col items-start rounded-2xl border p-3 text-left transition ${
                            active
                              ? 'border-[#231F20] bg-[#FAF6F2] ring-1 ring-[#231F20]'
                              : 'border-[#EAE0D7] bg-white hover:border-[#D4C4BA]'
                          }`}
                        >
                          <div
                            className="mb-2 h-8 w-full rounded-xl border border-black/5"
                            style={{ background: filter.swatch }}
                          />
                          <div className="text-xs font-semibold text-[#231F20]">{filter.name}</div>
                          <div className="text-[10px] text-[#7A6D68]">{filter.tagline}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Brightness & Contrast Sliders */}
                <div className="space-y-4 rounded-2xl border border-[#EFE5DE] bg-[#FAF6F2] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wider text-[#7A6D68] uppercase">
                      Tone Adjustments
                    </span>
                    {(config.brightness !== 0 || config.contrast !== 0) && (
                      <button
                        type="button"
                        onClick={() =>
                          onConfigChange((prev) => ({ ...prev, brightness: 0, contrast: 0 }))
                        }
                        className="cursor-pointer text-[11px] font-semibold text-[#A5585F] hover:underline"
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
                      <span>Brightness</span>
                      <span className="font-mono-stamp text-[#6D605B]">
                        {config.brightness > 0 ? `+${config.brightness}` : config.brightness}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-50}
                      max={50}
                      step={1}
                      aria-label="Brightness"
                      value={config.brightness}
                      onChange={(e) =>
                        onConfigChange((prev) => ({
                          ...prev,
                          brightness: Number(e.target.value),
                        }))
                      }
                      className="h-2 w-full cursor-pointer accent-[#231F20]"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
                      <span>Contrast</span>
                      <span className="font-mono-stamp text-[#6D605B]">
                        {config.contrast > 0 ? `+${config.contrast}` : config.contrast}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-50}
                      max={50}
                      step={1}
                      aria-label="Contrast"
                      value={config.contrast}
                      onChange={(e) =>
                        onConfigChange((prev) => ({
                          ...prev,
                          contrast: Number(e.target.value),
                        }))
                      }
                      className="h-2 w-full cursor-pointer accent-[#231F20]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: STYLE, THEMES, ANIMATIONS & PATTERNS */}
            {activeTab === 'style' && (
              <div className="space-y-6">
                <div>
                  <h3 className="mb-2.5 text-xs font-semibold tracking-wider text-[#7A6D68] uppercase">
                    Vibrant Pastel &amp; Animated Themes
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {STUDIO_THEMES.map((theme) => {
                      const active =
                        config.backgroundColor === theme.backgroundColor &&
                        config.pattern === theme.pattern &&
                        config.animation === theme.animation;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() =>
                            onConfigChange((prev) => ({
                              ...prev,
                              backgroundColor: theme.backgroundColor,
                              borderColor: theme.borderColor,
                              textColor: theme.textColor,
                              pattern: theme.pattern,
                              animation: theme.animation,
                            }))
                          }
                          className={`relative flex cursor-pointer items-center gap-2.5 rounded-2xl border p-2.5 text-left transition ${
                            active
                              ? 'border-[#231F20] bg-[#FAF6F2] ring-1 ring-[#231F20]'
                              : 'border-[#EAE0D7] hover:border-[#D4C4BA]'
                          }`}
                        >
                          <span
                            className="h-7 w-7 shrink-0 rounded-xl border border-black/10"
                            style={{ backgroundColor: theme.backgroundColor }}
                          />
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold">{theme.name}</div>
                            {theme.badge && (
                              <span className="inline-block rounded-full bg-[#E8F0FE] px-1.5 py-0.2 text-[9px] font-bold text-[#1A73E8]">
                                ✨ {theme.badge}
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Strip Animation */}
                <div>
                  <h4 className="mb-2 text-xs font-semibold tracking-wider text-[#7A6D68] uppercase">
                    Strip Glow &amp; Animation
                  </h4>
                  <div className="grid grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'none', label: 'Static' },
                        { id: 'aurora', label: 'Aurora' },
                        { id: 'shimmer', label: 'Shimmer' },
                        { id: 'pulse', label: 'Pulse' },
                      ] as Array<{ id: StripAnimation; label: string }>
                    ).map((anim) => (
                      <button
                        key={anim.id}
                        type="button"
                        onClick={() =>
                          onConfigChange((prev) => ({ ...prev, animation: anim.id }))
                        }
                        className={`cursor-pointer rounded-xl border px-2.5 py-2 text-xs font-semibold transition ${
                          config.animation === anim.id
                            ? 'border-[#1A73E8] bg-[#E8F0FE] text-[#174EA6]'
                            : 'border-[#EAE0D7] bg-[#FAF6F2] text-[#4C423E]'
                        }`}
                      >
                        {anim.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Custom Color Pickers */}
                <div className="grid grid-cols-3 gap-3 rounded-2xl border border-[#EFE5DE] bg-[#FAF6F2] p-4">
                  <label className="flex flex-col gap-1.5 text-xs font-medium">
                    <span>Strip Color</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.backgroundColor}
                        onChange={(e) =>
                          onConfigChange((prev) => ({
                            ...prev,
                            backgroundColor: e.target.value,
                          }))
                        }
                        className="h-8 w-10 cursor-pointer rounded-lg border border-[#DED2CA] bg-white p-0.5"
                      />
                      <span className="font-mono-stamp text-[10px] text-[#7A6D68]">
                        {config.backgroundColor}
                      </span>
                    </div>
                  </label>

                  <label className="flex flex-col gap-1.5 text-xs font-medium">
                    <span>Border Color</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.borderColor}
                        onChange={(e) =>
                          onConfigChange((prev) => ({
                            ...prev,
                            borderColor: e.target.value,
                          }))
                        }
                        className="h-8 w-10 cursor-pointer rounded-lg border border-[#DED2CA] bg-white p-0.5"
                      />
                      <span className="font-mono-stamp text-[10px] text-[#7A6D68]">
                        {config.borderColor}
                      </span>
                    </div>
                  </label>

                  <label className="flex flex-col gap-1.5 text-xs font-medium">
                    <span>Text Color</span>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.textColor}
                        onChange={(e) =>
                          onConfigChange((prev) => ({
                            ...prev,
                            textColor: e.target.value,
                          }))
                        }
                        className="h-8 w-10 cursor-pointer rounded-lg border border-[#DED2CA] bg-white p-0.5"
                      />
                      <span className="font-mono-stamp text-[10px] text-[#7A6D68]">
                        {config.textColor}
                      </span>
                    </div>
                  </label>
                </div>

                {/* Pattern & Corners & Border width */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <h4 className="mb-2 text-xs font-semibold tracking-wider text-[#7A6D68] uppercase">
                      Background Pattern
                    </h4>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'solid', label: 'Solid' },
                          { id: 'dots', label: 'Polka Dots' },
                          { id: 'checker', label: 'Gingham' },
                          { id: 'film', label: '35mm Film' },
                          { id: 'stripes', label: 'Candy Stripes' },
                          { id: 'grid', label: 'Tech Grid' },
                          { id: 'confetti', label: 'DevFest Confetti' },
                          { id: 'waves', label: 'Retro Waves' },
                        ] as Array<{ id: StripPattern; label: string }>
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            onConfigChange((prev) => ({ ...prev, pattern: p.id }))
                          }
                          className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            config.pattern === p.id
                              ? 'border-[#231F20] bg-[#231F20] text-white'
                              : 'border-[#EAE0D7] bg-[#FAF6F2] text-[#4C423E]'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="mb-2 text-xs font-semibold tracking-wider text-[#7A6D68] uppercase">
                      Frame Corners &amp; Borders
                    </h4>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { id: 'rounded', label: 'Soft Rounded' },
                          { id: 'sharp', label: 'Classic Sharp' },
                        ] as Array<{ id: FrameCornerStyle; label: string }>
                      ).map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() =>
                            onConfigChange((prev) => ({ ...prev, cornerStyle: c.id }))
                          }
                          className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                            config.cornerStyle === c.id
                              ? 'border-[#231F20] bg-[#231F20] text-white'
                              : 'border-[#EAE0D7] bg-[#FAF6F2] text-[#4C423E]'
                          }`}
                        >
                          {c.label}
                        </button>
                      ))}
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-medium">
                        <input
                          type="checkbox"
                          checked={config.showFrameBorders}
                          onChange={(e) =>
                            onConfigChange((prev) => ({
                              ...prev,
                              showFrameBorders: e.target.checked,
                            }))
                          }
                          className="h-4 w-4 accent-[#231F20]"
                        />
                        <span>Photo Frame Outline</span>
                      </label>

                      <label className="flex items-center gap-2 text-xs font-medium">
                        <span>Outer</span>
                        <input
                          type="range"
                          min={0}
                          max={16}
                          step={2}
                          value={config.borderWidth}
                          onChange={(e) =>
                            onConfigChange((prev) => ({
                              ...prev,
                              borderWidth: Number(e.target.value),
                            }))
                          }
                          className="w-20 cursor-pointer accent-[#231F20]"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: TEXT, CAPTION & DATE */}
            {activeTab === 'text' && (
              <div className="space-y-5">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold tracking-wider text-[#7A6D68] uppercase">
                    Strip Caption
                  </label>
                  <input
                    type="text"
                    maxLength={48}
                    placeholder="e.g. Saturday studio memories"
                    value={config.caption}
                    onChange={(e) =>
                      onConfigChange((prev) => ({ ...prev, caption: e.target.value }))
                    }
                    className="w-full rounded-2xl border border-[#E5D8D0] bg-[#FAF6F2] px-4 py-3 text-sm text-[#231F20] outline-none transition focus:border-[#231F20] focus:bg-white"
                  />
                </div>

                <div>
                  <h3 className="mb-2 text-xs font-semibold tracking-wider text-[#7A6D68] uppercase">
                    Typography
                  </h3>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {(
                      [
                        { id: 'serif', label: 'Editorial', cls: 'font-serif-editorial' },
                        { id: 'sans', label: 'Modern', cls: 'font-sans' },
                        { id: 'mono', label: 'Film Stamp', cls: 'font-mono-stamp' },
                        { id: 'hand', label: 'Handwritten', cls: 'font-handwritten text-base' },
                      ] as Array<{ id: CaptionFont; label: string; cls: string }>
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          onConfigChange((prev) => ({ ...prev, captionFont: f.id }))
                        }
                        className={`cursor-pointer rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                          config.captionFont === f.id
                            ? 'border-[#231F20] bg-[#231F20] text-white'
                            : 'border-[#EAE0D7] bg-[#FAF6F2] text-[#4C423E]'
                        } ${f.cls}`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Date Stamp */}
                <div className="rounded-2xl border border-[#EFE5DE] bg-[#FAF6F2] p-4">
                  <div className="flex items-center justify-between">
                    <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                      <Calendar className="h-4 w-4 text-[#8B6B62]" />
                      <span>Include Date Stamp</span>
                    </label>
                    <input
                      type="checkbox"
                      checked={config.showDate}
                      onChange={(e) =>
                        onConfigChange((prev) => ({ ...prev, showDate: e.target.checked }))
                      }
                      className="h-4 w-4 cursor-pointer accent-[#231F20]"
                    />
                  </div>
                  {config.showDate && (
                    <input
                      type="text"
                      maxLength={32}
                      value={config.dateText}
                      onChange={(e) =>
                        onConfigChange((prev) => ({ ...prev, dateText: e.target.value }))
                      }
                      className="font-mono-stamp mt-3 w-full rounded-xl border border-[#E5D8D0] bg-white px-3.5 py-2 text-xs text-[#231F20] outline-none focus:border-[#231F20]"
                    />
                  )}
                </div>

                {/* Add Floating Custom Text */}
                <div className="rounded-2xl border border-[#EFE5DE] bg-[#FAF6F2] p-4">
                  <h3 className="mb-2 text-xs font-semibold tracking-wider text-[#7A6D68] uppercase">
                    Add Floating Text Anywhere
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      maxLength={32}
                      placeholder="Add a note (e.g. besties!)"
                      value={newOverlayText}
                      onChange={(e) => setNewOverlayText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleAddTextOverlay();
                      }}
                      className="min-w-40 flex-1 rounded-xl border border-[#E5D8D0] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#231F20]"
                    />
                    <input
                      type="color"
                      aria-label="Floating text color"
                      value={newOverlayColor}
                      onChange={(e) => setNewOverlayColor(e.target.value)}
                      className="h-9 w-10 cursor-pointer rounded-xl border border-[#E5D8D0] bg-white p-0.5"
                    />
                    <button
                      type="button"
                      disabled={!newOverlayText.trim()}
                      onClick={handleAddTextOverlay}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#231F20] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#3A3436] disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                  {config.textOverlays.length > 0 && (
                    <p className="mt-2 text-[11px] text-[#7A6D68]">
                      Click and drag text on the preview to position, resize, or rotate it.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* TAB 5: STICKERS */}
            {activeTab === 'stickers' && (
              <div className="space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-semibold tracking-wider text-[#7A6D68] uppercase">
                      Decorative Stickers
                    </h3>
                    <p className="mt-0.5 text-xs text-[#8A7D77]">
                      Tap a sticker to place it on your strip, then drag to move.
                    </p>
                  </div>
                  {config.stickers.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onConfigChange((prev) => ({ ...prev, stickers: [] }));
                        setSelectedItem(null);
                      }}
                      className="cursor-pointer rounded-full border border-[#E8D9D5] px-3 py-1 text-[11px] font-semibold text-[#A5585F] hover:bg-[#FCEAEA]"
                    >
                      Clear All ({config.stickers.length})
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {STICKERS.map((sticker) => (
                    <button
                      key={sticker.id}
                      type="button"
                      onClick={() => handleAddSticker(sticker.id)}
                      className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border border-[#EAE0D7] bg-[#FAF6F2] p-3.5 transition hover:-translate-y-0.5 hover:border-[#231F20] hover:bg-white"
                    >
                      <StickerIcon stickerId={sticker.id} size={42} />
                      <span className="text-xs font-medium text-[#463D39]">{sticker.label}</span>
                    </button>
                  ))}
                </div>

                {config.stickers.length > 0 && (
                  <div className="rounded-2xl border border-[#EFE5DE] bg-[#FAF6F2] p-3.5 text-xs text-[#6B5F5B]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <Sparkles className="h-3.5 w-3.5 text-[#D96B73]" />
                      Tip: Tap any sticker on the strip preview to resize, rotate, or remove it.
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Personalized Delivery Bar addressing Guest Name */}
          <div className="mt-4 rounded-2xl border border-[#DCE5F5] bg-gradient-to-r from-[#EBF3FE] via-[#FFFDF9] to-[#E6F4EA] p-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-serif-editorial text-base font-semibold text-[#202124]">
                  Ready for you, <span className="text-[#1A73E8]">{safeGuestName}</span>!
                </p>
                <p className="text-xs text-[#5F6368]">
                  Take your Google DevFest 2026 pictures via any channel:
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => openDelivery('qr')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D4E2FA] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#174EA6] transition hover:bg-[#F3F8FF]"
              >
                <QrCode className="h-3.5 w-3.5" />
                <span>QR Code</span>
              </button>
              <button
                type="button"
                onClick={() => openDelivery('email')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#EAE0D7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3C4043] transition hover:bg-[#FAF6F2]"
              >
                <Mail className="h-3.5 w-3.5 text-[#EA4335]" />
                <span>Email</span>
              </button>
              <button
                type="button"
                onClick={() => openDelivery('whatsapp')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#EAE0D7] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3C4043] transition hover:bg-[#F1FAF4]"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" />
                <span>WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={() => setWallOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#F5DC89] bg-[#FEF5D6] px-3.5 py-1.5 text-xs font-semibold text-[#6F4E00] transition hover:bg-[#FDECA9]"
              >
                <Pin className="h-3.5 w-3.5" />
                <span>2027 Memory Wall ({wallNotesCount})</span>
              </button>
            </div>
          </div>

          {/* Privacy reminder card */}
          <div className="mt-3 flex items-center justify-between rounded-2xl border border-[#EDE3DC] bg-white/80 px-4 py-3 text-xs text-[#726763]">
            <span className="inline-flex items-center gap-2">
              <ImageIcon className="h-4 w-4 text-[#7A9C86]" />
              <span>Processed locally via HTML Canvas · Never uploaded</span>
            </span>
          </div>
        </section>
      </main>

      <DeliveryModal
        isOpen={deliveryOpen}
        initialChannel={deliveryChannel}
        guestName={safeGuestName}
        stripPreviewDataUrl={stripPreviewDataUrl}
        onGenerateBlob={generateStripBlob}
        onOpenMemoryWall={() => {
          setDeliveryOpen(false);
          setWallOpen(true);
        }}
        onClose={() => setDeliveryOpen(false)}
      />

      <MemoryWallModal
        isOpen={wallOpen}
        guestName={safeGuestName}
        onNotesCountChange={setWallNotesCount}
        onClose={() => setWallOpen(false)}
      />
    </div>
  );
}
