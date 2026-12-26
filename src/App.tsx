import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { MusicControl } from './components/MusicControl';
import { SceneTransition } from './components/SceneTransition';
import { people } from './config/story';
import type { MusicCueName } from './config/music';
import { useAudio } from './hooks/useAudio';
import { prefetchDetector, warmDetector } from './hooks/useSmileCamera';
import { WelcomeScene } from './scenes/WelcomeScene';
import { LetterScene } from './scenes/LetterScene';
import { MissionScene } from './scenes/MissionScene';
import { HandHoldingScene } from './scenes/HandHoldingScene';
import { MemoryScene } from './scenes/MemoryScene';
import { PortraitScene } from './scenes/PortraitScene';
import { GiftScene } from './scenes/GiftScene';
import { FinalScene } from './scenes/FinalScene';
import { loadMosaicModel, prefetchMosaic } from './utils/mosaic';
import { asset } from './utils/assets';

const sceneCues: MusicCueName[] = [
  'welcome',
  'letter',
  'missions',
  'handHolding',
  'memory',
  'portrait',
  'gift',
  'final',
];

const TOTAL_SCENES = sceneCues.length;

export default function App() {
  const [sceneIndex, setSceneIndex] = useState(0);
  const [sketch, setSketch] = useState(false);
  const [replayKey, setReplayKey] = useState(0);

  const {
    musicOn,
    muted,
    toggleMusic,
    startOnOpen,
    toggleMute,
    playSfx,
    fadeOutMusic,
  } = useAudio(sceneIndex === 5 && sketch ? 'sketch' : sceneCues[sceneIndex] ?? 'welcome');

  const goTo = useCallback((index: number) => {
    setSceneIndex(Math.max(0, Math.min(TOTAL_SCENES - 1, index)));
  }, []);

  const handleReplay = useCallback(() => {
    setSceneIndex(0);
    setSketch(false);
    setReplayKey((value) => value + 1);
  }, []);

  const handleEnterFinale = useCallback(() => {
    fadeOutMusic();
  }, [fadeOutMusic]);

  useEffect(() => {
    if (sceneIndex === 0) prefetchDetector();
    if (sceneIndex === 1) warmDetector();
  }, [sceneIndex]);

  // Warm up the heavier portrait assets while she reads earlier scenes.
  useEffect(() => {
    const imageTimer = window.setTimeout(() => {
      prefetchMosaic();
      const sketch = new Image();
      sketch.decoding = 'async';
      sketch.src = asset('assets/images/eye-sketch.webp');
    }, 1600);
    const modelTimer = window.setTimeout(() => {
      void loadMosaicModel().catch(() => {
        /* The portrait scene shows a retry message if this fails. */
      });
    }, 3200);
    return () => {
      window.clearTimeout(imageTimer);
      window.clearTimeout(modelTimer);
    };
  }, []);

  const renderScene = () => {
    switch (sceneIndex) {
      case 0:
        return <WelcomeScene onOpen={startOnOpen} onNext={() => goTo(1)} playSfx={playSfx} />;
      case 1:
        return <LetterScene onNext={() => goTo(2)} playSfx={playSfx} />;
      case 2:
        return <MissionScene onNext={() => goTo(3)} playSfx={playSfx} />;
      case 3:
        return <HandHoldingScene onNext={() => goTo(4)} playSfx={playSfx} />;
      case 4:
        return <MemoryScene onNext={() => goTo(5)} playSfx={playSfx} />;
      case 5:
        return <PortraitScene onSketch={setSketch} onNext={() => goTo(6)} playSfx={playSfx} />;
      case 6:
        return <GiftScene onNext={() => goTo(7)} playSfx={playSfx} />;
      case 7:
        return (
          <FinalScene
            onReplay={handleReplay}
            onEnterFinale={handleEnterFinale}
            onToggleMusic={toggleMusic}
            playSfx={playSfx}
            musicOn={musicOn}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className={`app scene-theme-${sceneIndex}`} data-scene={sceneIndex}>
      <header className="app-header">
        <div className="app-brand" aria-label={`Chapter ${sceneIndex + 1} of ${TOTAL_SCENES}`}>
          <span className="app-brand-heart" aria-hidden="true">
            💗
          </span>
          <span className="app-brand-text">for {people.her}</span>
          <span className="app-progress" aria-hidden="true">
            {String(sceneIndex + 1).padStart(2, '0')}/{String(TOTAL_SCENES).padStart(2, '0')}
          </span>
        </div>
        <MusicControl
          musicOn={musicOn}
          muted={muted}
          onToggleMusic={toggleMusic}
          onToggleMute={toggleMute}
        />
      </header>

      <main className="app-main">
        <AnimatePresence mode="wait" initial={false}>
          <SceneTransition key={`${sceneIndex}-${replayKey}`}>{renderScene()}</SceneTransition>
        </AnimatePresence>
      </main>
    </div>
  );
}
