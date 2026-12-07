import { useEffect, useState } from 'react';
import { AlertCircle, Camera, Check, Download, Share2, Sparkles } from 'lucide-react';
import {
  buildExportFilename,
  downloadPngBlob,
  isWebShareFileSupported,
  sharePngBlob,
} from '../utils/exportShare';

interface ReceivePhotoScreenProps {
  receiveId: string;
  onOpenBooth: () => void;
}

interface ReceivedStripData {
  id: string;
  guestName: string;
  imageUrl: string;
}

export function ReceivePhotoScreen({ receiveId, onOpenBooth }: ReceivePhotoScreenProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ReceivedStripData | null>(null);
  const [cachedBlob, setCachedBlob] = useState<Blob | null>(null);
  const [saved, setSaved] = useState(false);
  const [shareNote, setShareNote] = useState<string | null>(null);

  const webShareSupported = isWebShareFileSupported();

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    (async () => {
      try {
        const res = await fetch(`/api/local-share/${encodeURIComponent(receiveId)}`);
        if (!res.ok) {
          throw new Error('This QR photo link has expired or is no longer active.');
        }
        const json = (await res.json()) as ReceivedStripData;
        const imgRes = await fetch(json.imageUrl);
        if (!imgRes.ok) {
          throw new Error('Could not load the photo strip.');
        }
        const blob = await imgRes.blob();
        if (cancelled) return;
        setData(json);
        setCachedBlob(blob);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load shared photo.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [receiveId]);

  const handleSave = () => {
    if (!cachedBlob || !data) return;
    downloadPngBlob(cachedBlob, buildExportFilename(data.guestName));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2500);
  };

  const handleShare = () => {
    if (!cachedBlob || !data) return;
    void sharePngBlob(cachedBlob, buildExportFilename(data.guestName), data.guestName).then(
      (res) => {
        if (res.status === 'unsupported') {
          setShareNote(res.message);
        }
      }
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#EEF4FF] via-[#FFFDF9] to-[#FCECEB] px-4 py-8 text-[#202124]">
      <div className="mx-auto max-w-md">
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#202124] text-white">
              <Camera className="h-4 w-4" />
            </span>
            <span className="font-serif-editorial text-lg font-semibold">SnapBooth</span>
          </div>
          <button
            type="button"
            onClick={onOpenBooth}
            className="cursor-pointer rounded-full border border-[#DADCE0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3C4043]"
          >
            Take New Photos
          </button>
        </div>

        <div className="rounded-[28px] border border-[#E5DDD5] bg-white p-6 text-center shadow-xl">
          {loading ? (
            <div className="py-12">
              <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-2 border-[#4285F4] border-t-transparent" />
              <p className="font-serif-editorial text-lg font-semibold">
                Developing your DevFest strip…
              </p>
            </div>
          ) : error || !data ? (
            <div className="py-8">
              <AlertCircle className="mx-auto mb-3 h-10 w-10 text-[#EA4335]" />
              <h1 className="font-serif-editorial text-xl font-semibold">Link Unavailable</h1>
              <p className="mt-2 text-sm text-[#5F6368]">{error}</p>
              <button
                type="button"
                onClick={onOpenBooth}
                className="mt-5 cursor-pointer rounded-full bg-[#202124] px-6 py-3 text-xs font-semibold text-white"
              >
                Open Photobooth
              </button>
            </div>
          ) : (
            <>
              <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#E8F0FE] px-3 py-1 text-[11px] font-semibold text-[#174EA6]">
                <Sparkles className="h-3 w-3 text-[#FBBC04]" />
                <span>Google DevFest 2026</span>
              </div>

              <h1 className="font-serif-editorial text-2xl font-semibold">
                Here are your pictures, <span className="text-[#1A73E8]">{data.guestName}</span>!
              </h1>

              <div className="my-5 flex justify-center rounded-2xl bg-[#F8F4F0] p-4">
                <img
                  src={data.imageUrl}
                  alt={`${data.guestName}'s Google DevFest 2026 Strip`}
                  className="max-h-[58vh] w-auto rounded-xl shadow-lg"
                />
              </div>

              <div className="flex flex-col gap-2.5">
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#202124] px-6 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-[#3C4043]"
                >
                  {saved ? (
                    <>
                      <Check className="h-4 w-4 text-[#34A853]" />
                      <span>Saved PNG!</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      <span>Get It Now</span>
                    </>
                  )}
                </button>

                {webShareSupported && (
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#DADCE0] bg-white px-6 py-3 text-sm font-semibold text-[#202124] hover:bg-[#F8F9FA]"
                  >
                    <Share2 className="h-4 w-4 text-[#1A73E8]" />
                    <span>Share / WhatsApp</span>
                  </button>
                )}
              </div>

              {shareNote && <p className="mt-3 text-xs text-[#5F6368]">{shareNote}</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
