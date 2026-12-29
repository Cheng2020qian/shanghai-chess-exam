import { useId } from 'react';

const RIM = {
  common: { light: '#fde68a', mid: '#d97706', dark: '#78350f', glow: 'rgba(245,158,11,0.35)' },
  rare: { light: '#ffffff', mid: '#94a3b8', dark: '#334155', glow: 'rgba(56,189,248,0.45)' },
  epic: { light: '#f5d0fe', mid: '#a855f7', dark: '#581c87', glow: 'rgba(168,85,247,0.5)' },
  legendary: { light: '#fef9c3', mid: '#f59e0b', dark: '#92400e', glow: 'rgba(251,191,36,0.65)' },
};

const FACE = {
  victory: ['#dc2626', '#450a0a'],
  guard: ['#10b981', '#022c22'],
  puzzle: ['#3b82f6', '#172554'],
  study: ['#d97706', '#451a03'],
  exam: ['#8b5cf6', '#2e1065'],
  master: ['#f59e0b', '#1c1917'],
};

function Motif({ name }) {
  const fill = '#fffbeb';
  const stroke = '#fef3c7';
  switch (name) {
    case 'wand':
      return (
        <g>
          <path d="M42 84 L80 32 L85 37 L47 89 Z" fill={fill} />
          <circle cx="86" cy="30" r="5" fill="#fef08a" />
          <path d="M88 18 L90 24 M98 26 L92 28 M74 18 L78 24" stroke="#fde047" strokeWidth="3" strokeLinecap="round" />
          <path d="M40 70 L49 79" stroke="#92400e" strokeWidth="2" />
        </g>
      );
    case 'lion':
      return (
        <g fill={fill}>
          <circle cx="60" cy="58" r="22" fillOpacity="0.35" stroke={stroke} strokeWidth="3" />
          <circle cx="60" cy="60" r="15" />
          <path d="M49 42 L45 32 L54 37 M71 42 L75 32 L66 37" />
          <circle cx="54" cy="57" r="2.4" fill="#450a0a" />
          <circle cx="66" cy="57" r="2.4" fill="#450a0a" />
          <path d="M56 65 L64 65 L60 70 Z" fill="#450a0a" />
          <path d="M40 86 Q60 78 80 86" stroke={stroke} strokeWidth="4" fill="none" />
        </g>
      );
    case 'sword':
      return (
        <g fill={fill}>
          <path d="M57 22 H63 V72 H57 Z" />
          <path d="M55 22 L60 14 L65 22 Z" />
          <rect x="43" y="69" width="34" height="7" rx="3" />
          <rect x="56" y="76" width="8" height="15" rx="2" />
          <circle cx="60" cy="93" r="5" />
        </g>
      );
    case 'phoenix':
      return (
        <g fill={fill}>
          <path d="M60 36 C68 48 74 56 72 68 C70 78 64 86 60 90 C56 86 50 78 48 68 C46 56 52 48 60 36 Z" />
          <path d="M52 62 C38 58 32 44 34 36 C42 40 48 46 54 54 Z" fillOpacity="0.88" />
          <path d="M68 62 C82 58 88 44 86 36 C78 40 72 46 66 54 Z" fillOpacity="0.88" />
          <circle cx="60" cy="54" r="4" fill="#b45309" />
        </g>
      );
    case 'trophy':
      return (
        <g fill={fill}>
          <path d="M42 30 H78 V52 C78 66 70 74 60 74 C50 74 42 66 42 52 Z" />
          <path d="M42 36 H32 C32 54 38 58 44 58 M78 36 H88 C88 54 82 58 76 58" fill="none" stroke={stroke} strokeWidth="4" />
          <rect x="56" y="74" width="8" height="12" />
          <rect x="44" y="85" width="32" height="7" rx="2" />
        </g>
      );
    case 'shield':
      return (
        <g>
          <path d="M60 26 L84 34 V56 C84 74 72 84 60 90 C48 84 36 74 36 56 V34 Z" fill={fill} fillOpacity="0.25" stroke={stroke} strokeWidth="3.5" />
          <path d="M60 36 V78 M43 54 H77" stroke={stroke} strokeWidth="5" strokeLinecap="round" />
        </g>
      );
    case 'hourglass':
      return (
        <g fill={fill}>
          <rect x="40" y="26" width="40" height="6" rx="3" />
          <rect x="40" y="84" width="40" height="6" rx="3" />
          <path d="M45 32 H75 L63 58 L75 84 H45 L57 58 Z" fillOpacity="0.3" stroke={stroke} strokeWidth="3" />
          <path d="M50 37 H70 L60 53 Z" />
          <path d="M60 65 L69 80 H51 Z" />
        </g>
      );
    case 'potion':
      return (
        <g>
          <rect x="52" y="24" width="16" height="10" rx="2" fill={stroke} />
          <path d="M53 34 H67 L70 48 C80 54 84 66 80 78 C74 90 46 90 40 78 C36 66 40 54 50 48 Z" fill={fill} />
          <path d="M42 66 Q60 60 78 66 C80 78 72 85 60 85 C48 85 40 78 42 66 Z" fill="#16a34a" />
          <circle cx="54" cy="73" r="3" fill="#dcfce7" />
          <circle cx="65" cy="77" r="2.2" fill="#dcfce7" />
        </g>
      );
    case 'crest':
      return (
        <g>
          <path d="M60 24 L86 34 V58 C86 76 72 86 60 92 C48 86 34 76 34 58 V34 Z" fill={fill} />
          <path d="M44 44 L76 76 M76 44 L44 76" stroke="#b45309" strokeWidth="5" strokeLinecap="round" />
          <circle cx="60" cy="60" r="7" fill="#f59e0b" />
        </g>
      );
    case 'star':
      return <path d="M60 24 L69 49 L96 50 L75 67 L83 93 L60 78 L37 93 L45 67 L24 50 L51 49 Z" fill={fill} stroke="#fbbf24" strokeWidth="2.5" strokeLinejoin="round" />;
    case 'owl':
      return (
        <g fill={fill}>
          <path d="M40 38 L50 30 H70 L80 38 L82 68 C82 82 70 90 60 90 C50 90 38 82 38 68 Z" />
          <circle cx="51" cy="52" r="9" fill="#f59e0b" />
          <circle cx="69" cy="52" r="9" fill="#f59e0b" />
          <circle cx="51" cy="52" r="4" fill="#1c1917" />
          <circle cx="69" cy="52" r="4" fill="#1c1917" />
          <path d="M56 62 H64 L60 69 Z" fill="#b45309" />
        </g>
      );
    case 'orb':
      return (
        <g>
          <circle cx="60" cy="54" r="24" fill={fill} fillOpacity="0.85" />
          <path d="M48 44 Q58 38 68 46 M50 60 Q62 66 70 56" stroke="#93c5fd" strokeWidth="3" fill="none" />
          <rect x="44" y="80" width="32" height="8" rx="3" fill={stroke} />
        </g>
      );
    case 'snitch':
      return (
        <g>
          <path d="M54 46 C36 30 20 34 18 40 C28 44 34 50 48 54 Z" fill={fill} fillOpacity="0.9" />
          <path d="M66 46 C84 30 100 34 102 40 C92 44 86 50 72 54 Z" fill={fill} fillOpacity="0.9" />
          <circle cx="60" cy="60" r="16" fill="#fbbf24" stroke="#fef3c7" strokeWidth="3" />
          <path d="M48 58 Q60 64 72 58" stroke="#92400e" strokeWidth="3" fill="none" />
        </g>
      );
    case 'crown':
      return (
        <g fill={fill}>
          <path d="M34 74 L30 42 L48 56 L60 32 L72 56 L90 42 L86 74 Z" />
          <rect x="34" y="78" width="52" height="9" rx="3" />
          <circle cx="60" cy="64" r="4" fill="#b45309" />
        </g>
      );
    case 'map':
      return (
        <g>
          <path d="M32 36 L48 30 L64 36 L86 30 V82 L64 88 L48 82 L32 88 Z" fill={fill} stroke={stroke} strokeWidth="2" />
          <path d="M48 30 V82 M64 36 V88" stroke="#92400e" strokeWidth="2.5" />
          <path d="M38 72 C46 56 60 66 76 44" stroke="#dc2626" strokeWidth="3" strokeDasharray="4 3" fill="none" />
          <circle cx="77" cy="43" r="4" fill="#dc2626" />
        </g>
      );
    case 'scroll':
      return (
        <g fill={fill}>
          <path d="M40 32 H78 C84 32 84 42 78 42 H40 Z" />
          <path d="M40 42 H76 V78 H40 Z" />
          <path d="M40 78 H78 C84 78 84 88 78 88 H40 C34 88 34 78 40 78 Z" />
          <path d="M46 52 H70 M46 62 H66" stroke="#92400e" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'book':
      return (
        <g fill={fill}>
          <path d="M60 38 C50 30 36 30 30 34 V80 C38 76 52 78 60 86 C68 78 82 76 90 80 V34 C84 30 70 30 60 38 Z" />
          <path d="M60 38 V86" stroke="#92400e" strokeWidth="3" />
          <path d="M36 44 H53 M36 54 H53 M67 44 H84 M67 54 H84" stroke="#92400e" strokeWidth="2.5" />
        </g>
      );
    case 'chevron':
      return (
        <g fill="none" stroke={stroke} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
          <path d="M38 74 L60 52 L82 74" />
          <path d="M38 54 L60 32 L82 54" />
        </g>
      );
    case 'knight':
      return (
        <g fill={fill}>
          <path d="M42 84 C40 70 44 62 52 54 L42 50 C40 38 48 28 62 28 C76 28 82 38 78 52 L72 56 C76 64 78 74 78 84 Z" />
          <rect x="36" y="84" width="48" height="9" rx="3" />
          <circle cx="63" cy="40" r="3" fill="#2e1065" />
        </g>
      );
    case 'flame':
      return <path d="M60 26 C70 44 82 52 80 70 C78 84 68 90 60 90 C52 90 42 84 40 70 C38 58 46 50 50 42 C50 52 54 56 56 56 C54 44 56 34 60 26 Z" fill={fill} />;
    case 'bolt':
      return <path d="M66 22 L40 62 H58 L50 94 L82 50 H62 Z" fill={fill} stroke="#fde047" strokeWidth="2.5" strokeLinejoin="round" />;
    default:
      return <circle cx="60" cy="58" r="22" fill={fill} />;
  }
}

export function BadgeIcon({ badge, unlocked = true, size = 88, className = '' }) {
  const uid = useId().replace(/:/g, '');
  if (!badge) return null;
  const rim = RIM[badge.tier] || RIM.common;
  const [faceLight, faceDark] = FACE[badge.series] || FACE.victory;

  return (
    <svg
      viewBox="0 0 120 132"
      width={size}
      height={size * 1.1}
      className={`badge-svg tier-${badge.tier}${unlocked ? ' is-unlocked' : ' is-locked'} ${className}`.trim()}
      aria-label={`${badge.name}${unlocked ? '（已解锁）' : '（未解锁）'}`}
      role="img"
    >
      <defs>
        <linearGradient id={`rim-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={rim.light} />
          <stop offset="0.5" stopColor={rim.mid} />
          <stop offset="1" stopColor={rim.dark} />
        </linearGradient>
        <radialGradient id={`face-${uid}`} cx="0.5" cy="0.35" r="0.7">
          <stop offset="0" stopColor={faceLight} />
          <stop offset="1" stopColor={faceDark} />
        </radialGradient>
      </defs>

      {badge.tier === 'legendary' && (
        <g fill={`url(#rim-${uid})`} stroke={rim.dark} strokeWidth="1.5">
          <path d="M18 48 L0 36 L8 58 L0 70 L24 72 Z" />
          <path d="M102 48 L120 36 L112 58 L120 70 L96 72 Z" />
          <path d="M40 14 L36 0 L50 8 L60 -2 L70 8 L84 0 L80 14 Z" transform="translate(0,8)" />
        </g>
      )}

      {badge.tier === 'common' && (
        <>
          <circle cx="60" cy="62" r="54" fill={`url(#rim-${uid})`} stroke={rim.dark} strokeWidth="2" />
          <circle cx="60" cy="62" r="47" fill={`url(#face-${uid})`} stroke={rim.light} strokeWidth="2" />
          <circle cx="60" cy="62" r="42" fill="none" stroke={rim.mid} strokeWidth="1" strokeDasharray="2 3" opacity="0.8" />
        </>
      )}

      {badge.tier === 'rare' && (
        <>
          <path d="M60 6 L108 24 L103 82 Q92 110 60 126 Q28 110 17 82 L12 24 Z" fill={`url(#rim-${uid})`} stroke={rim.dark} strokeWidth="2" />
          <path d="M60 15 L98 30 L94 79 Q84 102 60 115 Q36 102 26 79 L22 30 Z" fill={`url(#face-${uid})`} stroke={rim.light} strokeWidth="1.8" />
        </>
      )}

      {badge.tier === 'epic' && (
        <>
          <path d="M60 3 L110 36 L96 104 L60 129 L24 104 L10 36 Z" fill={`url(#rim-${uid})`} stroke={rim.dark} strokeWidth="2" />
          <path d="M60 13 L99 41 L87 98 L60 118 L33 98 L21 41 Z" fill={`url(#face-${uid})`} stroke={rim.light} strokeWidth="1.5" />
          <circle cx="60" cy="9" r="3" fill="#fff" />
          <circle cx="104" cy="37" r="2.6" fill="#fff" />
          <circle cx="16" cy="37" r="2.6" fill="#fff" />
        </>
      )}

      {badge.tier === 'legendary' && (
        <>
          <path d="M60 14 L108 30 L102 88 Q90 114 60 127 Q30 114 18 88 L12 30 Z" fill={`url(#rim-${uid})`} stroke={rim.dark} strokeWidth="2.2" />
          <path d="M60 23 L99 36 L94 85 Q83 106 60 117 Q37 106 26 85 L21 36 Z" fill={`url(#face-${uid})`} stroke="#fef08a" strokeWidth="2" />
        </>
      )}

      <g transform={badge.tier === 'common' ? 'translate(0,2)' : 'translate(0,0)'}>
        <Motif name={badge.icon} />
      </g>

      {!unlocked && (
        <g transform="translate(80, 90)">
          <circle cx="12" cy="12" r="16" fill="#1f2937" stroke="#e5e7eb" strokeWidth="2" />
          <rect x="6" y="11" width="12" height="9" rx="2" fill="#f9fafb" />
          <path d="M8.5 11 V8 A3.5 3.5 0 0 1 15.5 8 V11" fill="none" stroke="#f9fafb" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
}
