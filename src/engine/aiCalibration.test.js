import { describe, expect, it } from 'vitest';
import { getLevel, LEVELS } from '../domain/levels.js';
import { CALIBRATED_ANCHORS, buildCalibratedProfile, getProfileForOpponent } from './aiCalibration.js';

describe('对手 AI 强度标定映射', () => {
  it('目标参考棋力单调映射到合法参数：分段内失误率随目标棋力升高不增，参数始终在自对弈实测区间', () => {
    let prevSlipByDepth = { 3: 1, 4: 1 };
    prevSlipByDepth = { 3: 1, 4: 1, 5: 1 };
    for (let elo = 900; elo <= 1900; elo += 10) {
      const p = buildCalibratedProfile(elo);
      expect(p.limitStrength).toBe(false);
      expect(p.multiPv).toBe(10);
      expect([3, 4, 5]).toContain(p.depth);
      expect(p.skill).toBe(20);
      expect(p.slipRate).toBeGreaterThanOrEqual(0);
      expect(p.slipRate).toBeLessThanOrEqual(0.86);
      expect(p.maxLossCp).toBeGreaterThan(p.minLossCp);
      expect(p.moveTimeMs).toBe(p.depth === 3 ? 120 : p.depth === 4 ? 160 : 220);
      expect(p.slipRate).toBeLessThanOrEqual(prevSlipByDepth[p.depth] + 1e-6);
      prevSlipByDepth[p.depth] = p.slipRate;
    }
    // 锚点 elo 严格递增
    for (let i = 1; i < CALIBRATED_ANCHORS.length; i++) {
      expect(CALIBRATED_ANCHORS[i].elo).toBeGreaterThan(CALIBRATED_ANCHORS[i - 1].elo);
    }
  });

  it('10 个报考级别平均对手标定分严格递增，显示参考区间与实际对手生成范围一致', () => {
    const bases = LEVELS.map((l) => l.opponentRating);
    for (let i = 1; i < bases.length; i++) expect(bases[i]).toBeGreaterThan(bases[i - 1]);
    for (const l of LEVELS) {
      const [lo, hi] = l.aiRangeLabel.split('–').map(Number);
      expect(lo).toBe(l.opponentRating - l.opponentSpread - 24);
      expect(hi).toBe(l.opponentRating + l.opponentSpread + 24);
    }

    const lowLevel = getLevel('none');
    const weak = getProfileForOpponent(lowLevel, 950);
    const strong = getProfileForOpponent(lowLevel, 1250);
    expect(strong.slipRate).toBeLessThan(weak.slipRate);
  });
});
