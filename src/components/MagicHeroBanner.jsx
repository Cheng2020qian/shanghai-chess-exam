import { useRef, useState } from 'react';
import { Shuffle, Wand2 } from 'lucide-react';
import { randomHeroPair } from '../domain/quotes.js';

export function MagicHeroBanner({ eyebrow, caption, className = '' }) {
  const [pair, setPair] = useState(() => randomHeroPair());
  const lastIndexRef = useRef(pair.index);
  const base = import.meta.env.BASE_URL || './';

  const reroll = () => {
    const next = randomHeroPair(lastIndexRef.current);
    lastIndexRef.current = next.index;
    setPair(next);
  };

  return (
    <section className={`study-hero hero-banner magic-hero ${className}`.trim()}>
      <img key={pair.bg} src={`${base}${pair.bg}`} alt="Magic castle background" className="hero-banner-img" />
      <div className="hero-banner-scrim" aria-hidden="true" />
      <div className="hero-slogan magic-quote-box">
        <span className="slogan-crest"><Wand2 size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />{eyebrow}</span>
        <blockquote className="hp-quote">“{pair.quote.text}”</blockquote>
        <p className="hp-quote-author">— {pair.quote.author} · <em>{pair.quote.source}</em></p>
        <div className="magic-hero-actions">
          <button type="button" className="magic-reroll-btn" onClick={reroll}>
            <Shuffle size={14} /> 换一句台词
          </button>
          {caption && <span className="magic-hero-caption">{caption}</span>}
        </div>
      </div>
    </section>
  );
}
