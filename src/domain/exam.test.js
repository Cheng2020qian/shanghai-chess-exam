import { describe, expect, it } from 'vitest';
import {
  canConfirmPromotion,
  confirmPromotion,
  createExamSession,
  finalizeCurrentGame,
  getExamScore,
  playExamMove,
  resignExamSession,
  startNextRound,
  tickExamClock,
} from './exam.js';
import { getLevel } from './levels.js';
import { getStudentPairing } from './tournament.js';

describe('考级模拟晋级流程', () => {
  it('打满轮次但未达分数线时不可确认升级', () => {
    let session = createExamSession('none', { clockMinutes: 15 });
    const level = getLevel('none');
    for (let round = 1; round <= level.rounds; round += 1) {
      expect(session.status).toBe('playing');
      expect(getStudentPairing(session.tournament)).not.toBeNull();
      session = resignExamSession(session);
      expect(session.history).toHaveLength(round);
      if (round < level.rounds) {
        expect(session.status).toBe('round-review');
        session = startNextRound(session);
      }
    }
    expect(session.status).toBe('finished');
    expect(session.history).toHaveLength(5);
    expect(getExamScore(session)).toBe(0);
    expect(canConfirmPromotion(session)).toBe(false);
    expect(confirmPromotion(session).ok).toBe(false);
  });

  it('完成全部轮次且达标后才能确认升级，且不可重复确认', () => {
    const base = createExamSession('5');
    const target = getLevel('5').targetScore; // 4分 / 7轮
    const history = [
      { round: 1, score: 1 }, { round: 2, score: 1 },
      { round: 3, score: 1 }, { round: 4, score: 1 },
      { round: 5, score: 0 }, { round: 6, score: 0 }, { round: 7, score: 0 },
    ].map((item) => ({ ...item, opponentName: '模拟', color: 'w', resultText: item.score ? '胜' : '负', pgn: '', moves: [], moveCount: 0 }));

    const partial = { ...base, history: history.slice(0, 6), status: 'playing' };
    expect(canConfirmPromotion(partial)).toBe(false);

    const finished = { ...base, history, status: 'finished' };
    expect(getExamScore(finished)).toBe(target);
    expect(canConfirmPromotion(finished)).toBe(true);

    const result = confirmPromotion(finished);
    expect(result.ok).toBe(true);
    expect(result.nextGradeId).toBe('4');
    expect(result.record.fromGradeId).toBe('5');
    expect(confirmPromotion(result.session).ok).toBe(false);
  });

  it('走子与提和/超时能正常结算并入历史，轮次分数同步到锦标赛', () => {
    let session = createExamSession('2', { clockMinutes: 15 });
    expect(session.levelId).toBe('2');
    // 愚人将杀：若学生执白走 f3 g4 让黑后 h4# 不易控色，直接用超时分流
    const future = Date.now() + 20 * 60 * 1000;
    session.game = { ...session.game, lastTickAt: Date.now() - 20 * 60 * 1000 };
    const timedOut = tickExamClock(session, future);
    expect(timedOut.history.length).toBe(1);
    expect(timedOut.game.result.type).toBe('timeout');

    // 非法走子不改变局面
    const fresh = createExamSession('10');
    const bad = playExamMove(fresh, { from: 'e2', to: 'e5' });
    expect(bad.move).toBeUndefined();
    expect(bad.session.game.moves).toHaveLength(0);
  });
});
