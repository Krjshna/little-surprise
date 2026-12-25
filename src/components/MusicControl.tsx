import { Pause, Play, Volume2, VolumeX } from 'lucide-react';

export function MusicControl({
  musicOn,
  muted,
  onToggleMusic,
  onToggleMute,
}: {
  musicOn: boolean;
  muted: boolean;
  onToggleMusic: () => void;
  onToggleMute: () => void;
}) {
  return (
    <div className={`music-control ${musicOn ? 'is-on' : ''}`} role="group" aria-label="Music controls">
      <button
        type="button"
        className="music-main"
        onClick={onToggleMusic}
        aria-label={musicOn ? 'Pause music' : 'Play music'}
        aria-pressed={musicOn}
      >
        <span className="music-icon" aria-hidden="true">
          {musicOn ? <Pause size={15} strokeWidth={2.8} /> : <Play size={15} strokeWidth={2.8} />}
        </span>
        <span className="music-bars" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="music-label">{musicOn ? 'Music on' : 'Music off'}</span>
      </button>
      {musicOn && (
        <button
          type="button"
          className="music-mute"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute music' : 'Mute music'}
          aria-pressed={muted}
        >
          {muted ? <VolumeX size={17} strokeWidth={2.5} /> : <Volume2 size={17} strokeWidth={2.5} />}
        </button>
      )}
    </div>
  );
}
