import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LEVELS, getLevel, BOARD_THEMES, HOUSE_META, PIECE_SETS } from './levels.js';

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
    expect(PIECE_SETS[0].id).toBe('wizard');
    expect(BOARD_THEMES[0].id).toBe('gryffindor');
  });

  it('四大学院英文原文格言无中文翻译且各有独立背景图文件', () => {
    expect(Object.keys(HOUSE_META).sort()).toEqual(BOARD_THEMES.map((t) => t.id).sort());
    for (const h of Object.values(HOUSE_META)) {
      expect(h.motto).toMatch(/^[A-Za-z'.,\s]+$/);
      expect(/[一-鿿]/.test(h.motto)).toBe(false);
      expect(fs.existsSync(path.resolve('public', h.image))).toBe(true);
    }
  });
});
