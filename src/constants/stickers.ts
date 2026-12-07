import type { StickerId } from '../types/photobooth';

export interface StickerDefinition {
  id: StickerId;
  label: string;
  primaryColor: string;
  accentColor: string;
}

export const STICKERS: StickerDefinition[] = [
  { id: 'devfest', label: "DevFest '26", primaryColor: '#4285F4', accentColor: '#FFFDF9' },
  { id: 'code', label: 'Code </>', primaryColor: '#34A853', accentColor: '#E4F3EA' },
  { id: 'heart', label: 'Heart', primaryColor: '#EA4335', accentColor: '#FAD1D8' },
  { id: 'sparkle', label: 'Sparkles', primaryColor: '#FBBC04', accentColor: '#FFF3C4' },
  { id: 'star', label: 'Star', primaryColor: '#F0B64D', accentColor: '#FFE8A3' },
  { id: 'bow', label: 'Ribbon Bow', primaryColor: '#EC8BA3', accentColor: '#FADAE2' },
  { id: 'cherry', label: 'Cherries', primaryColor: '#D94B64', accentColor: '#6E9F67' },
  { id: 'daisy', label: 'Daisy', primaryColor: '#FFFFFF', accentColor: '#F2BE4C' },
  { id: 'butterfly', label: 'Butterfly', primaryColor: '#9B82D8', accentColor: '#D7C9F7' },
  { id: 'smile', label: 'Smiley', primaryColor: '#F6C85F', accentColor: '#332B27' },
  { id: 'stamp', label: 'SNAP! Stamp', primaryColor: '#4285F4', accentColor: '#FDF8F5' },
];
