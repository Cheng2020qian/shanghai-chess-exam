import { describe, expect, it } from 'vitest';
import {
  BADGES,
  applyExamHistory,
  applyPuzzleSolved,
  applyStudyProgress,
  computeMetrics,
  defaultGrowth,
  getUnlockedBadgeIds,
  mergeGrowth,
} from './badges.js';

function fakeSession(examId, items) {
  return { id: examId, history: items.map((h, i) => ({ round: i + 1, moves: [], moveCount: 5, ...h })) };
}

describe('哈利波特徽章成长体系', () => {
  it('共 29 枚徽章且 id 唯一、条件指标合法', () => {
    expect(BADGES).toHaveLength(29);
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(29);
    const metrics = computeMetrics(defaultGrowth(), [], []);
    for (const b of BADGES) {
      if (b.id !== 'master-all') expect(Number.isFinite(metrics[b.metric])).toBe(true);
    }
    const tiers = BADGES.reduce((acc, b) => ({ ...acc, [b.tier]: (acc[b.tier] || 0) + 1 }), {});
    expect(tiers).toEqual({ common: 9, rare: 9, epic: 7, legendary: 4 });
  });

  it('胜/和/负与连胜按场次轮次去重，重放历史不重复计数', () => {
    let g = defaultGrowth();
    const s1 = fakeSession('exam-A', [
      { score: 1 }, { score: 1 }, { score: 0.5 }, { score: 0, moveCount: 12 },
    ]);
    g = applyExamHistory(g, s1);
    expect(g).toMatchObject({ wins: 2, draws: 1, losses: 1, gritLosses: 1, bestStreak: 2 });
    expect(applyExamHistory(g, s1)).toBe(g);

    const s2 = fakeSession('exam-A', [{ score: 1 }, { score: 1 }, { score: 0.5 }, { score: 0, moveCount: 12 }, { score: 1 }]);
    g = applyExamHistory(g, s2);
    expect(g.wins).toBe(3);
    expect(g.bestStreak).toBe(2);

    g = applyExamHistory(g, fakeSession('exam-B', [{ score: 1 }, { score: 1 }]));
    expect(g.bestStreak).toBe(3);
  });

  it('开局秒认输不计入韧性历练徽章的负场门槛', () => {
    let g = defaultGrowth();
    g = applyExamHistory(g, fakeSession('e1', [{ score: 0, moveCount: 2 }, { score: 0, moveCount: 1 }]));
    expect(g.losses).toBe(2);
    expect(g.gritLosses).toBe(0);
    expect(getUnlockedBadgeIds(computeMetrics(g)).includes('grit-1')).toBe(false);
  });

  it('解题按题号去重且提示后可升级为独立解出，研习去重', () => {
    let g = defaultGrowth();
    g = applyPuzzleSolved(g, 'p1', 'hinted');
    g = applyPuzzleSolved(g, 'p1', 'hinted');
    expect(g.solvedIds).toHaveLength(1);
    expect(g.cleanIds).toHaveLength(0);
    g = applyPuzzleSolved(g, 'p1', 'clean');
    expect(g.solvedIds).toHaveLength(1);
    expect(g.cleanIds).toHaveLength(1);

    g = applyStudyProgress(g, 'game-1');
    g = applyStudyProgress(g, 'game-1');
    expect(g.studiedIds).toEqual(['game-1']);
  });

  it('稀有徽章阈值与终极隐藏徽章联动正确，兼容旧档案', () => {
    const legacy = mergeGrowth({ wins: 15, solvedIds: ['a', 'a', 'b'] });
    expect(legacy.wins).toBe(15);
    expect(legacy.solvedIds).toEqual(['a', 'b']);
    const m = computeMetrics(legacy, [{ passed: true }], [{ toGrade: '5级' }]);
    const ids = getUnlockedBadgeIds(m);
    expect(ids).toContain('win-15');
    expect(ids).toContain('exam-pass1');
    expect(ids).not.toContain('master-all');
  });
});
