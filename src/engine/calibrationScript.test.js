import { describe, expect, it } from 'vitest';
import { mulberry32, passProbability } from '../../scripts/calibrate-opponents.mjs';

describe('离线自对弈标定脚本的概率与随机工具', () => {
  it('多项式 DP 晋级概率边界与解析值正确', () => {
    expect(passProbability(5, 2, 1, 0)).toBe(1);
    expect(passProbability(5, 2, 0, 0)).toBe(0);
    // 5轮2分，w=0.39,d=0.22,l=0.39 的精确理论值约为 0.774（前面手算/脚本一致）
    const p = passProbability(5, 2, 0.39, 0.22);
    expect(p).toBeGreaterThan(0.77);
    expect(p).toBeLessThan(0.78);
  });

  it('随机种子可复现且落在 [0,1)', () => {
    const a = mulberry32(12345);
    const b = mulberry32(12345);
    for (let i = 0; i < 100; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});

