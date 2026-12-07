import type { FilterId } from '../types/photobooth';

export interface FilterDefinition {
  id: FilterId;
  name: string;
  tagline: string;
  /** CSS filter string used for zero-latency 60fps live camera preview */
  cssPreview: string;
  /** Swatch gradient for UI filter chips */
  swatch: string;
  hasGrainOverlay?: boolean;
  hasGlowOverlay?: boolean;
}

export const FILTERS: FilterDefinition[] = [
  {
    id: 'natural',
    name: 'Natural',
    tagline: 'True & balanced',
    cssPreview: 'contrast(1.02) saturate(1.03)',
    swatch: 'linear-gradient(135deg, #F7EFEA 0%, #E7D8CE 100%)',
  },
  {
    id: 'vintage',
    name: 'Vintage',
    tagline: 'Faded warm film',
    cssPreview: 'sepia(0.36) contrast(0.92) brightness(1.03) saturate(0.86)',
    swatch: 'linear-gradient(135deg, #EAD5BC 0%, #C69E7B 100%)',
  },
  {
    id: 'bw',
    name: 'Black and White',
    tagline: 'Classic monochrome',
    cssPreview: 'grayscale(1) contrast(1.16) brightness(1.02)',
    swatch: 'linear-gradient(135deg, #EAEAEA 0%, #2C2A29 100%)',
  },
  {
    id: 'warm',
    name: 'Warm',
    tagline: 'Golden hour glow',
    cssPreview: 'sepia(0.18) saturate(1.22) brightness(1.04) contrast(1.03)',
    swatch: 'linear-gradient(135deg, #FFE0B5 0%, #F39C6B 100%)',
  },
  {
    id: 'cool',
    name: 'Cool',
    tagline: 'Crisp pastel air',
    cssPreview: 'saturate(0.95) brightness(1.04) hue-rotate(8deg) contrast(1.02)',
    swatch: 'linear-gradient(135deg, #DCEEFB 0%, #9EC5E8 100%)',
  },
  {
    id: 'filmGrain',
    name: 'Film Grain',
    tagline: '35mm texture',
    cssPreview: 'contrast(1.08) saturate(0.92) brightness(0.99)',
    swatch: 'linear-gradient(135deg, #D9D2C9 0%, #8C8277 100%)',
    hasGrainOverlay: true,
  },
  {
    id: 'retro',
    name: 'Retro',
    tagline: '70s instant print',
    cssPreview: 'sepia(0.24) contrast(1.08) saturate(1.18) hue-rotate(-6deg)',
    swatch: 'linear-gradient(135deg, #F5DFAC 0%, #8CA89A 100%)',
  },
  {
    id: 'softGlow',
    name: 'Soft Glow',
    tagline: 'Dreamy pastel bloom',
    cssPreview: 'brightness(1.08) contrast(0.93) saturate(1.08)',
    swatch: 'linear-gradient(135deg, #FDE8EC 0%, #F2D7EE 100%)',
    hasGlowOverlay: true,
  },
];

export function getFilterById(id: FilterId): FilterDefinition {
  return FILTERS.find((f) => f.id === id) ?? FILTERS[0];
}
