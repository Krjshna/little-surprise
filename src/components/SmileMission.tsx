import { useEffect, useState } from 'react';
import { ScanFace } from 'lucide-react';
import { useSmileCamera } from '../hooks/useSmileCamera';
import { approve, decline, sharingEnabled, useDelivery } from '../utils/delivery';
import { TeddyBear } from './TeddyBear';
import { story } from '../config/story';

export function SmileMission({ onStart, onCapture, next }: {
  onStart: () => void;
  onCapture: () => void;
  next: () => void;
}) {
  const camera = useSmileCamera(onCapture);
  const { phase, photo, progress, face, score } = camera;
  const state = useDelivery();
  const offer = sharingEnabled && state === 'not-requested';
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!photo) return;
    const src = URL.createObjectURL(photo);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [photo]);

  function open() {
    onStart();
    void camera.start();
  }
  const active = phase === 'opening' || phase === 'loading' || phase === 'live' || phase === 'manual';
  const scoreLabel = score && `${score.kind === 'smile' ? 'Smile score' : 'Steady shot'} · ${score.points}/10 💗`;
  const hints = {
    opening: 'Allow camera access when you’re ready.',
    loading: 'Waking up the smile machine… The first visit can take a little longer.',
    live: !face ? 'Look straight at the camera 😊' : progress ? 'Hold that smile…' : 'Show me that smile! 🥹',
    manual: 'Smile scanner unavailable. Hold still for a steady shot! 📸',
    preparing: 'Getting your photo ready… 💗',
    error: camera.error,
    idle: 'Agent Shanika, we need proof of that beautiful smile! 📸',
    done: '',
  };

  return (
    <div className="smile-panel">
      <h2 className="mission-step-title">
        <ScanFace size={23} aria-hidden /> {photo ? (score?.kind === 'smile' ? 'Smile detected! 💗' : 'Photo ready! 💗') : story.mission.smile.title}
      </h2>
      <div className="photo-frame" hidden={!active && !photo}>
        <video ref={camera.videoRef} muted playsInline autoPlay hidden={!active} aria-label="Mirrored camera preview" />
        {photo && url && <img src={url} className="snapshot" alt="Your captured smile" />}
        <span aria-hidden="true"><TeddyBear variant="cream" pose="celebrate" expression="joy" /></span>
        <span aria-hidden="true"><TeddyBear variant="pink" pose="cheer" expression="joy" flip /></span>
        <i aria-hidden="true">✨ 💗</i>
      </div>
      {photo ? (
        <>
          <p role="status"><strong>{scoreLabel}</strong></p>
          <strong>Warning! This smile is dangerously cute 😂</strong>
          {offer ? (
            <>
              <p>Would you like to share this smile with Krishna? 💌</p>
              <small>Only if you say yes, it’ll be saved privately in Krishna’s Google Drive for him to view.</small>
              <button className="btn-primary btn-wide" onClick={() => { approve(photo); next(); }}>Yes, send my smile 💗</button>
              <button className="btn-secondary btn-wide" onClick={() => { decline(); next(); }}>No, keep it mine 😜</button>
            </>
          ) : (
            <>
              <p>This photo stays on your device.</p>
              <button className="btn-primary" onClick={next}>Next Mission →</button>
            </>
          )}
          <button className="btn-text" onClick={open}>Retake photo 📸</button>
        </>
      ) : (
        <>
          {phase === 'idle' && (
            <div className="scanner-orb scanner-idle">
              <span className="scanner-ring" aria-hidden />
              <span className="scanner-bear" aria-hidden><TeddyBear variant="pink" pose="heart" /></span>
              <span className="scanner-badge" aria-hidden>😊</span>
            </div>
          )}
          <p role="status">{hints[phase]}</p>
          {score && (phase === 'manual' || (phase === 'loading' && camera.slow)) && (
            <>
              <strong>{scoreLabel}</strong>
              <button type="button" className="btn-primary" onClick={camera.takePhoto}>Take my photo 📸</button>
            </>
          )}
          {phase === 'live' && <progress value={progress} max="1" aria-label="Time holding a smile" />}
          {(phase === 'idle' || phase === 'error') && (
            <>
              <small>Hold a smile briefly to take one photo on this device. {offer ? 'You choose whether to share it.' : 'It stays here.'}</small>
              <button className="btn-primary btn-wide" onClick={open}>
                {phase === 'idle' ? story.mission.smile.cta : 'Try camera again'}
              </button>
            </>
          )}
          <button className="btn-text" onClick={() => { camera.stop(); next(); }}>Continue without the camera</button>
        </>
      )}
    </div>
  );
}
