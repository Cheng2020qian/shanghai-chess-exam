import { useEffect, useMemo } from 'react';
import { playMoveSound } from '../utils/sound.js';

const META = {
  win: { spell: 'EXPECTO PATRONUM', cn: '守护神咒 · 获胜', badge: 'VICTORY', resultText: '本局获胜', sound: 'win' },
  draw: { spell: 'PROTEGO · TIME-TURNER', cn: '护身守护与时光转换 · 和棋', badge: 'DRAW', resultText: '本局和棋', sound: 'draw' },
  loss: { spell: 'STUPEFY', cn: '昏昏倒地 · 惜败', badge: 'DEFEAT', resultText: '本局惜败', sound: 'loss' },
};

export function SpellResultOverlay({ resultKind, scoreText, reasonText, studentName, soundEnabled = true, onClose, onReplay }) {
  useEffect(() => {
    if (!resultKind || !META[resultKind]) return undefined;
    playMoveSound(META[resultKind].sound, soundEnabled);
    const timer = setTimeout(() => onClose?.(), 9000);
    return () => clearTimeout(timer);
  }, [resultKind, soundEnabled, onClose]);

  const particles = useMemo(() => Array.from({ length: 28 }, (_, i) => {
    const angle = (i / 28) * Math.PI * 2 + (i % 3) * 0.2;
    const dist = 150 + (i % 5) * 34;
    return {
      id: i,
      tx: Math.round(Math.cos(angle) * dist),
      ty: Math.round(Math.sin(angle) * dist - 40),
      delay: (i % 7) * 0.09,
      size: 5 + (i % 4) * 3,
    };
  }), []);

  if (!resultKind || !META[resultKind]) return null;
  const meta = META[resultKind];

  return (
    <div className={`spell-fx-backdrop spell-fx-${resultKind}`} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose?.(); }}>
      <section className="spell-fx-card" role="dialog" aria-modal="true" aria-label={`${meta.resultText}魔法特效`}>
        <div className="spell-stage" aria-hidden="true">
          {resultKind === 'win' && (
            <>
              <div className="patronus-burst" />
              <div className="patronus-ring ring-1" />
              <div className="patronus-ring ring-2" />
              {particles.map((p) => (
                <span
                  key={p.id}
                  className="patronus-spark"
                  style={{
                    width: p.size, height: p.size,
                    '--tx': `${p.tx}px`, '--ty': `${p.ty}px`, '--delay': `${p.delay}s`,
                  }}
                />
              ))}
              <svg className="patronus-silhouette" viewBox="0 0 240 200" width="260" height="215">
                <defs>
                  <radialGradient id="stagGlow" cx="0.5" cy="0.5" r="0.5">
                    <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
                    <stop offset="0.7" stopColor="#bae6fd" stopOpacity="0.92" />
                    <stop offset="1" stopColor="#38bdf8" stopOpacity="0.4" />
                  </radialGradient>
                </defs>
                {/* 发光银白雄鹿守护神轮廓 */}
                <path
                  d="M52 152 L60 116 Q66 100 88 96 L132 88 L150 62 L142 42 L150 48 L156 32 L164 48 L178 38 L172 54 L184 54 L194 66 L178 74 L164 92 Q162 118 154 132 L158 166 L150 166 L142 136 L108 140 L96 168 L88 168 L92 136 L72 134 L62 158 Z"
                  fill="url(#stagGlow)"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                />
                <path
                  d="M152 52 L136 26 M148 44 L128 34 M166 52 L178 24 M170 42 L188 32"
                  stroke="#e0f2fe"
                  strokeWidth="4"
                  strokeLinecap="round"
                  fill="none"
                />
                <circle cx="170" cy="61" r="2.4" fill="#0284c7" />
                <ellipse cx="112" cy="118" rx="88" ry="56" fill="#e0f2fe" opacity="0.14" />
              </svg>
            </>
          )}

          {resultKind === 'draw' && (
            <>
              <div className="protego-dome" />
              <div className="patronus-ring gold ring-1" />
              <div className="patronus-ring gold ring-2" />
              <svg className="time-turner" viewBox="0 0 200 200" width="200" height="200">
                <g className="turner-outer">
                  <circle cx="100" cy="100" r="82" fill="none" stroke="#fbbf24" strokeWidth="7" opacity="0.9" />
                  <circle cx="100" cy="18" r="9" fill="#f59e0b" stroke="#fef3c7" strokeWidth="2" />
                  <circle cx="100" cy="182" r="9" fill="#f59e0b" stroke="#fef3c7" strokeWidth="2" />
                </g>
                <circle cx="100" cy="100" r="58" fill="none" stroke="#fde047" strokeWidth="5" />
                <path d="M76 62 H124 L106 100 L124 138 H76 L94 100 Z" fill="rgba(253,230,138,0.32)" stroke="#fef3c7" strokeWidth="3" />
                <path d="M84 68 H116 L100 96 Z" fill="#fbbf24" />
                <path d="M100 108 L114 132 H86 Z" fill="#fbbf24" />
              </svg>
            </>
          )}

          {resultKind === 'loss' && (
            <>
              <div className="stupefy-wave wave-1" />
              <div className="stupefy-wave wave-2" />
              <div className="stupefy-mist" />
              <svg className="stupefy-bolt" viewBox="0 0 200 200" width="190" height="190">
                <path d="M108 12 L56 108 L96 108 L78 188 L148 84 L106 84 Z" fill="#c4b5fd" stroke="#ede9fe" strokeWidth="4" />
              </svg>
            </>
          )}
        </div>

        <p className="spell-incantation">{meta.spell}</p>
        <h2 className="spell-result-title">{meta.resultText}</h2>
        <p className="spell-subtitle">{meta.cn}{studentName ? ` · 选手：${studentName}` : ''}</p>
        {(scoreText || reasonText) && (
          <div className="spell-score-box">
            {scoreText && <strong>{scoreText}</strong>}
            {reasonText && <span>{reasonText}</span>}
          </div>
        )}
        <div className="spell-fx-actions">
          {onReplay && <button type="button" className="btn btn-primary" onClick={onReplay}>再来一次</button>}
          <button type="button" className="btn btn-secondary" onClick={onClose}>关闭动画</button>
        </div>
      </section>
    </div>
  );
}
