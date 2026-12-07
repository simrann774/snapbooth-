import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Mail,
  MessageCircle,
  Pin,
  QrCode,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildEmailMailtoUrl,
  buildExportFilename,
  buildGmailComposeUrl,
  buildWhatsAppShareUrl,
  copyPngBlobToClipboard,
  createLocalQrHandoff,
  downloadPngBlob,
  generateQrDataUrl,
  isWebShareFileSupported,
  sharePngBlob,
  type LocalQrHandoffResult,
} from '../utils/exportShare';

export type DeliveryChannel = 'download' | 'qr' | 'email' | 'whatsapp';

interface DeliveryModalProps {
  isOpen: boolean;
  initialChannel?: DeliveryChannel;
  guestName: string;
  stripPreviewDataUrl: string | null;
  onGenerateBlob: () => Promise<Blob>;
  onOpenMemoryWall?: () => void;
  onClose: () => void;
}

export function DeliveryModal({
  isOpen,
  initialChannel = 'qr',
  guestName,
  stripPreviewDataUrl,
  onGenerateBlob,
  onOpenMemoryWall,
  onClose,
}: DeliveryModalProps) {
  const [channel, setChannel] = useState<DeliveryChannel>(initialChannel);
  const [qrUrl, setQrUrl] = useState<string | null>(null);
  const [handoff, setHandoff] = useState<LocalQrHandoffResult | null>(null);
  const [qrPreparing, setQrPreparing] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Pre-generated PNG blob so Share/Bluetooth/window.open keep synchronous user activation
  const cachedBlobRef = useRef<Blob | null>(null);

  const safeName = guestName.trim() || 'DevFest Guest';
  const webShareSupported = isWebShareFileSupported();
  const isMobileTouch =
    typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  useEffect(() => {
    if (isOpen) {
      setChannel(initialChannel);
      setStatusMessage(null);
      setCopied(false);
    }
  }, [isOpen, initialChannel]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    cachedBlobRef.current = null;
    setQrPreparing(true);
    setHandoff(null);

    (async () => {
      try {
        const blob = await onGenerateBlob();
        if (cancelled) return;
        cachedBlobRef.current = blob;

        if (stripPreviewDataUrl) {
          const created = await createLocalQrHandoff(stripPreviewDataUrl, safeName);
          if (cancelled) return;
          if (created) {
            setHandoff(created);
            const qr = await generateQrDataUrl(created.receiveUrl);
            if (!cancelled) setQrUrl(qr);
            return;
          }
        }

        // Static hosting fallback when no local Vite server middleware is running
        const fallbackOrigin =
          typeof window !== 'undefined'
            ? `${window.location.origin}${window.location.pathname}`
            : 'https://snapbooth.local';
        const qr = await generateQrDataUrl(
          `${fallbackOrigin}?event=Google-DevFest-2026&guest=${encodeURIComponent(safeName)}`
        );
        if (!cancelled) setQrUrl(qr);
      } finally {
        if (!cancelled) setQrPreparing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen, onGenerateBlob, safeName, stripPreviewDataUrl]);

  if (!isOpen) return null;

  const ensureBlob = async (): Promise<Blob> => {
    if (cachedBlobRef.current) return cachedBlobRef.current;
    const blob = await onGenerateBlob();
    cachedBlobRef.current = blob;
    return blob;
  };

  const handleDownload = async () => {
    const blob = await ensureBlob();
    downloadPngBlob(blob, buildExportFilename(safeName));
    setStatusMessage(`Saved! Enjoy your Google DevFest 2026 photos, ${safeName}.`);
  };

  const handleCopyImage = async () => {
    const blob = await ensureBlob();
    const ok = await copyPngBlobToClipboard(blob);
    if (ok) {
      setCopied(true);
      setStatusMessage(`Copied PNG to clipboard for ${safeName}! Press Ctrl+V anywhere to paste it.`);
      window.setTimeout(() => setCopied(false), 2400);
    } else {
      setStatusMessage('Clipboard image copy is unavailable in this browser—use Save PNG instead.');
    }
  };

  const handleOpenGmail = () => {
    if (!emailInput.trim() || !emailInput.includes('@')) {
      setStatusMessage('Please enter a valid email address first.');
      return;
    }
    const gmailUrl = buildGmailComposeUrl(emailInput, safeName, handoff?.receiveUrl);
    const blob = cachedBlobRef.current;
    if (blob) {
      const filename = buildExportFilename(safeName);
      downloadPngBlob(blob, filename);
      void copyPngBlobToClipboard(blob);
    } else {
      void ensureBlob().then((b) => {
        downloadPngBlob(b, buildExportFilename(safeName));
        void copyPngBlobToClipboard(b);
      });
    }
    // Open Gmail synchronously inside user click so popup blocker never blocks it
    window.open(gmailUrl, '_blank', 'noopener,noreferrer');
    setStatusMessage(
      `Gmail opened for ${safeName}! Your strip PNG is copied to clipboard & saved—press Ctrl+V in Gmail or attach the PNG.`
    );
  };

  const handleOpenMailApp = () => {
    if (!emailInput.trim() || !emailInput.includes('@')) {
      setStatusMessage('Please enter a valid email address first.');
      return;
    }
    const mailtoUrl = buildEmailMailtoUrl(emailInput, safeName, handoff?.receiveUrl);
    const blob = cachedBlobRef.current;
    if (blob) {
      downloadPngBlob(blob, buildExportFilename(safeName));
      void copyPngBlobToClipboard(blob);
    } else {
      void ensureBlob().then((b) => {
        downloadPngBlob(b, buildExportFilename(safeName));
        void copyPngBlobToClipboard(b);
      });
    }

    const link = document.createElement('a');
    link.href = mailtoUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setStatusMessage(
      `${safeName}, your PNG was saved & copied and your default mail app was triggered—attach or paste the PNG before sending.`
    );
  };

  const handleSendWhatsApp = () => {
    const blob = cachedBlobRef.current;
    const filename = buildExportFilename(safeName);

    if (blob && webShareSupported && isMobileTouch && !whatsappPhone.trim()) {
      // On mobile touch devices, invoke native Share Sheet synchronously to send the PNG directly to WhatsApp
      void sharePngBlob(blob, filename, safeName).then((res) => {
        if (res.status === 'shared') {
          setStatusMessage(`Shared directly for ${safeName}!`);
        } else if (res.status === 'unsupported') {
          downloadPngBlob(blob, filename);
          void copyPngBlobToClipboard(blob);
          window.open(
            buildWhatsAppShareUrl(safeName, whatsappPhone, handoff?.receiveUrl),
            '_blank',
            'noopener,noreferrer'
          );
          setStatusMessage(
            `${safeName}, WhatsApp opened and your PNG is copied & saved—paste (Ctrl+V) or attach it in your chat!`
          );
        }
      });
      return;
    }

    if (blob) {
      downloadPngBlob(blob, filename);
      void copyPngBlobToClipboard(blob);
    } else {
      void ensureBlob().then((b) => {
        downloadPngBlob(b, filename);
        void copyPngBlobToClipboard(b);
      });
    }

    // Open WhatsApp synchronously in click handler after initiating local download
    window.open(
      buildWhatsAppShareUrl(safeName, whatsappPhone, handoff?.receiveUrl),
      '_blank',
      'noopener,noreferrer'
    );

    setStatusMessage(
      `${safeName}, WhatsApp opened and your PNG is copied to clipboard & saved—press Ctrl+V in WhatsApp to send the photo!`
    );
  };

  const channels: Array<{ id: DeliveryChannel; label: string; icon: React.ReactNode }> = [
    { id: 'qr', label: 'QR Code', icon: <QrCode className="h-4 w-4" /> },
    { id: 'email', label: 'Email', icon: <Mail className="h-4 w-4" /> },
    { id: 'whatsapp', label: 'WhatsApp', icon: <MessageCircle className="h-4 w-4" /> },
    { id: 'download', label: 'Get It Now', icon: <Download className="h-4 w-4" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202124]/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delivery-modal-title"
    >
      <div className="animate-strip-reveal relative w-full max-w-2xl overflow-hidden rounded-[28px] border border-[#E6DCD4] bg-[#FFFDF9] text-[#202124] shadow-2xl">
        {/* Header with Guest Name */}
        <div className="flex items-start justify-between border-b border-[#EFE6DF] bg-gradient-to-r from-[#E8F0FE] via-[#FFFDF9] to-[#FCE8E6] px-6 py-5">
          <div>
            <div className="mb-1 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-[#174EA6] shadow-2xs">
              <Sparkles className="h-3 w-3 text-[#FBBC04]" />
              <span>Google DevFest 2026 · Delivery Booth</span>
            </div>
            <h2
              id="delivery-modal-title"
              className="font-serif-editorial text-2xl font-semibold text-[#202124]"
            >
              Here are your pictures, <span className="text-[#1A73E8]">{safeName}</span>!
            </h2>
            <p className="mt-0.5 text-xs text-[#5F6368]">
              Choose how you&apos;d like to receive your Google DevFest 2026 photo strip.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close delivery modal"
            className="cursor-pointer rounded-full p-2 text-[#5F6368] transition hover:bg-black/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-12">
          {/* Left: Channel Selector + Mini Strip Preview */}
          <div className="space-y-3 sm:col-span-5">
            <div className="grid grid-cols-2 gap-2">
              {channels.map((c) => {
                const active = channel === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setChannel(c.id);
                      setStatusMessage(null);
                    }}
                    className={`flex cursor-pointer items-center gap-2 rounded-2xl border px-3 py-2.5 text-xs font-semibold transition ${
                      active
                        ? 'border-[#1A73E8] bg-[#E8F0FE] text-[#174EA6]'
                        : 'border-[#EAE0D7] bg-white text-[#3C4043] hover:border-[#C5D4F0]'
                    }`}
                  >
                    {c.icon}
                    <span>{c.label}</span>
                  </button>
                );
              })}
            </div>

            {stripPreviewDataUrl && (
              <div className="flex flex-col items-center rounded-2xl border border-[#EFE6DF] bg-[#F8F4F0] p-3">
                <img
                  src={stripPreviewDataUrl}
                  alt={`${safeName}'s Google DevFest 2026 strip`}
                  className="max-h-48 w-auto rounded-lg shadow-md"
                />
                <span className="mt-2 text-[11px] font-medium text-[#5F6368]">
                  Prepared for {safeName}
                </span>
              </div>
            )}
          </div>

          {/* Right: Active Delivery Channel Panel */}
          <div className="flex flex-col justify-between rounded-2xl border border-[#EFE6DF] bg-white p-5 sm:col-span-7">
            {channel === 'qr' && (
              <div className="flex flex-col items-center text-center">
                <h3 className="text-sm font-semibold text-[#202124]">
                  Scan QR on Your Phone, {safeName}
                </h3>
                <p className="mt-1 text-xs text-[#5F6368]">
                  {handoff
                    ? 'Scan with any phone on the same Wi-Fi to view & save your strip PNG directly!'
                    : 'Scan or save/copy your PNG directly.'}
                </p>

                {qrPreparing || !qrUrl ? (
                  <div className="my-4 flex h-44 w-44 items-center justify-center rounded-2xl bg-[#F5F1ED] text-xs text-[#7A6D68]">
                    Generating live QR…
                  </div>
                ) : (
                  <div className="my-3 rounded-2xl border border-[#E5DDD5] bg-[#FFFDF9] p-3 shadow-sm">
                    <img src={qrUrl} alt="DevFest 2026 QR Code" className="h-40 w-40" />
                  </div>
                )}

                {handoff && (
                  <div className="mb-3 flex flex-col items-center gap-1">
                    <span className="font-mono-stamp max-w-64 truncate rounded-full bg-[#F1F5FE] px-3 py-1 text-[10px] text-[#174EA6]">
                      {handoff.receiveUrl}
                    </span>
                    <a
                      href={handoff.localUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1A73E8] hover:underline"
                    >
                      <span>Open QR Photo Page</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}

                <div className="flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDownload()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-gradient-to-r from-[#4285F4] to-[#1A73E8] px-4 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Get It Now</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyImage()}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DADCE0] bg-white px-4 py-2 text-xs font-semibold text-[#3C4043] hover:bg-[#F8F9FA]"
                  >
                    {copied ? (
                      <Check className="h-3.5 w-3.5 text-[#34A853]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    <span>{copied ? 'Copied' : 'Copy Image'}</span>
                  </button>
                </div>
              </div>
            )}

            {channel === 'email' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#202124]">
                    Send via Email, {safeName}
                  </h3>
                  <p className="mt-1 text-xs text-[#5F6368]">
                    Enter your email address. We&apos;ll copy your PNG to clipboard, download it, and
                    open Gmail or your Mail app so you can paste (`Ctrl+V`) or attach it.
                  </p>
                </div>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full rounded-xl border border-[#DADCE0] bg-[#FAF8F6] px-4 py-2.5 text-sm outline-none focus:border-[#1A73E8] focus:bg-white"
                />
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={handleOpenGmail}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#1A73E8] px-4 py-3 text-xs font-semibold text-white transition hover:bg-[#1765CC]"
                  >
                    <Mail className="h-4 w-4" />
                    <span>Open in Gmail</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenMailApp}
                    className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#DADCE0] bg-white px-4 py-3 text-xs font-semibold text-[#202124] transition hover:bg-[#F8F9FA]"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Mail App (mailto)</span>
                  </button>
                </div>
              </div>
            )}

            {channel === 'whatsapp' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#202124]">
                    Send via WhatsApp, {safeName}
                  </h3>
                  <p className="mt-1 text-xs text-[#5F6368]">
                    Optionally enter a WhatsApp number (with country code). Your strip PNG will be
                    copied &amp; saved—paste (`Ctrl+V`) or attach directly in WhatsApp!
                  </p>
                </div>
                <input
                  type="tel"
                  placeholder="Optional phone e.g. 15551234567"
                  value={whatsappPhone}
                  onChange={(e) => setWhatsappPhone(e.target.value)}
                  className="w-full rounded-xl border border-[#DADCE0] bg-[#FAF8F6] px-4 py-2.5 text-sm outline-none focus:border-[#34A853] focus:bg-white"
                />
                <button
                  type="button"
                  onClick={handleSendWhatsApp}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 text-xs font-semibold text-[#0F2918] transition hover:bg-[#20BD5A]"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>Open WhatsApp &amp; Copy PNG</span>
                </button>
              </div>
            )}

            {channel === 'download' && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-sm font-semibold text-[#202124]">
                    Your Strip Just Dropped, {safeName}!
                  </h3>
                  <p className="mt-1 text-xs text-[#5F6368]">
                    Grab your full-resolution Google DevFest 2026 photo strip with all filters,
                    stickers, and watermarks rendered cleanly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDownload()}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#4285F4] via-[#EA4335] to-[#FBBC04] px-5 py-3.5 text-xs font-bold text-white shadow-md transition hover:brightness-110"
                >
                  <Download className="h-4 w-4" />
                  <span>Get It Now</span>
                </button>
              </div>
            )}

            {statusMessage && (
              <div className="mt-4 rounded-xl border border-[#DCE8DE] bg-[#EDF7F0] px-3.5 py-2.5 text-xs font-medium text-[#1D5E34]">
                {statusMessage}
              </div>
            )}

            {onOpenMemoryWall && (
              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[#F5DC89] bg-[#FEF8E2] px-3.5 py-2.5">
                <span className="text-[11px] font-medium text-[#5B4308]">
                  Want to leave a memory for next year?
                </span>
                <button
                  type="button"
                  onClick={onOpenMemoryWall}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[#202124] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#3C4043]"
                >
                  <Pin className="h-3 w-3" />
                  <span>2027 Wall</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
