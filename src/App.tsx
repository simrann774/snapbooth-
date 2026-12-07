import { useCallback, useState } from 'react';
import { CameraBooth } from './components/CameraBooth';
import { LandingScreen } from './components/LandingScreen';
import { ReceivePhotoScreen } from './components/ReceivePhotoScreen';
import { StripEditor } from './components/StripEditor';
import type { AppStage, CapturedPhoto, FilterId, StripConfig } from './types/photobooth';

function formatTodayStamp(): string {
  return new Date()
    .toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    })
    .toUpperCase();
}

function createInitialConfig(): StripConfig {
  return {
    guestName: '',
    photoCount: 4,
    orientation: 'vertical',
    selectedIndices: [0, 1, 2, 3],
    filter: 'natural',
    brightness: 0,
    contrast: 0,
    backgroundColor: '#EAF2FF',
    borderColor: '#4285F4',
    textColor: '#174EA6',
    pattern: 'confetti',
    animation: 'aurora',
    cornerStyle: 'rounded',
    borderWidth: 0,
    showFrameBorders: false,
    showDate: true,
    dateText: formatTodayStamp(),
    caption: 'Google DevFest 2026',
    captionFont: 'serif',
    stickers: [],
    textOverlays: [],
  };
}

export function App() {
  const [receiveId, setReceiveId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return new URLSearchParams(window.location.search).get('receive');
  });
  const [stage, setStage] = useState<AppStage>('landing');
  const [photos, setPhotos] = useState<CapturedPhoto[]>([]);
  const [retakeSlotIndex, setRetakeSlotIndex] = useState<number | null>(null);
  const [config, setConfig] = useState<StripConfig>(() => createInitialConfig());

  if (receiveId) {
    return (
      <ReceivePhotoScreen
        receiveId={receiveId}
        onOpenBooth={() => {
          window.history.replaceState({}, '', window.location.pathname);
          setReceiveId(null);
          setStage('landing');
        }}
      />
    );
  }

  const handleGuestNameChange = useCallback((guestName: string) => {
    setConfig((prev) => ({ ...prev, guestName }));
  }, []);

  const handleFilterChange = useCallback((filter: FilterId) => {
    setConfig((prev) => ({ ...prev, filter }));
  }, []);

  const handleRetakeSingleFromEditor = useCallback((slotIndex: number) => {
    setRetakeSlotIndex(slotIndex);
    setStage('camera');
  }, []);

  const handleRetakeAllFromEditor = useCallback(() => {
    setRetakeSlotIndex(null);
    setPhotos([]);
    setStage('camera');
  }, []);

  if (stage === 'landing') {
    return (
      <LandingScreen
        guestName={config.guestName}
        onGuestNameChange={handleGuestNameChange}
        onStart={() => setStage('camera')}
      />
    );
  }

  if (stage === 'camera') {
    return (
      <CameraBooth
        guestName={config.guestName}
        photos={photos}
        activeFilter={config.filter}
        retakeSlotIndex={retakeSlotIndex}
        onGuestNameChange={handleGuestNameChange}
        onFilterChange={handleFilterChange}
        onPhotosChange={setPhotos}
        onClearRetakeSlot={() => setRetakeSlotIndex(null)}
        onProceedToEditor={() => setStage('editor')}
        onBackHome={() => setStage('landing')}
      />
    );
  }

  return (
    <StripEditor
      photos={photos}
      config={config}
      onConfigChange={setConfig}
      onRetakeSingle={handleRetakeSingleFromEditor}
      onRetakeAll={handleRetakeAllFromEditor}
    />
  );
}

export default App;
