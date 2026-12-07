export type AppStage = 'landing' | 'camera' | 'editor';

export type FilterId =
  | 'natural'
  | 'vintage'
  | 'bw'
  | 'warm'
  | 'cool'
  | 'filmGrain'
  | 'retro'
  | 'softGlow';

export type LayoutOrientation = 'vertical' | 'square';
export type PhotoCount = 1 | 2 | 3 | 4;
export type FrameCornerStyle = 'rounded' | 'sharp';
export type StripPattern =
  | 'solid'
  | 'dots'
  | 'checker'
  | 'film'
  | 'stripes'
  | 'grid'
  | 'confetti'
  | 'waves';
export type StripAnimation = 'none' | 'aurora' | 'shimmer' | 'pulse';
export type CaptionFont = 'serif' | 'sans' | 'mono' | 'hand';

export type StickerId =
  | 'devfest'
  | 'code'
  | 'heart'
  | 'sparkle'
  | 'star'
  | 'bow'
  | 'cherry'
  | 'daisy'
  | 'butterfly'
  | 'smile'
  | 'stamp';

export interface PlacedSticker {
  id: string;
  stickerId: StickerId;
  /** Normalized horizontal center position (0..1) relative to strip canvas */
  x: number;
  /** Normalized vertical center position (0..1) relative to strip canvas */
  y: number;
  scale: number;
  rotation: number;
}

export interface CustomTextOverlay {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  font: CaptionFont;
  size: number;
  rotation: number;
}

export interface CapturedPhoto {
  id: string;
  /** Raw un-filtered canvas data URL captured from the webcam */
  dataUrl: string;
  width: number;
  height: number;
  capturedAt: number;
}

export interface StripConfig {
  guestName: string;
  photoCount: PhotoCount;
  orientation: LayoutOrientation;
  /** Indices into the 4 captured photos array */
  selectedIndices: number[];
  filter: FilterId;
  /** -50 to +50 */
  brightness: number;
  /** -50 to +50 */
  contrast: number;
  backgroundColor: string;
  borderColor: string;
  textColor: string;
  pattern: StripPattern;
  animation: StripAnimation;
  cornerStyle: FrameCornerStyle;
  borderWidth: number;
  showFrameBorders: boolean;
  showDate: boolean;
  dateText: string;
  caption: string;
  captionFont: CaptionFont;
  stickers: PlacedSticker[];
  textOverlays: CustomTextOverlay[];
}

export type WallNoteColor = 'blue' | 'coral' | 'gold' | 'mint' | 'lavender';

export interface MemoryWallNote {
  id: string;
  author: string;
  message: string;
  color: WallNoteColor;
  createdAt: number;
}

export interface CameraDeviceInfo {
  deviceId: string;
  label: string;
}

export type CameraErrorType =
  | 'permission-denied'
  | 'not-found'
  | 'in-use'
  | 'unsupported'
  | 'overconstrained'
  | 'unknown';

export interface CameraErrorState {
  type: CameraErrorType;
  title: string;
  message: string;
  suggestion: string;
}
