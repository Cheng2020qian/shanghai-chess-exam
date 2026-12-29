import { describe, expect, it } from 'vitest';
import { LEVELS, getLevel, BOARD_THEMES, PIECE_SETS } from './levels.js';

describe('考级级别与规程参数', () => {
  const expected = {
    none: { rounds: 5, targetScore: 2, nextGradeId: '10' },
    10: { rounds: 5, targetScore: 2, nextGradeId: '9' },
    9: { rounds: 5, targetScore: 2, nextGradeId: '8' },
    8: { rounds: 5, targetScore: 2.5, nextGradeId: '7' },
    7: { rounds: 5, targetScore: 2.5, nextGradeId: '6' },
    6: { rounds: 5, targetScore: 2.5, nextGradeId: '5' },
    5: { rounds: 7, targetScore: 4, nextGradeId: '4' },
    4: { rounds: 7, targetScore: 4, nextGradeId: '3' },
    3: { rounds: 7, targetScore: 4.5, nextGradeId: '2' },
    2: { rounds: 7, targetScore: 4.5, nextGradeId: '1' },
  };

  it('覆盖10个报考级别，轮次与分数线与规程图片一致', () => {
    expect(LEVELS).toHaveLength(10);
    for (const [id, rule] of Object.entries(expected)) {
      const level = getLevel(id);
      expect(level.rounds).toBe(rule.rounds);
      expect(level.targetScore).toBe(rule.targetScore);
      expect(level.nextGradeId).toBe(rule.nextGradeId);
      expect(level.roundTimes.length).toBe(level.rounds === 7 ? 7 : 1);
    }
  });

  it('难度分档与参考棋力随级别递增，棋盘与棋子风格可切换', () => {
    const bands = LEVELS.map((l) => l.band);
    expect(bands).toEqual([...bands].sort((a, b) => a - b));
    expect(BOARD_THEMES.length).toBeGreaterThanOrEqual(4);
    expect(PIECE_SETS.length).toBeGreaterThanOrEqual(4);
  });
});
