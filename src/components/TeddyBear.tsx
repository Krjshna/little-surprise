import { useId, type CSSProperties } from 'react';

export type TeddyPose =
  | 'sit'
  | 'peek'
  | 'wave'
  | 'heart'
  | 'hug'
  | 'hold-left'
  | 'hold-right'
  | 'flowers'
  | 'shy'
  | 'detective'
  | 'celebrate'
  | 'give-heart'
  | 'receive'
  | 'carry'
  | 'cheer';

type Palette = {
  main: string;
  dark: string;
  light: string;
  belly: string;
  muzzle: string;
  ear: string;
  stroke: string;
  blush: string;
};

const palettes: Record<'cream' | 'pink', Palette> = {
  cream: {
    main: '#edc59a',
    dark: '#d9a675',
    light: '#ffe9cf',
    belly: '#fff3e2',
    muzzle: '#fff8ef',
    ear: '#ffd8c7',
    stroke: '#9c6746',
    blush: '#ff8eae',
  },
  pink: {
    main: '#f8b1ce',
    dark: '#e98bb1',
    light: '#ffe1ed',
    belly: '#fff2f8',
    muzzle: '#fff6fa',
    ear: '#ffd0e2',
    stroke: '#a34d73',
    blush: '#ff6fa8',
  },
};

type Props = {
  variant?: 'cream' | 'pink';
  pose?: TeddyPose;
  expression?: 'happy' | 'joy' | 'calm';
  flip?: boolean;
  className?: string;
  style?: CSSProperties;
  label?: string;
};

function Heart({
  x,
  y,
  scale = 1,
  fill = '#ff6fae',
  className,
}: {
  x: number;
  y: number;
  scale?: number;
  fill?: string;
  className?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} className={className}>
      <path
        d="M0 12 C-15 2 -15 -9 -6.5 -12 C-2.5 -13.2 0 -10.5 0 -7.5 C0 -10.5 2.5 -13.2 6.5 -12 C15 -9 15 2 0 12 Z"
        fill={fill}
      />
      <path d="M-7.5 -7.5 C-8.5 -5.5 -8 -3.5 -7 -2.2" fill="none" stroke="#ffffff" strokeOpacity=".55" strokeWidth="2.1" strokeLinecap="round" />
    </g>
  );
}

function Arm({
  side,
  p,
  kind,
  className,
}: {
  side: 'left' | 'right';
  p: Palette;
  kind: 'side' | 'up' | 'hold' | 'reach' | 'open' | 'low';
  className?: string;
}) {
  const paths: Record<typeof kind, { d: string; pawX: number; pawY: number; origin: string }> =
    side === 'left'
      ? {
          side: { d: 'M64 130 C48 134 39 148 41 164', pawX: 41, pawY: 166, origin: '64px 130px' },
          up: { d: 'M64 132 C46 125 36 110 35 93', pawX: 35, pawY: 86, origin: '64px 132px' },
          hold: { d: 'M66 136 C73 146 82 152 92 155', pawX: 95, pawY: 156, origin: '66px 136px' },
          reach: { d: 'M64 134 C48 134 31 138 19 142', pawX: 13, pawY: 143, origin: '64px 134px' },
          open: { d: 'M64 132 C49 126 39 116 33 105', pawX: 30, pawY: 99, origin: '64px 132px' },
          low: { d: 'M66 148 C75 156 83 160 93 163', pawX: 96, pawY: 163, origin: '66px 148px' },
        }
      : {
          side: { d: 'M156 130 C172 134 181 148 179 164', pawX: 179, pawY: 166, origin: '156px 130px' },
          up: { d: 'M156 132 C174 125 184 110 185 93', pawX: 185, pawY: 86, origin: '156px 132px' },
          hold: { d: 'M154 136 C147 146 138 152 128 155', pawX: 125, pawY: 156, origin: '154px 136px' },
          reach: { d: 'M156 134 C172 134 189 138 201 142', pawX: 207, pawY: 143, origin: '156px 134px' },
          open: { d: 'M156 132 C171 126 181 116 187 105', pawX: 190, pawY: 99, origin: '156px 132px' },
          low: { d: 'M154 148 C145 156 137 160 127 163', pawX: 124, pawY: 163, origin: '154px 148px' },
        };

  const arm = paths[kind];
  return (
    <g className={className} style={{ transformOrigin: arm.origin }}>
      <path d={arm.d} fill="none" stroke={p.main} strokeWidth="23" strokeLinecap="round" />
      <circle cx={arm.pawX} cy={arm.pawY} r="14.5" fill={p.light} stroke={p.main} strokeWidth="3" />
      <path
        d={`M${arm.pawX - 5} ${arm.pawY + 1} q1.5 5 5 6 M${arm.pawX + 1} ${arm.pawY - 1} q1.5 5 5 5`}
        fill="none"
        stroke={p.dark}
        strokeOpacity=".35"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </g>
  );
}

function Bouquet({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} className="teddy-bouquet">
      <path d="M28 70 C20 48 12 36 0 20 M30 70 C28 44 28 28 28 4 M32 70 C38 48 46 34 56 20" fill="none" stroke="#77ad80" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M8 58 C18 46 22 44 28 42 C40 46 46 52 54 58 C46 72 16 74 8 58 Z" fill="#fff0b8" stroke="#efc96c" strokeWidth="3" />
      <path d="M18 24 C12 10 22 2 30 10 C38 0 48 10 40 24 C36 31 30 34 29 36 C26 32 22 30 18 24 Z" fill="#ff9fc5" transform="translate(-28 -34) scale(.78)" />
      <g transform="translate(-30 -46)">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse key={angle} cx="0" cy="-8" rx="5.2" ry="8" fill="#ffd6e8" transform={`rotate(${angle})`} />
        ))}
        <circle r="5.5" fill="#ffd35c" />
      </g>
      <g transform="translate(29 -82)">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse key={angle} cx="0" cy="-9" rx="5.8" ry="9" fill="#fff0b8" transform={`rotate(${angle})`} />
        ))}
        <circle r="6" fill="#ff9fc5" />
      </g>
      <g transform="translate(88 -70)">
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <ellipse key={angle} cx="0" cy="-8" rx="5" ry="8" fill="#e8c8ff" transform={`rotate(${angle})`} />
        ))}
        <circle r="5.5" fill="#ffd35c" />
      </g>
      <path d="M22 64 C20 42 16 32 12 24" fill="none" stroke="#77ad80" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="16" cy="44" rx="7" ry="3.5" fill="#8ec596" transform="rotate(-38 16 44)" />
      <ellipse cx="44" cy="42" rx="7" ry="3.5" fill="#8ec596" transform="rotate(34 44 42)" />
    </g>
  );
}

/**
 * Original SVG teddy bear drawn for this project.
 * Every pose shares the same soft shapes, so the character stays consistent.
 */
export function TeddyBear({
  variant = 'cream',
  pose = 'sit',
  expression = 'happy',
  flip = false,
  className = '',
  style,
  label,
}: Props) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const p = palettes[variant];
  const happyEyes = expression === 'joy' || pose === 'celebrate' || pose === 'cheer';
  const hidingEyes = pose === 'shy';
  const showsHeart = pose === 'heart';
  const showsFlower = pose === 'flowers';
  const showsGiveHeart = pose === 'give-heart';

  const leftArmKind = (() => {
    if (pose === 'hold-left') return 'reach';
    if (pose === 'hold-right') return 'side';
    if (pose === 'celebrate' || pose === 'cheer') return 'up';
    if (pose === 'receive') return 'open';
    if (pose === 'hug') return 'hold';
    if (pose === 'carry') return 'low';
    if (pose === 'flowers') return 'reach';
    if (pose === 'shy') return 'side';
    return 'side';
  })();

  const rightArmKind = (() => {
    if (pose === 'hold-right') return 'reach';
    if (pose === 'hold-left') return 'side';
    if (pose === 'wave' || pose === 'celebrate' || pose === 'cheer') return 'up';
    if (pose === 'receive') return 'open';
    if (pose === 'hug') return 'hold';
    if (pose === 'carry') return 'low';
    if (pose === 'give-heart') return 'reach';
    if (pose === 'shy') return 'side';
    return 'side';
  })();

  const showLeftArm = pose !== 'shy';
  const showRightArm = pose !== 'shy';

  return (
    <svg
      viewBox="0 0 220 232"
      className={`teddy ${className}`}
      style={{ ...style, transform: flip ? 'scaleX(-1)' : style?.transform }}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <radialGradient id={`${uid}-body`} cx="42%" cy="30%" r="80%">
          <stop offset="0%" stopColor={p.light} />
          <stop offset="48%" stopColor={p.main} />
          <stop offset="100%" stopColor={p.dark} />
        </radialGradient>
        <radialGradient id={`${uid}-head`} cx="40%" cy="28%" r="82%">
          <stop offset="0%" stopColor={p.light} />
          <stop offset="55%" stopColor={p.main} />
          <stop offset="100%" stopColor={p.dark} />
        </radialGradient>
        <radialGradient id={`${uid}-belly`} cx="46%" cy="35%" r="80%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor={p.belly} />
        </radialGradient>
        <linearGradient id={`${uid}-cape`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff9bc7" />
          <stop offset="100%" stopColor="#d85b96" />
        </linearGradient>
      </defs>

      {/* soft ground shadow */}
      <ellipse cx="110" cy="216" rx="66" ry="9" fill="#9e3a65" opacity=".13" />

      {pose === 'detective' && (
        <g>
          <path d="M64 124 C42 142 28 180 34 211 C60 218 160 218 186 211 C192 180 178 142 156 124 Z" fill={`url(#${uid}-cape)`} />
          <path d="M66 126 C48 144 39 168 40 190" fill="none" stroke="#ffffff" strokeOpacity=".26" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {/* feet */}
      <ellipse cx="77" cy="198" rx="25" ry="17" fill={p.main} />
      <ellipse cx="143" cy="198" rx="25" ry="17" fill={p.main} />
      <ellipse cx="77" cy="200" rx="13" ry="9.5" fill={p.light} />
      <ellipse cx="143" cy="200" rx="13" ry="9.5" fill={p.light} />

      {/* body */}
      <ellipse cx="110" cy="160" rx="57" ry="52" fill={`url(#${uid}-body)`} />
      <ellipse cx="110" cy="168" rx="35" ry="33" fill={`url(#${uid}-belly)`} opacity=".92" />

      {showLeftArm && (
        <Arm
          side="left"
          p={p}
          kind={leftArmKind}
          className={
            leftArmKind === 'reach' && (pose === 'hold-left' || pose === 'hold-right')
              ? 'teddy-reach-arm teddy-reach-arm-left'
              : undefined
          }
        />
      )}
      {showRightArm && (
        <Arm
          side="right"
          p={p}
          kind={rightArmKind}
          className={
            rightArmKind === 'reach' && (pose === 'hold-left' || pose === 'hold-right')
              ? 'teddy-reach-arm teddy-reach-arm-right'
              : pose === 'wave'
                ? 'teddy-wave-arm'
                : undefined
          }
        />
      )}

      {/* head */}
      <g>
        <circle cx="54" cy="43" r="25" fill={`url(#${uid}-head)`} />
        <circle cx="166" cy="43" r="25" fill={`url(#${uid}-head)`} />
        <circle cx="54" cy="43" r="14" fill={p.ear} />
        <circle cx="166" cy="43" r="14" fill={p.ear} />
        <ellipse cx="110" cy="84" rx="62" ry="56" fill={`url(#${uid}-head)`} />

        {/* tiny hair tuft */}
        <path d="M105 30 Q109 19 115 27 Q118 20 122 31" fill="none" stroke={p.dark} strokeWidth="4" strokeLinecap="round" />

        {/* cheeks */}
        <ellipse cx="66" cy="102" rx="12" ry="6.5" fill={p.blush} opacity={hidingEyes || happyEyes ? 0.4 : 0.26} />
        <ellipse cx="154" cy="102" rx="12" ry="6.5" fill={p.blush} opacity={hidingEyes || happyEyes ? 0.4 : 0.26} />

        {/* eyes */}
        {!hidingEyes &&
          (happyEyes ? (
            <g fill="none" stroke="#55303c" strokeWidth="4.4" strokeLinecap="round">
              <path d="M74 86 Q82 77 90 86" />
              <path d="M130 86 Q138 77 146 86" />
            </g>
          ) : (
            <g>
              <ellipse cx="82" cy="84" rx="5.8" ry="6.6" fill="#55303c" />
              <ellipse cx="138" cy="84" rx="5.8" ry="6.6" fill="#55303c" />
              <circle cx="83.8" cy="81.8" r="2" fill="#ffffff" />
              <circle cx="139.8" cy="81.8" r="2" fill="#ffffff" />
              <circle cx="80.3" cy="86.5" r="0.9" fill="#ffffff" opacity=".65" />
              <circle cx="136.3" cy="86.5" r="0.9" fill="#ffffff" opacity=".65" />
            </g>
          ))}

        {/* eyebrows */}
        <path d="M74 72 Q82 68 89 71" fill="none" stroke={p.stroke} strokeOpacity=".4" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M146 72 Q138 68 131 71" fill="none" stroke={p.stroke} strokeOpacity=".4" strokeWidth="2.6" strokeLinecap="round" />

        {/* muzzle + nose + mouth */}
        <ellipse cx="110" cy="101" rx="29" ry="22" fill={p.muzzle} />
        <path d="M103 91 Q110 86.5 117 91 Q115.5 99.5 110 101 Q104.5 99.5 103 91 Z" fill="#633a48" />
        <ellipse cx="107.5" cy="91" rx="2.6" ry="1.5" fill="#ffffff" opacity=".5" />
        <path d="M110 101 L110 105" stroke="#633a48" strokeWidth="2.6" strokeLinecap="round" />
        {happyEyes ? (
          <path d="M95 102 Q110 122 125 102 Q110 109 95 102 Z" fill="#6b3a48" />
        ) : (
          <path d="M97 104 Q110 114 123 104" fill="none" stroke="#633a48" strokeWidth="3.2" strokeLinecap="round" />
        )}
      </g>

      {pose === 'detective' && (
        <g>
          <ellipse cx="110" cy="34" rx="61" ry="11" fill="#7a3651" />
          <path d="M66 34 L75 9 Q110 -7 145 9 L154 34 Z" fill="#9b4b68" />
          <path d="M70 27 Q110 36 150 27 L154 34 Q110 46 66 34 Z" fill="#ff9ec8" />
          <path d="M93 11 Q110 5 127 11" fill="none" stroke="#ffffff" strokeOpacity=".25" strokeWidth="3" strokeLinecap="round" />
          <circle cx="110" cy="27" r="5.5" fill="#fff0b8" />
        </g>
      )}

      {/* shy paws covering the eyes */}
      {pose === 'shy' && (
        <g>
          <path d="M58 132 C58 116 66 100 78 90" fill="none" stroke={p.main} strokeWidth="21" strokeLinecap="round" />
          <path d="M162 132 C162 116 154 100 142 90" fill="none" stroke={p.main} strokeWidth="21" strokeLinecap="round" />
          <circle cx="82" cy="83" r="17" fill={p.light} stroke={p.main} strokeWidth="3" />
          <circle cx="138" cy="83" r="17" fill={p.light} stroke={p.main} strokeWidth="3" />
          <path d="M78 77 q3 6 8 7 M134 77 q3 6 8 7" fill="none" stroke={p.dark} strokeOpacity=".35" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {showsHeart && (
        <g>
          <Heart x={110} y={146} scale={2.25} className="teddy-heart" />
        </g>
      )}

      {showsFlower && (
        <g>
          <Bouquet x={18} y={88} />
        </g>
      )}

      {showsGiveHeart && (
        <g className="teddy-offered-heart">
          <Heart x={207} y={122} scale={1.9} />
        </g>
      )}

      {pose === 'detective' && (
        <g>
          <circle cx="187" cy="160" r="13" fill="rgba(255,255,255,.35)" stroke="#8b3459" strokeWidth="5" />
          <path d="M196 170 L209 184" stroke="#8b3459" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M181 154 Q186 150 191 152" fill="none" stroke="#ffffff" strokeOpacity=".65" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/** A soft standalone heart used in layouts and animations. */
export function CuteHeart({
  className = '',
  color = '#ff78b7',
  size = 24,
}: {
  className?: string;
  color?: string;
  size?: number;
}) {
  return (
    <svg viewBox="-18 -18 36 36" width={size} height={size} className={className} aria-hidden="true">
      <path
        d="M0 13 C-16 2.5 -16 -9.5 -7 -12.8 C-2.7 -14 0 -11 0 -8 C0 -11 2.7 -14 7 -12.8 C16 -9.5 16 2.5 0 13 Z"
        fill={color}
      />
      <path d="M-8 -8 C-9.3 -5.5 -8.7 -3.2 -7.3 -1.7" fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
