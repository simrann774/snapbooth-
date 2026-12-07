import type { StripAnimation, StripPattern } from '../types/photobooth';

export interface StudioTheme {
  id: string;
  name: string;
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  pattern: StripPattern;
  animation: StripAnimation;
  badge?: string;
}

export const STUDIO_THEMES: StudioTheme[] = [
  {
    id: 'devfest-prism',
    name: 'DevFest Prism',
    backgroundColor: '#EAF2FF',
    borderColor: '#4285F4',
    textColor: '#174EA6',
    pattern: 'confetti',
    animation: 'aurora',
    badge: 'Animated',
  },
  {
    id: 'bubblegum-pop',
    name: 'Bubblegum Pop',
    backgroundColor: '#FFDDF0',
    borderColor: '#FF70B8',
    textColor: '#8B1454',
    pattern: 'stripes',
    animation: 'shimmer',
    badge: 'Animated',
  },
  {
    id: 'cyber-lilac',
    name: 'Cyber Lilac',
    backgroundColor: '#ECE2FF',
    borderColor: '#8E62FF',
    textColor: '#3E1D88',
    pattern: 'grid',
    animation: 'pulse',
    badge: 'Animated',
  },
  {
    id: 'mango-sunset',
    name: 'Mango Sunset',
    backgroundColor: '#FFE8CC',
    borderColor: '#FF8A3D',
    textColor: '#7C2D00',
    pattern: 'waves',
    animation: 'aurora',
    badge: 'Animated',
  },
  {
    id: 'mint-fizz',
    name: 'Mint Fizz',
    backgroundColor: '#D6F7E5',
    borderColor: '#22C55E',
    textColor: '#115E32',
    pattern: 'dots',
    animation: 'none',
  },
  {
    id: 'electric-sky',
    name: 'Electric Sky',
    backgroundColor: '#D9EBFF',
    borderColor: '#2563EB',
    textColor: '#10357A',
    pattern: 'waves',
    animation: 'none',
  },
  {
    id: 'coral-crush',
    name: 'Coral Crush',
    backgroundColor: '#FFDAD6',
    borderColor: '#EA4335',
    textColor: '#8A1C14',
    pattern: 'checker',
    animation: 'none',
  },
  {
    id: 'devfest-gold',
    name: 'Sunny Gold',
    backgroundColor: '#FFF0B8',
    borderColor: '#F59E0B',
    textColor: '#6D3F00',
    pattern: 'confetti',
    animation: 'none',
  },
  {
    id: 'devfest-noir',
    name: 'Noir Tech',
    backgroundColor: '#181A1F',
    borderColor: '#4285F4',
    textColor: '#F8FAFC',
    pattern: 'film',
    animation: 'shimmer',
    badge: 'Animated',
  },
  {
    id: 'cream-classic',
    name: 'Cream Paper',
    backgroundColor: '#FFFDF9',
    borderColor: '#D6E4FA',
    textColor: '#202124',
    pattern: 'solid',
    animation: 'none',
  },
];
