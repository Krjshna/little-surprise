import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { BadgeCheck, Check, Heart, RotateCcw, ScanFace, Sparkles, Trophy } from 'lucide-react';
import { BackgroundMagic } from '../components/BackgroundMagic';
import { Confetti } from '../components/Confetti';
import { TeddyBear } from '../components/TeddyBear';
import { story } from '../config/story';
import type { SfxName } from '../config/music';
import { useSmileCamera, SMILE_TARGET } from '../hooks/useSmileCamera';
import { useReducedMotion } from '../hooks/useReducedMotion';

type MissionStep = 'intro' | 'smile' | 'question' | 'award';
type SmileStage = 'idle' | 'scanning' | 'done';
type BurstConfig = {
  trigger: number;
  count: number;
  originX: number;
  originY: number;
  durationMs: number;
};

const mission = story.mission;
const [missionTitleLead, missionTitleMain] = mission.title.split(': ');

export function MissionScene({
  onNext,
  playSfx,
}: {
  onNext: () => void;
  playSfx: (name: SfxName) => void;
}) {
  const reduced = useReducedMotion();
  const [step, setStep] = useState<MissionStep>('intro');
  const [smileStage, setSmileStage] = useState<SmileStage>('idle');
  const [finalSmileScore, setFinalSmileScore] = useState(96);
  const [selected, setSelected] = useState<string | null>(null);
  const [toast, setToast] = useState(false);
  const [awardEntered, setAwardEntered] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [burst, setBurst] = useState<BurstConfig | null>(null);
  const timersRef = useRef<number[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const stepRef = useRef(step);
  const onSmileReachRef = useRef<() => void>(() => {});
  const {
    videoRef,
    status: cameraStatus,
    score: cameraScore,
    faceFound,
    progress,
    start,
    stop,
  } = useSmileCamera(() => onSmileReachRef.current());

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
  }, []);

  const later = useCallback((fn: () => void, ms: number) => {
    timersRef.current.push(window.setTimeout(fn, ms));
  }, []);

  const fireBurst = useCallback((count: number, originY = 0.42, durationMs = 2400) => {
    if (reduced) return;
    setBurst((previous) => ({
      trigger: (previous?.trigger ?? 0) + 1,
      count,
      originX: 0.5,
      originY,
      durationMs,
    }));
  }, [reduced]);

  const scrollTop = useCallback(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => clearTimers, [clearTimers]);
  useEffect(() => {
    stepRef.current = step;
  }, [step]);
  useEffect(() => {
    if (step !== 'smile') stop();
  }, [step, stop]);

  const acceptMission = useCallback(() => {
    clearTimers();
    setStep('smile');
    setToast(true);
    playSfx('sparkle');
    fireBurst(56, 0.32, 2200);
    later(() => setToast(false), 2900);
    scrollTop();
  }, [clearTimers, fireBurst, later, playSfx, scrollTop]);

  const handleSmileReach = useCallback(() => {
    setFinalSmileScore(cameraScore || SMILE_TARGET);
    clearTimers();
    setSmileStage('done');
    playSfx('sparkle');
    fireBurst(86, 0.38, 2600);
  }, [cameraScore, clearTimers, fireBurst, playSfx]);

  const startSmileScan = useCallback(() => {
    if (smileStage === 'scanning') return;
    clearTimers();
    setToast(false);
    setSmileStage('scanning');
    setFinalSmileScore(96);
    playSfx('pop');
    window.setTimeout(() => start(), 0);
  }, [clearTimers, playSfx, smileStage, start]);

  const skipCamera = useCallback(() => {
    stop();
    setFinalSmileScore(96);
    clearTimers();
    setSmileStage('done');
    playSfx('sparkle');
    fireBurst(86, 0.38, 2600);
  }, [clearTimers, fireBurst, playSfx, stop]);

  const resetSmileMachine = useCallback(() => {
    clearTimers();
    stop();
    setSmileStage('idle');
    setFinalSmileScore(96);
    playSfx('pop');
  }, [clearTimers, playSfx, stop]);

  onSmileReachRef.current = handleSmileReach;

  const goToQuestion = useCallback(() => {
    clearTimers();
    setStep('question');
    setSelected(null);
    setToast(false);
    playSfx('pop');
    scrollTop();
  }, [clearTimers, playSfx, scrollTop]);

  const chooseOption = useCallback(
    (id: string) => {
      setSelected(id);
      playSfx('pop');
    },
    [playSfx],
  );

  const goToAward = useCallback(() => {
    clearTimers();
    setStep('award');
    setAwardEntered((value) => value + 1);
    playSfx('sparkle');
    fireBurst(100, 0.3, 3000);
    scrollTop();
  }, [clearTimers, fireBurst, playSfx, scrollTop]);

  const claimReward = useCallback(() => {
    if (leaving) return;
    setLeaving(true);
    playSfx('gift');
    fireBurst(72, 0.56, 2400);
    later(onNext, reduced ? 120 : 420);
  }, [fireBurst, later, leaving, onNext, playSfx, reduced]);

  const selectedOption = mission.question.options.find((option) => option.id === selected);

  return (
    <section className="scene scene-mission">
      <BackgroundMagic variant="gift" />

      <div className="confetti-layer" aria-hidden="true">
        {burst && !reduced && (
          <Confetti
            active
            mode="burst"
            count={burst.count}
            originX={burst.originX}
            originY={burst.originY}
            durationMs={burst.durationMs}
            trigger={burst.trigger}
          />
        )}
        {step === 'award' && !reduced && (
          <Confetti active mode="rain" count={78} trigger={awardEntered} durationMs={3400} />
        )}
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            className="mission-toast"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96, transition: { duration: 0.16, ease: 'easeIn' } }}
            transition={{ type: 'spring', stiffness: 280, damping: 20 }}
            role="status"
          >
            <BadgeCheck size={17} aria-hidden="true" />
            {mission.accepted}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="scene-scroll mission-scroll" ref={scrollRef}>
        <AnimatePresence mode="wait" initial={false}>
          {step === 'intro' && (
            <motion.div
              key="intro"
              className="mission-card mission-intro"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.97 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
            >
              <div className="mission-bear mission-bear-detective" aria-hidden="true">
                <TeddyBear variant="cream" pose="detective" expression="happy" />
              </div>

              <motion.div
                className="mission-warning"
                initial={reduced ? false : { scale: 0.5, opacity: 0, rotate: -6 }}
                animate={{ scale: 1, opacity: 1, rotate: -2 }}
                transition={{ type: 'spring', stiffness: 320, damping: 13, delay: 0.12 }}
              >
                {mission.warning}
              </motion.div>
              <p className="mission-alert">{mission.alert}</p>

              <div className="mission-title-wrap">
                <span className="mission-title-ribbon" aria-hidden="true" />
                <h2 className="mission-title">
                  <span>{missionTitleLead}:</span>
                  <strong>{missionTitleMain ?? mission.title}</strong>
                </h2>
              </div>

              <div className="mission-brief">
                {mission.lines.map((line, index) => (
                  <p key={line} className={index === 0 ? 'mission-brief-lead' : ''}>
                    {line}
                  </p>
                ))}
              </div>

              <div className="mission-secret-tag">
                <span>CLASSIFIED</span>
                <i>★</i>
                <span>TOP SECRET</span>
                <i>★</i>
                <span>VERY SERIOUS</span>
              </div>

              <button type="button" className="btn-primary btn-wide" onClick={acceptMission}>
                {mission.cta}
              </button>
            </motion.div>
          )}

          {step === 'smile' && (
            <motion.div
              key="smile"
              className="mission-card mission-step"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.97 }}
              transition={{ duration: 0.32, ease: 'easeOut' }}
            >
              <div className="mission-progress">
                <span className="mission-progress-label">{mission.smile.step}</span>
                <span className="mission-dots" aria-hidden="true">
                  <i className="is-active" />
                  <i />
                  <i />
                </span>
              </div>

              <h2 className="mission-step-title">
                <ScanFace size={23} aria-hidden="true" /> {mission.smile.title}
              </h2>
              <p className="mission-prompt">{mission.smile.prompt}</p>

              <AnimatePresence mode="wait" initial={false}>
                {smileStage === 'idle' && (
                  <motion.div
                    key="idle"
                    className="smile-machine"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12, ease: 'easeIn' } }}
                    transition={{ duration: 0.18 }}
                  >
                    <div className="scanner-orb scanner-idle">
                      <span className="scanner-ring" aria-hidden="true" />
                      <span className="scanner-bear" aria-hidden="true">
                        <TeddyBear variant="pink" pose="heart" />
                      </span>
                      <span className="scanner-badge" aria-hidden="true">😊</span>
                    </div>
                    <button type="button" className="btn-primary btn-wide" onClick={startSmileScan}>
                      {mission.smile.cta}
                    </button>
                  </motion.div>
                )}

                {smileStage === 'scanning' && (
                  <motion.div
                    key="scanning"
                    className="smile-machine smile-camera"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12, ease: 'easeIn' } }}
                    transition={{ duration: 0.18 }}
                    aria-live="polite"
                  >
                    <div className="smile-camera-frame">
                      <video
                        ref={videoRef}
                        className="smile-camera-video"
                        playsInline
                        muted
                        autoPlay
                      />
                      {faceFound && (
                        <span
                          className="smile-hold-ring"
                          style={{ opacity: progress > 0 ? 1 : 0.35, transform: `scale(${1 + progress * 0.12})` }}
                          aria-hidden="true"
                        />
                      )}
                      {!faceFound && cameraStatus === 'live' && (
                        <span className="smile-camera-hint" aria-hidden="true">😊</span>
                      )}
                    </div>

                    <div className="smile-camera-status">
                      <p className="smile-camera-message">
                        {cameraStatus === 'starting'
                          ? mission.smile.starting
                          : faceFound
                            ? mission.smile.holdPrompt
                            : mission.smile.lookPrompt}
                      </p>
                      <div className="smile-rating">
                        <span className="smile-rating-value">{faceFound ? cameraScore : '--'}</span>
                        <small>{mission.smile.ratingLabel}</small>
                      </div>
                      <div className="smile-rating-bar" aria-hidden="true">
                        <i style={{ width: `${faceFound ? cameraScore : 0}%` }} />
                      </div>
                      <p className="smile-rating-note">{mission.smile.targetNote}</p>
                      <p className="smile-privacy-note">{mission.smile.privacy}</p>
                      {cameraStatus === 'error' && (
                        <p className="smile-camera-error">{mission.smile.cameraError}</p>
                      )}
                      <button
                        type="button"
                        className="btn-ghost btn-wide"
                        onClick={skipCamera}
                      >
                        {mission.smile.noCamera}
                      </button>
                    </div>
                  </motion.div>
                )}

                {smileStage === 'done' && (
                  <motion.div
                    key="done"
                    className="smile-result"
                    initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.82, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.12, ease: 'easeIn' } }}
                    transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                  >
                    <div className="smile-result-top">
                      <div className="smile-score">
                        <span>{finalSmileScore}%</span>
                        <small>{mission.smile.ratingLabel}</small>
                      </div>
                      <div className="smile-result-bear" aria-hidden="true">
                        <TeddyBear variant="pink" pose="celebrate" expression="joy" />
                      </div>
                    </div>
                    <h3 className="smile-result-title">
                      <Sparkles size={20} aria-hidden="true" /> {mission.smile.resultTitle}
                    </h3>
                    <p className="smile-result-sub">{mission.smile.resultSub}</p>
                    <div className="smile-emoji-row" aria-hidden="true">
                      <span>😂</span>
                      <span>💗</span>
                      <span>🥳</span>
                      <span>✨</span>
                      <span>😁</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {smileStage === 'done' && (
                <motion.div
                  className="mission-actions"
                  initial={reduced ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.3 }}
                >
                  <p className="mission-note">{mission.smile.retry}</p>
                  <div className="mission-actions-row">
                    <button type="button" className="btn-ghost" onClick={resetSmileMachine}>
                      <RotateCcw size={15} aria-hidden="true" /> {mission.smile.tryAgain}
                    </button>
                    <button type="button" className="btn-primary" onClick={goToQuestion}>
                      {mission.smile.next}
                    </button>
                  </div>
                </motion.div>
              )}

              <p className="mission-disclaimer">{mission.smile.disclaimer}</p>
            </motion.div>
          )}

          {step === 'question' && (
            <motion.div
              key="question"
              className="mission-card mission-step"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.97 }}
              transition={{ duration: 0.32, ease: 'easeOut' }}
            >
              <div className="mission-progress">
                <span className="mission-progress-label">{mission.question.step}</span>
                <span className="mission-dots" aria-hidden="true">
                  <i className="is-done" />
                  <i className="is-active" />
                  <i />
                </span>
              </div>

              <h2 className="mission-step-title">
                <Trophy size={22} aria-hidden="true" /> {mission.question.title}
              </h2>
              <p className="mission-prompt">{mission.question.prompt}</p>
              <h3 className="question-text">{mission.question.question}</h3>

              <div className="question-options" role="group" aria-label={mission.question.question}>
                {mission.question.options.map((option, index) => {
                  const isSelected = selected === option.id;
                  return (
                    <motion.button
                      key={option.id}
                      type="button"
                      className={`answer-option ${isSelected ? 'is-selected' : ''}`}
                      onClick={() => chooseOption(option.id)}
                      aria-pressed={isSelected}
                      initial={reduced ? false : { opacity: 0, x: -14 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.08 + index * 0.06, duration: 0.28 }}
                    >
                      <span className="answer-option-letter">{option.id.toUpperCase()}</span>
                      <span className="answer-option-text">{option.label.replace(/^[A-D]\.\s*/, '')}</span>
                      <span className="answer-option-check" aria-hidden="true">
                        {isSelected ? <Check size={16} strokeWidth={3} /> : index === 3 && !selected ? '😂' : ''}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <div className="answer-response-slot" aria-live="polite">
                <AnimatePresence mode="wait">
                  {selectedOption && (
                    <motion.div
                      key={selectedOption.id}
                      className="answer-response"
                      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 10 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.1, ease: 'easeIn' } }}
                      transition={{ type: 'spring', stiffness: 300, damping: 19 }}
                    >
                      <span className="answer-response-reaction" aria-hidden="true">
                        <TeddyBear
                          variant={selectedOption.id === 'd' ? 'pink' : 'cream'}
                          pose={selectedOption.id === 'a' ? 'peek' : selectedOption.id === 'd' ? 'celebrate' : 'heart'}
                          expression={selectedOption.id === 'd' ? 'joy' : 'happy'}
                        />
                      </span>
                      <div>
                        <span className="answer-response-kicker">Mission control says:</span>
                        <p>{selectedOption.response}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {selectedOption ? (
                <motion.div
                  className="mission-actions"
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.14, duration: 0.28 }}
                >
                  <div className="mission-actions-row">
                    <button type="button" className="btn-ghost" onClick={() => setSelected(null)}>
                      <RotateCcw size={15} aria-hidden="true" /> {mission.question.tryAnother}
                    </button>
                    <button type="button" className="btn-primary" onClick={goToAward}>
                      {mission.question.next}
                    </button>
                  </div>
                </motion.div>
              ) : (
                <p className="mission-disclaimer">Any answer is correct. This is not a real exam. 😌</p>
              )}
            </motion.div>
          )}

          {step === 'award' && (
            <motion.div
              key="award"
              className="mission-card mission-step award-step"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 22, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.36, ease: 'easeOut' }}
            >
              <div className="mission-progress">
                <span className="mission-progress-label">{mission.award.step}</span>
                <span className="mission-dots" aria-hidden="true">
                  <i className="is-done" />
                  <i className="is-done" />
                  <i className="is-active" />
                </span>
              </div>

              <div className="certificate">
                <span className="certificate-corner corner-tl" aria-hidden="true">♥</span>
                <span className="certificate-corner corner-tr" aria-hidden="true">♥</span>
                <span className="certificate-corner corner-bl" aria-hidden="true">♥</span>
                <span className="certificate-corner corner-br" aria-hidden="true">♥</span>
                <span className="certificate-inner-border" aria-hidden="true" />

                <div className="certificate-top">
                  <span className="certificate-medal" aria-hidden="true">🏆</span>
                  <p className="certificate-kicker">Official Certificate of Very Serious Achievement</p>
                  <h2 className="certificate-title">{mission.award.title}</h2>
                </div>

                <p className="certificate-awarded">Awarded to</p>
                <p className="certificate-name">{mission.award.awardedTo}</p>
                <div className="certificate-rule" aria-hidden="true">
                  <Heart size={13} fill="#ff78b7" />
                </div>
                <p className="certificate-citation">{mission.award.citation}</p>

                <motion.div
                  className="certificate-stamp"
                  initial={reduced ? false : { scale: 2.3, opacity: 0, rotate: -28 }}
                  animate={{ scale: 1, opacity: 1, rotate: -11 }}
                  transition={{ delay: 0.48, type: 'spring', stiffness: 260, damping: 13 }}
                  aria-label={mission.award.stamp}
                >
                  {mission.award.stamp}
                </motion.div>

                <p className="certificate-signed">{mission.award.signed}</p>

                <div className="certificate-bears" aria-hidden="true">
                  <span className="certificate-bear bear-left">
                    <TeddyBear variant="cream" pose="celebrate" expression="joy" />
                  </span>
                  <span className="certificate-bear bear-right">
                    <TeddyBear variant="pink" pose="celebrate" expression="joy" flip />
                  </span>
                  <span className="certificate-confetti-dots">
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
              </div>

              <p className="award-reward">{mission.award.rewardLine}</p>
              <button type="button" className="btn-primary btn-wide" onClick={claimReward} disabled={leaving}>
                {mission.award.cta}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
