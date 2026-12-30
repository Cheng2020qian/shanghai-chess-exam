import { describe, expect, it } from 'vitest';
import { pickHumanLikeMove } from './moveSelector.js';

const cands = [
  { move: 'e2e4', cp: 40 },
  { move: 'g1f3', cp: 32 },
  { move: 'd2d4', cp: 10 },
  { move: 'b1c3', cp: -60 },
  { move: 'a2a3', cp: -160 },
  { move: 'h2h4', cp: -350 },
  { move: 'f1b5', mate: -1 },
];

describe('人类失误混合模型 pickHumanLikeMove', () => {
  it('slipRate=0 时恒定选择最高评分着法', () => {
    for (let i = 0; i < 50; i++) {
      expect(pickHumanLikeMove(cands, { slipRate: 0 }, Math.random)).toBe('e2e4');
    }
  });

  it('slipRate=1 时只从设定的失误损失区间内挑选，且不会挑选白送将死的着法', () => {
    // 多次取不同 rng 序列
    let seed = 42;
    const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const seen = new Set();
    for (let i = 0; i < 100; i++) {
      const m = pickHumanLikeMove(cands, { slipRate: 1, minLossCp: 60, maxLossCp: 260 }, rng);
      seen.add(m);
    }
    // 损失区间 [60,260] 对应 b1c3(loss=100) 与 a2a3(loss=200)；g1f3(loss=8) 不在区间，h2h4(loss=390)超上限，mate -1 超上限
    expect([...seen].sort()).toEqual(['a2a3', 'b1c3']);
  });

  it('当区间内无候选时退化为 >= minLoss 的候选或最优着，不会返回 null', () => {
    const bestOnly = [{ move: 'e2e4', cp: 30 }, { move: 'd2d4', cp: 25 }];
    const m = pickHumanLikeMove(bestOnly, { slipRate: 1, minLossCp: 90, maxLossCp: 300 }, () => 0.5);
    expect(m).toBe('e2e4');
  });
});
