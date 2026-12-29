import { getLevel } from './levels.js';
import {
  agreeDraw,
  applyMoveToGame,
  buildPgnFromGame,
  createGame,
  scoreForColor,
  tickGameClock,
} from './game.js';
import { completeCurrentRound, createTournament, getPlayerMap, getStudentPairing, STUDENT_ID } from './tournament.js';

export function canConfirmPromotion(session) {
  if (!session || session.promotedAt) return false;
  const level = getLevel(session.levelId);
  return session.history.length === level.rounds && getExamScore(session) >= level.targetScore;
}

export function getExamScore(session) {
  return session.history.reduce((sum, item) => sum + item.score, 0);
}

function gameFromPairing(session, pairing) {
  const level = getLevel(session.levelId);
  const players = getPlayerMap(session.tournament);
  const opponentId = pairing.whiteId === STUDENT_ID ? pairing.blackId : pairing.whiteId;
  const opponent = players.get(opponentId);
  const clockMs = (session.clockMinutes || level.defaultClockMinutes) * 60 * 1000;
  return createGame({
    pairing,
    playerId: STUDENT_ID,
    playerName: session.studentName || '学生',
    opponentName: opponent.name,
    opponentRating: opponent.rating,
    round: session.tournament.currentRound,
    clockMs,
  });
}

export function createExamSession(levelId, options = {}) {
  const level = getLevel(levelId);
  const tournament = createTournament(levelId, options.rng || Math.random);
  const pairing = getStudentPairing(tournament);
  const session = {
    id: options.id || `exam-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    levelId,
    studentName: options.studentName || '学生',
    clockMinutes: options.clockMinutes || level.defaultClockMinutes,
    createdAt: Date.now(),
    status: 'playing',
    tournament,
    history: [],
    promotedAt: null,
  };
  return { ...session, game: gameFromPairing(session, pairing) };
}

export function startNextRound(session) {
  if (session.status !== 'round-review') return session;
  const pairing = getStudentPairing(session.tournament);
  if (!pairing) return session;
  return { ...session, status: 'playing', game: gameFromPairing(session, pairing) };
}

export function finalizeCurrentGame(session, game, options = {}) {
  if (game.result === session.game.result && session.game.result) return session;
  if (session.status !== 'playing' || !game.result) return session;
  const level = getLevel(session.levelId);
  const studentScore = scoreForColor(game.result, game.playerColor);
  const updatedTournament = completeCurrentRound(session.tournament, studentScore, session.levelId, options.rng || Math.random);
  const record = {
    round: game.round,
    opponentId: game.opponentId,
    opponentName: game.opponentName,
    opponentRating: game.opponentRating,
    color: game.playerColor,
    score: studentScore,
    resultText: studentScore === 1 ? '胜' : studentScore === 0.5 ? '和' : '负',
    reasonText: game.result.reasonText,
    moves: game.moves,
    pgn: buildPgnFromGame(game),
    moveCount: Math.ceil(game.moves.length / 2),
  };
  const history = [...session.history, record];
  return {
    ...session,
    game,
    tournament: updatedTournament,
    history,
    status: history.length >= level.rounds ? 'finished' : 'round-review',
  };
}

export function playExamMove(session, move, now = Date.now()) {
  if (!session || session.status !== 'playing') return { session };
  const result = applyMoveToGame(session.game, move, now);
  const nextSession = result.game !== session.game && result.game.result
    ? finalizeCurrentGame(session, result.game)
    : { ...session, game: result.game };
  return { ...result, session: nextSession };
}

export function tickExamClock(session, now = Date.now()) {
  if (!session || session.status !== 'playing' || session.game.result) return session;
  const game = tickGameClock(session.game, now);
  return game.result ? finalizeCurrentGame(session, game) : { ...session, game };
}

export function resignExamSession(session, now = Date.now()) {
  if (!session || session.status !== 'playing') return session;
  const game = {
    ...session.game,
    result: {
      type: 'resign',
      winner: session.game.playerColor === 'w' ? 'b' : 'w',
      reasonText: `${session.studentName || '学生'}认输，本局判负`,
    },
  };
  return finalizeCurrentGame(session, game);
}

export function offerDraw(session, now = Date.now(), rng = Math.random) {
  if (!session || session.status !== 'playing' || session.game.result) {
    return { session, accepted: false, message: '当前无法提和' };
  }
  if (session.game.turn !== session.game.playerColor) {
    return { session, accepted: false, message: '请在自己回合走棋后提和' };
  }
  const level = getLevel(session.levelId);
  const acceptProbability = 0.62 - level.band * 0.05 + Math.min(0.25, session.history.filter((r) => r.score === 0).length * 0.04);
  if (rng() < acceptProbability) {
    const game = agreeDraw(session.game, now);
    return {
      session: finalizeCurrentGame(session, game),
      accepted: true,
      message: '对手同意和棋，本局记 0.5 分',
    };
  }
  return { session, accepted: false, message: '对手思考后婉拒了提和，比赛继续' };
}

export function confirmPromotion(session) {
  if (!canConfirmPromotion(session)) {
    return { ok: false, session, error: '需完成全部规定轮次且达到升级分数线后才能确认升级' };
  }
  const level = getLevel(session.levelId);
  const promotedAt = Date.now();
  return {
    ok: true,
    nextGradeId: level.nextGradeId,
    record: {
      id: `promo-${session.id}`,
      examId: session.id,
      fromGradeId: level.id,
      fromGrade: level.grade,
      toGradeId: level.nextGradeId,
      toGrade: level.nextGrade,
      score: getExamScore(session),
      targetScore: level.targetScore,
      rounds: level.rounds,
      promotedAt,
    },
    session: { ...session, promotedAt },
  };
}
