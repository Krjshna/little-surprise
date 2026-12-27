import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ScanFace } from 'lucide-react';
import { useSmileCamera } from '../hooks/useSmileCamera';
import { approve, decline, sharingEnabled, useDelivery } from '../utils/delivery';
import { TeddyBear } from './TeddyBear';
import { story } from '../config/story';

const localGame = import.meta.env.PROD || (import.meta.env.MODE === 'private'
  && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname));

function LocalSmileChoice({ keep, share }: { keep: () => void; share: () => void }) {
  const [step, setStep] = useState(0);
  const moving = useRef<HTMLButtonElement>(null);
  const exit = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const previous = useRef<DOMRect | null>(null);
  const finished = useRef(false);

  function finish(send: boolean) {
    if (finished.current) return;
    finished.current = true;
    dialog.current?.close();
    if (send) share();
    else keep();
  }

  useLayoutEffect(() => {
    if (step === 3) {
      dialog.current?.showModal();
      return;
    }
    const button = moving.current;
    if (!button) return;
    function place(target: HTMLButtonElement) {
      const margin = 12;
      const width = target.offsetWidth, height = target.offsetHeight;
      const maxX = Math.max(0, window.innerWidth - width - 2 * margin);
      const maxY = Math.max(0, window.innerHeight - height - 2 * margin);
      const old = previous.current;
      const fixed = exit.current?.getBoundingClientRect();
      // Keep an immediate exit available and avoid the previous tap location.
      let best = { x: margin, y: margin, distance: -Infinity };
      for (let i = 0; i < 32; i++) {
        const x = margin + Math.random() * maxX;
        const y = margin + Math.random() * maxY;
        if (fixed && y < fixed.bottom + 8 && y + height > fixed.top - 8) continue;
        const distance = old ? Math.hypot(x - old.left, y - old.top) : Infinity;
        if (distance > best.distance) best = { x, y, distance };
        if (distance > 100 && (!old || y + height < old.top || y > old.bottom)) break;
      }
      target.style.left = best.x + 'px';
      target.style.top = best.y + 'px';
    }
    const reposition = () => place(button);
    reposition();
    button.focus({ preventScroll: true });
    window.addEventListener('resize', reposition);
    return () => window.removeEventListener('resize', reposition);
  }, [step]);

  function jump(event: React.MouseEvent<HTMLButtonElement>) {
    previous.current = event.currentTarget.getBoundingClientRect();
    setStep(step + 1);
  }

  if (step === 0) return (
    <>
      <button className="btn-primary btn-wide" onClick={() => finish(true)}>Yes, send my smile 💗</button>
      <button className="btn-secondary btn-wide" onClick={jump}>No, keep it mine 😜</button>
    </>
  );
  return (
    <>
      <small>Still private 💗 Catch the runaway button or finish here.</small>
      <button ref={exit} className="btn-secondary btn-wide" onClick={() => finish(false)}>No, keep it private</button>
      {step < 3 && createPortal(
        <button type="button" className="btn-secondary" ref={moving} onClick={jump}
          style={{ position: 'fixed', zIndex: 1000, maxWidth: 'calc(100vw - 24px)', background: '#fff9fb' }}>
          No, keep it mine 😜
        </button>, document.body)}
      {step === 3 && (
        <dialog ref={dialog} aria-labelledby="smile-choice-title" aria-describedby="smile-choice-detail"
          onCancel={() => finish(false)} onClick={event => { if (event.target === event.currentTarget) finish(false); }}
          style={{ margin: 'auto', padding: 0, width: 'min(360px, 90vw)', borderRadius: 24, border: '3px solid white', background: '#fff5f8' }}>
          <div className="smile-panel" style={{ padding: 22, textAlign: 'center' }}>
            <strong id="smile-choice-title">You caught it! 🧸💗</strong>
            <p id="smile-choice-detail">Krishna might be a little sad to miss that smile… for about two seconds! 😜 Your photo is still private, and it’s fine to keep it that way.</p>
            <small>Only “Yes, share” saves this photo in Krishna’s private Google Drive.</small>
            <button type="button" className="btn-secondary btn-wide" onClick={() => finish(false)}>No, keep it private</button>
            <button type="button" className="btn-primary btn-wide" onClick={() => finish(true)}>Yes, share</button>
          </div>
        </dialog>
      )}
    </>
  );
}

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
              {localGame ? (
                <LocalSmileChoice keep={() => { decline(); next(); }} share={() => { approve(photo); next(); }} />
              ) : (
                <>
                  <button className="btn-primary btn-wide" onClick={() => { approve(photo); next(); }}>Yes, send my smile 💗</button>
                  <button className="btn-secondary btn-wide" onClick={() => { decline(); next(); }}>No, keep it mine 😜</button>
                </>
              )}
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
