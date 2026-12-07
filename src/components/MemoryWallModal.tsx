import { useEffect, useState } from 'react';
import { Heart, MessageSquarePlus, Pin, Trash2, X } from 'lucide-react';
import type { MemoryWallNote, WallNoteColor } from '../types/photobooth';
import {
  addMemoryWallNote,
  deleteMemoryWallNote,
  loadMemoryWallNotes,
  WALL_NOTE_STYLES,
} from '../utils/memoryWall';

interface MemoryWallModalProps {
  isOpen: boolean;
  guestName: string;
  onClose: () => void;
  onNotesCountChange?: (count: number) => void;
}

const NOTE_COLORS: WallNoteColor[] = ['blue', 'coral', 'gold', 'mint', 'lavender'];

export function MemoryWallModal({
  isOpen,
  guestName,
  onClose,
  onNotesCountChange,
}: MemoryWallModalProps) {
  const safeName = guestName.trim() || 'DevFest Guest';
  const [notes, setNotes] = useState<MemoryWallNote[]>([]);
  const [author, setAuthor] = useState(safeName);
  const [message, setMessage] = useState('');
  const [color, setColor] = useState<WallNoteColor>('gold');
  const [justPinned, setJustPinned] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const loaded = loadMemoryWallNotes();
    setNotes(loaded);
    onNotesCountChange?.(loaded.length);
    setAuthor(safeName);
    setJustPinned(false);
  }, [isOpen, onNotesCountChange, safeName]);

  if (!isOpen) return null;

  const handlePinNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    const updated = addMemoryWallNote(author, message, color);
    setNotes(updated);
    onNotesCountChange?.(updated.length);
    setMessage('');
    setJustPinned(true);
    window.setTimeout(() => setJustPinned(false), 2600);
  };

  const handleDeleteNote = (id: string) => {
    const updated = deleteMemoryWallNote(id);
    setNotes(updated);
    onNotesCountChange?.(updated.length);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#202124]/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="memory-wall-title"
    >
      <div className="animate-strip-reveal relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] border border-[#E6DCD4] bg-[#FFFDF9] text-[#202124] shadow-2xl">
        {/* Vibrant Google DevFest Gradient Header */}
        <div className="flex items-start justify-between border-b border-[#D8E2F3] bg-gradient-to-r from-[#4285F4]/20 via-[#FBBC04]/25 to-[#EA4335]/20 px-6 py-5">
          <div>
            <div className="mb-1 inline-flex items-center gap-2 rounded-full bg-white/95 px-3 py-1 text-[11px] font-bold text-[#174EA6] shadow-xs">
              <span className="flex items-center gap-1" aria-hidden="true">
                <span className="h-2 w-2 rounded-full bg-[#4285F4]" />
                <span className="h-2 w-2 rounded-full bg-[#EA4335]" />
                <span className="h-2 w-2 rounded-full bg-[#FBBC04]" />
                <span className="h-2 w-2 rounded-full bg-[#34A853]" />
              </span>
              <span>Memory Capsule · DevFest &apos;27</span>
            </div>
            <h2
              id="memory-wall-title"
              className="font-serif-editorial text-2xl font-bold text-[#202124]"
            >
              The Great Google DevFest Wall of 2027
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[#3C4043]">
              Drop a legendary memory for next year&apos;s builders,{' '}
              <span className="font-bold text-[#1A73E8]">{safeName}</span>!
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close 2027 memory wall"
            className="cursor-pointer rounded-full p-2 text-[#5F6368] transition hover:bg-black/5"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6">
          {/* Leave a Note Composer */}
          <form
            onSubmit={handlePinNote}
            className="rounded-3xl border border-[#EAE0D7] bg-white p-5 shadow-xs"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#5F6368] uppercase">
                <MessageSquarePlus className="h-3.5 w-3.5 text-[#1A73E8]" />
                <span>Leave a Note</span>
              </span>

              {/* Sticky note color picker */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-[#75797E]">Note color:</span>
                {NOTE_COLORS.map((c) => {
                  const st = WALL_NOTE_STYLES[c];
                  const active = color === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      title={st.label}
                      aria-label={`Select ${st.label} note color`}
                      style={{ backgroundColor: st.bg, borderColor: active ? st.accent : st.border }}
                      className={`h-6 w-6 cursor-pointer rounded-full border-2 transition ${
                        active ? 'scale-110 shadow-sm' : 'opacity-80 hover:opacity-100'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-4">
                <label className="mb-1 block text-[11px] font-semibold text-[#5F6368]">
                  Your Name
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-xl border border-[#E0D6CE] bg-[#FAF8F6] px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#1A73E8] focus:bg-white"
                />
              </div>

              <div className="sm:col-span-8">
                <label className="mb-1 block text-[11px] font-semibold text-[#5F6368]">
                  Your Memory for DevFest 2027
                </label>
                <textarea
                  rows={2}
                  maxLength={180}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write a favorite moment, shoutout, or note to future 2027 builders…"
                  className="w-full resize-none rounded-xl border border-[#E0D6CE] bg-[#FAF8F6] px-3.5 py-2.5 text-sm outline-none focus:border-[#1A73E8] focus:bg-white"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-stamp text-[11px] text-[#8A7D77]">
                {message.length}/180 chars
              </span>

              <div className="flex items-center gap-3">
                {justPinned && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#188038]">
                    <Heart className="h-3.5 w-3.5 fill-current" />
                    <span>Pinned to the 2027 Wall!</span>
                  </span>
                )}
                <button
                  type="submit"
                  disabled={!message.trim()}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#202124] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#3C4043] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Pin className="h-3.5 w-3.5" />
                  <span>Pin to 2027 Wall</span>
                </button>
              </div>
            </div>
          </form>

          {/* Pinned Notes Wall */}
          <div className="mt-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-bold tracking-wider text-[#5F6368] uppercase">
                Pinned Memories ({notes.length})
              </h3>
              <span className="text-[11px] text-[#80868B]">
                Stored locally on this booth browser
              </span>
            </div>

            {notes.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#DFD4CC] bg-[#FAF6F2] px-6 py-10 text-center">
                <p className="font-serif-editorial text-lg font-semibold text-[#3C4043]">
                  The 2027 Wall is ready for its first memory!
                </p>
                <p className="mt-1 text-xs text-[#75797E]">
                  Write a note above to pin your DevFest 2026 story for next year.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                {notes.map((note, idx) => {
                  const st = WALL_NOTE_STYLES[note.color] ?? WALL_NOTE_STYLES.gold;
                  const tilt = idx % 2 === 0 ? '-rotate-[0.8deg]' : 'rotate-[0.8deg]';
                  const dateLabel = new Date(note.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  });

                  return (
                    <article
                      key={note.id}
                      style={{ backgroundColor: st.bg, borderColor: st.border }}
                      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 p-4 shadow-md transition hover:rotate-0 hover:shadow-xl ${tilt}`}
                    >
                      {/* Technology / Google DevFest background motif on every note */}
                      <svg
                        viewBox="0 0 180 120"
                        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.16]"
                        aria-hidden="true"
                      >
                        <path
                          d="M15 25 H55 L70 40 H120 M140 20 V55 L125 70 H165 M20 95 H65 L80 80 H130"
                          stroke={st.accent}
                          strokeWidth="2"
                          fill="none"
                        />
                        <circle cx="55" cy="25" r="3.5" fill="#4285F4" />
                        <circle cx="120" cy="40" r="3.5" fill="#EA4335" />
                        <circle cx="140" cy="20" r="3.5" fill="#FBBC04" />
                        <circle cx="80" cy="80" r="3.5" fill="#34A853" />
                        <text
                          x="132"
                          y="106"
                          fill={st.accent}
                          fontSize="16"
                          fontWeight="700"
                          fontFamily="monospace"
                        >
                          {'</>'}
                        </text>
                      </svg>

                      <div className="relative z-10">
                        <div className="mb-2 flex items-center justify-between">
                          <span
                            style={{ color: st.accent }}
                            className="inline-flex items-center gap-1.5 text-[11px] font-bold"
                          >
                            <Pin className="h-3 w-3" />
                            <span>{note.author}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteNote(note.id)}
                            aria-label={`Delete note from ${note.author}`}
                            className="cursor-pointer rounded-full p-1 text-[#5F6368] opacity-60 transition hover:bg-black/10 hover:opacity-100"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                        <p className="font-handwritten text-xl leading-snug font-bold text-[#202124]">
                          {note.message}
                        </p>
                      </div>
                      <div className="relative z-10 mt-3 flex items-center justify-between">
                        <p className="font-mono-stamp text-[10px] font-semibold text-[#5F6368]">
                          {dateLabel} · DEVFEST &apos;27
                        </p>
                        <span className="flex items-center gap-0.5" aria-hidden="true">
                          <span className="h-1.5 w-1.5 rounded-full bg-[#4285F4]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-[#EA4335]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-[#FBBC04]" />
                          <span className="h-1.5 w-1.5 rounded-full bg-[#34A853]" />
                        </span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
