import type { MemoryWallNote, WallNoteColor } from '../types/photobooth';

const STORAGE_KEY = 'snapbooth_devfest_2027_wall_v1';

export const WALL_NOTE_STYLES: Record<
  WallNoteColor,
  { label: string; bg: string; border: string; accent: string }
> = {
  blue: {
    label: 'DevFest Sky',
    bg: '#E8F0FE',
    border: '#B8D0FA',
    accent: '#1A73E8',
  },
  coral: {
    label: 'Coral',
    bg: '#FCE8E6',
    border: '#F4C2BD',
    accent: '#D93025',
  },
  gold: {
    label: 'Sunshine',
    bg: '#FEF5D6',
    border: '#F5DC89',
    accent: '#B06000',
  },
  mint: {
    label: 'Mint',
    bg: '#E4F3EA',
    border: '#B2DEC2',
    accent: '#188038',
  },
  lavender: {
    label: 'Lavender',
    bg: '#EFEAF8',
    border: '#CEC0EB',
    accent: '#6842B8',
  },
};

export function loadMemoryWallNotes(): MemoryWallNote[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (n): n is MemoryWallNote =>
        Boolean(n) &&
        typeof n.id === 'string' &&
        typeof n.author === 'string' &&
        typeof n.message === 'string' &&
        typeof n.createdAt === 'number'
    );
  } catch {
    return [];
  }
}

export function saveMemoryWallNotes(notes: MemoryWallNote[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export function addMemoryWallNote(
  author: string,
  message: string,
  color: WallNoteColor
): MemoryWallNote[] {
  const existing = loadMemoryWallNotes();
  const nextNote: MemoryWallNote = {
    id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    author: author.trim() || 'DevFest Guest',
    message: message.trim(),
    color,
    createdAt: Date.now(),
  };
  const updated = [nextNote, ...existing];
  saveMemoryWallNotes(updated);
  return updated;
}

export function deleteMemoryWallNote(id: string): MemoryWallNote[] {
  const existing = loadMemoryWallNotes();
  const updated = existing.filter((n) => n.id !== id);
  saveMemoryWallNotes(updated);
  return updated;
}
