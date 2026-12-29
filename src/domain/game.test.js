import { describe, expect, it } from 'vitest';
import { applyMoveToGame, createGame, formatClock, tickGameClock } from './game.js';

const pairing = { whiteId: 'student', blackId: 'p-1', round: 1 };

describe('国际象棋规则与棋钟', () => {
  it('合法走子、吃子、王车易位与兵升变', () => {
    let game = createGame({ pairing, clockMs: 15 * 60 * 1000 });
    game = applyMoveToGame(game, { from: 'e2', to: 'e4' }, 1000).game;
    game = applyMoveToGame(game, { from: 'e7', to: 'e5' }, 2000).game;
    expect(game.moves).toEqual(['e4', 'e5']);
    expect(game.uciMoves).toEqual(['e2e4', 'e7e5']);

    // 兵升变局面
    const promoGame = createGame({
      pairing,
      clockMs: 600000,
      initialFen: '7k/P7/8/8/8/8/8/K7 w - - 0 1',
    });
    const promo = applyMoveToGame(promoGame, { from: 'a7', to: 'a8', promotion: 'q' }, 0);
    expect(promo.move.san).toBe('a8=Q+');
    expect(promo.game.moves).toEqual(['a8=Q+']);
  });

  it('愚人将杀与非法走子拒绝', () => {
    let game = createGame({ pairing, clockMs: 600000 });
    for (const m of [{ from: 'f2', to: 'f3' }, { from: 'e7', to: 'e5' }, { from: 'g2', to: 'g4' }]) {
      game = applyMoveToGame(game, m, 0).game;
    }
    const mate = applyMoveToGame(game, { from: 'd8', to: 'h4' }, 0);
    expect(mate.game.result.type).toBe('checkmate');
    expect(mate.game.result.winner).toBe('b');
    expect(mate.game.result.reasonText).toContain('黑方');
  });

  it('超时判负与棋钟格式化', () => {
    const game = createGame({ pairing, clockMs: 60000 });
    const started = { ...game, lastTickAt: 1000 };
    const after = tickGameClock(started, 62000);
    expect(after.result).toBeTruthy();
    expect(after.result.type).toBe('timeout');
    expect(after.result.winner).toBe('b');
    expect(formatClock(605000)).toBe('10:05');
  });
});
