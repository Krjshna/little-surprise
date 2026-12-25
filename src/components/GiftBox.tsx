import { story } from '../config/story';

function Bouquet() {
  return (
    <svg viewBox="0 0 150 160" className="gift-bouquet-svg" aria-hidden="true">
      <path d="M75 150 C58 110 40 84 18 60 M75 150 C68 100 62 64 58 24 M78 150 C88 104 102 66 118 34 M80 150 C96 116 112 98 132 86" fill="none" stroke="#77ad80" strokeWidth="7" strokeLinecap="round" />
      {/* wrapping paper */}
      <path d="M40 124 C54 112 96 112 110 124 L93 159 C79 165 70 165 57 159 Z" fill="#fff0b8" stroke="#ecc96f" strokeWidth="4" />
      <path d="M52 120 C66 130 84 130 98 120" fill="none" stroke="#ffb6d5" strokeWidth="5" strokeLinecap="round" />
      <path d="M61 128 C66 144 84 144 89 128" fill="none" stroke="#ff78b7" strokeWidth="4" strokeLinecap="round" />
      {/* flowers */}
      <g transform="translate(22 55)">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse key={angle} cx="0" cy="-13" rx="9" ry="13" fill="#ffb6d5" transform={`rotate(${angle})`} />
        ))}
        <circle r="9" fill="#fff0b8" />
      </g>
      <g transform="translate(59 28)">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse key={angle} cx="0" cy="-14" rx="10" ry="14" fill="#fff0b8" transform={`rotate(${angle})`} />
        ))}
        <circle r="10" fill="#ff78b7" />
      </g>
      <g transform="translate(116 38)">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse key={angle} cx="0" cy="-13" rx="9" ry="13" fill="#e8c8ff" transform={`rotate(${angle})`} />
        ))}
        <circle r="9" fill="#fff0b8" />
      </g>
      <g transform="translate(129 86)">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse key={angle} cx="0" cy="-10" rx="7" ry="10" fill="#ffd6e8" transform={`rotate(${angle})`} />
        ))}
        <circle r="7" fill="#ffd35c" />
      </g>
      <ellipse cx="39" cy="94" rx="13" ry="6" fill="#8ec596" transform="rotate(-42 39 94)" />
      <ellipse cx="99" cy="91" rx="13" ry="6" fill="#8ec596" transform="rotate(38 99 91)" />
    </svg>
  );
}

/**
 * A bright gift box with a lid that lifts up and a flower bouquet inside.
 * It is a real button so tapping the box itself opens it.
 */
export function GiftBox({
  open,
  onOpen,
  reduced,
}: {
  open: boolean;
  onOpen: () => void;
  reduced: boolean;
}) {
  const text = story.gift;
  return (
    <button
      type="button"
      className={`gift-box-button ${open ? 'is-open' : ''} ${reduced ? 'is-reduced' : ''}`}
      onClick={open ? undefined : onOpen}
      disabled={open}
      aria-label={open ? 'The gift box is open' : 'Open the gift box'}
    >
      <span className="gift-box">
        <span className="gift-glow" aria-hidden="true" />
        <span className="gift-bouquet" aria-hidden="true">
          <Bouquet />
        </span>

        <span className="gift-lid" aria-hidden="true">
          <span className="gift-lid-top" />
          <span className="gift-bow">
            <i className="bow-loop bow-left" />
            <i className="bow-loop bow-right" />
            <i className="bow-knot" />
          </span>
        </span>

        <span className="gift-body" aria-hidden="true">
          <span className="gift-body-shine" />
          <span className="gift-ribbon-v" />
          <span className="gift-ribbon-h" />
          <span className="gift-dots">
            <i />
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        </span>

        <span className="gift-burst-chars" aria-hidden="true">
          <i>💗</i>
          <i>✨</i>
          <i>⭐</i>
          <i>🌸</i>
          <i>💕</i>
          <i>🌷</i>
          <i>✨</i>
          <i>💖</i>
        </span>
      </span>
      {!open && <span className="gift-tap-hint">tap the box!</span>}
      <span className="sr-only">{text.cta}</span>
    </button>
  );
}
