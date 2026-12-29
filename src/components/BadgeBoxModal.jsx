import { useEffect, useMemo, useState } from 'react';
import { Award, Sparkles, X } from 'lucide-react';
import { BADGES, BADGE_SERIES, TIER_META, findNextBadge, getBadgeProgress, isBadgeUnlocked } from '../domain/badges.js';
import { BadgeIcon } from './BadgeIcon.jsx';

export function BadgeBoxModal({
  studentName,
  metrics,
  unlockedIds,
  featuredId,
  onSelectFeatured,
  onMarkSeen,
  onClose,
}) {
  const [activeSeries, setActiveSeries] = useState('all');
  const nextBadge = useMemo(() => findNextBadge(metrics, unlockedIds), [metrics, unlockedIds]);
  const [selectedId, setSelectedId] = useState(nextBadge?.id || BADGES[0].id);

  useEffect(() => {
    onMarkSeen?.();
  }, [onMarkSeen]);

  const selectedBadge = BADGES.find((b) => b.id === selectedId) || BADGES[0];
  const selectedUnlocked = isBadgeUnlocked(selectedBadge, metrics, unlockedIds) && unlockedIds.includes(selectedBadge.id);
  const selectedProgress = getBadgeProgress(selectedBadge, metrics, unlockedIds);

  const visibleSeries = activeSeries === 'all'
    ? BADGE_SERIES
    : BADGE_SERIES.filter((s) => s.id === activeSeries);

  return (
    <div className="modal-backdrop badge-modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <section className="modal-card badge-box-modal" role="dialog" aria-modal="true" aria-labelledby="badge-box-title">
        <div className="badge-box-hero">
          <div className="badge-box-title-wrap">
            <span className="badge-hero-crest"><Award size={20} /></span>
            <div>
              <p className="badge-hero-eyebrow">HOGWARTS CHESS HONOURS</p>
              <h2 id="badge-box-title">{studentName} 的魔法徽章盒</h2>
            </div>
          </div>
          <div className="badge-box-head-right">
            <div className="badge-total-pill">已点亮 <strong>{unlockedIds.length}</strong> / {BADGES.length}</div>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭徽章盒"><X size={20} /></button>
          </div>
        </div>

        <div className="badge-summary-panel">
          <div className="badge-progress-track big">
            <div className="badge-progress-fill" style={{ width: `${Math.round((unlockedIds.length / BADGES.length) * 100)}%` }} />
          </div>
          <div className="badge-metric-chips">
            <span>胜 <strong>{metrics.wins}</strong></span>
            <span>和 <strong>{metrics.draws}</strong></span>
            <span>负 <strong>{metrics.losses}</strong></span>
            <span>最高连胜 <strong>{metrics.bestStreak}</strong></span>
            <span>解题 <strong>{metrics.solved}</strong>（独立 {metrics.clean}）</span>
            <span>研习棋谱 <strong>{metrics.studied}</strong> 盘</span>
            <span>确认升级 <strong>{metrics.promoCount}</strong> 次</span>
          </div>
          {nextBadge && (
            <div className="next-badge-hint">
              <BadgeIcon badge={nextBadge} unlocked={false} size={38} />
              <div>
                <strong>下一枚冲刺目标：{nextBadge.name}</strong>
                <span>{nextBadge.cond}（还差 {Math.max(0, nextBadge.threshold - (metrics[nextBadge.metric] || 0))}）</span>
              </div>
            </div>
          )}
        </div>

        <div className="badge-tabs" role="tablist" aria-label="徽章系列筛选">
          <button type="button" className={`badge-tab${activeSeries === 'all' ? ' active' : ''}`} onClick={() => setActiveSeries('all')}>
            全部 ({unlockedIds.length}/{BADGES.length})
          </button>
          {BADGE_SERIES.map((s) => {
            const inSeries = BADGES.filter((b) => b.series === s.id);
            const done = inSeries.filter((b) => unlockedIds.includes(b.id)).length;
            return (
              <button
                type="button"
                key={s.id}
                className={`badge-tab${activeSeries === s.id ? ' active' : ''}`}
                onClick={() => setActiveSeries(s.id)}
              >
                {s.name} ({done}/{inSeries.length})
              </button>
            );
          })}
        </div>

        <div className="badge-modal-body">
          <div className="badge-detail-card">
            <div className={`badge-detail-art tier-${selectedBadge.tier}`}>
              <BadgeIcon badge={selectedBadge} unlocked={selectedUnlocked} size={118} />
            </div>
            <div className="badge-detail-info">
              <div className="badge-detail-tags">
                <span className={`tier-pill tier-${selectedBadge.tier}`}>{TIER_META[selectedBadge.tier].label}</span>
                <span className={`status-pill${selectedUnlocked ? ' done' : ''}`}>{selectedUnlocked ? '已解锁' : '未解锁'}</span>
              </div>
              <h3>{selectedBadge.name} <small>{selectedBadge.enName}</small></h3>
              <p className="badge-cond-text">解锁条件：{selectedBadge.cond}</p>
              <div className="badge-progress-row">
                <div className="badge-progress-track"><div className="badge-progress-fill" style={{ width: `${selectedProgress.percent}%` }} /></div>
                <span>{selectedProgress.current} / {selectedProgress.target}</span>
              </div>
              <p className="badge-lore">“{selectedBadge.lore}”</p>
              {selectedUnlocked && (
                <button
                  type="button"
                  className={`btn btn-sm ${featuredId === selectedBadge.id ? 'btn-secondary' : 'btn-primary'}`}
                  disabled={featuredId === selectedBadge.id}
                  onClick={() => onSelectFeatured(selectedBadge.id)}
                >
                  <Sparkles size={14} /> {featuredId === selectedBadge.id ? '当前佩戴在姓名旁' : '佩戴到姓名旁'}
                </button>
              )}
            </div>
          </div>

          {visibleSeries.map((series) => {
            const items = BADGES.filter((b) => b.series === series.id);
            return (
              <div className="badge-series-block" key={series.id}>
                <div className="badge-series-head">
                  <h3>{series.name}</h3>
                  <span>{series.subtitle}</span>
                </div>
                <div className="badge-grid">
                  {items.map((b) => {
                    const unlocked = unlockedIds.includes(b.id);
                    const prog = getBadgeProgress(b, metrics, unlockedIds);
                    const showName = unlocked || !b.hidden || unlockedIds.length >= 24;
                    return (
                      <button
                        type="button"
                        key={b.id}
                        className={`badge-card${selectedId === b.id ? ' selected' : ''}${unlocked ? ' unlocked' : ''} tier-${b.tier}`}
                        onClick={() => setSelectedId(b.id)}
                      >
                        <BadgeIcon badge={b} unlocked={unlocked} size={76} />
                        <strong>{showName ? b.name : '神秘隐藏徽章'}</strong>
                        <span className={`tier-label tier-${b.tier}`}>{TIER_META[b.tier].label}</span>
                        <small>{b.cond}</small>
                        <div className="badge-mini-progress">
                          <i style={{ width: `${prog.percent}%` }} />
                        </div>
                        <em>{unlocked ? '已点亮' : `${prog.current}/${prog.target}`}</em>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

export function BadgeUnlockToast({ badges, onOpenBox, onDismiss }) {
  if (!badges?.length) return null;
  const first = badges[0];
  return (
    <div className="badge-unlock-toast" role="status" aria-live="polite">
      <div className="toast-badge-art"><BadgeIcon badge={first} unlocked size={64} /></div>
      <div className="toast-badge-body">
        <span className="toast-badge-kicker">✨ 新徽章点亮！</span>
        <strong>{first.name}</strong>
        <small>
          {TIER_META[first.tier].label} · {first.enName}
          {badges.length > 1 ? `（本次共解锁 ${badges.length} 枚）` : ''}
        </small>
        <div className="toast-badge-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={onOpenBox}>放入徽章盒查看</button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onDismiss}>稍后再看</button>
        </div>
      </div>
    </div>
  );
}
