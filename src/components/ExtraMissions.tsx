import { useEffect, useState } from 'react';
import { TeddyBear } from './TeddyBear';
import { useReducedMotion } from '../hooks/useReducedMotion';

export function Progress({ index }: { index: number }) {
  return (
    <div className="mission-progress">
      <span className="mission-progress-label">{index === 5 ? 'Mission report' : `Mini-mission ${index} of 4`}</span>
      <span className="mission-dots" aria-hidden>
        {[1, 2, 3, 4].map(n => <i key={n} className={n < index ? 'is-done' : n === index ? 'is-active' : ''} />)}
      </span>
    </div>
  );
}

type Props = { next: () => void; celebrate: () => void };

export function CatchTeddy({ next, celebrate }: Props) {
  const reduced = useReducedMotion();
  const [hits, setHits] = useState(0);
  const [spot, setSpot] = useState(0);
  const caught = hits === 3;
  useEffect(() => {
    if (reduced || caught) return;
    const timer = window.setInterval(() => setSpot(value => (value + 1) % 4), 2400 + hits * 650);
    return () => clearInterval(timer);
  }, [hits, reduced, caught]);
  function catchBear() {
    if (caught) return;
    setHits(hits + 1);
    setSpot((spot + 1) % 4);
    if (hits === 2) celebrate();
  }
  return (
    <>
      <Progress index={3} />
      <h2 className="mission-step-title">Catch the Naughty Teddy</h2>
      <p className="mission-prompt" aria-live="polite">
        {['Agent Shanika, a teddy has escaped! Tap him three times before he causes more trouble. 😂',
          'Almost got me! 😜', 'Okay, okay, I’m slowing down!', 'Caught! Agent Shanika wins! 🏆'][hits]}
      </p>
      <div className="teddy-field">
        <span aria-hidden>☁️　 ✨　　 ☁️</span>
        <button aria-label="Catch teddy" className={'runner spot-' + (caught ? 'caught' : spot)}
          disabled={caught} onClick={catchBear}>
          <TeddyBear variant="cream" pose={caught ? 'celebrate' : 'wave'} expression="joy" />
        </button>
      </div>
      <p className="teddy-tally" aria-live="polite">{hits} / 3　{'💗'.repeat(hits)}{'♡'.repeat(3 - hits)}</p>
      <button className={caught ? 'btn-primary' : 'btn-text'} onClick={next}>{caught ? 'Next Mission →' : 'Skip this game'}</button>
    </>
  );
}

const treats = ['Unlimited naps without guilt 😴', 'A daily dose of favourite snacks 🍫',
  'One mandatory funny video 😂', 'At least three smiles 😊', 'Strictly no unnecessary stress 🌷',
  'Permission to be a little dramatic 🎭'];

export function TeddyClinic({ next, celebrate }: Props) {
  const [items, setItems] = useState<string[]>([]);
  function prescribe() {
    const pool = [...treats];
    const pick = () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    setItems([pick(), pick(), pick()]);
    celebrate();
  }
  return (
    <>
      <Progress index={4} />
      <h2 className="mission-step-title">Dr. Teddy’s Emergency Happiness Clinic</h2>
      <div className="doctor" aria-hidden>
        <TeddyBear variant="cream" pose={items.length ? 'celebrate' : 'sit'} expression="happy" />
        <b>✚</b><span>🩺</span>
      </div>
      <div className="prescription" aria-live="polite">
        <strong>Patient · Agent Shanika</strong>
        <p>Diagnosis · Severe boredom and insufficient fun.</p>
        {items.length > 0 && <>
          <ul>{items.map(line => <li key={line}>{line}</li>)}</ul>
          <span className="rx-stamp">BEAR APPROVED</span>
        </>}
      </div>
      <p className="mission-disclaimer">Dr. Teddy is not a real doctor. Please listen to your actual doctors. 😂</p>
      {items.length ? <button className="btn-primary" onClick={next}>See My Award 🏆</button>
        : <button className="btn-primary" onClick={prescribe}>Get My Prescription 💌</button>}
    </>
  );
}
