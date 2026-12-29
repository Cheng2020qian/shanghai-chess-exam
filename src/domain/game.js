import { Chess } from 'chess.js';

export function replayGame(initialFen, moves) {
  const chess = new Chess(initialFen);
  const verbose = [];
  for (const san of moves) {
    verbose.push(chess.move(san));
  }
  return { chess, verbose };
}

export function buildPgnFromGame(game) {
  const chess = new Chess(game.initialFen);
  for (const san of game.moves) chess.move(san);
  chess.setHeader('Event', `上海升级赛模拟 · 第${game.round}轮`);
  chess.setHeader('White', game.playerColor === 'w' ? (game.playerName || '学生') : game.opponentName);
  chess.setHeader('Black', game.playerColor === 'b' ? (game.playerName || '学生') : game.opponentName);
  const resultTag = game.result
    ? game.result.winner === 'w' ? '1-0' : game.result.winner === 'b' ? '0-1' : '1/2-1/2'
    : '*';
  chess.setHeader('Result', resultTag);
  chess.setHeader('WhiteTime', formatClockTag(game.whiteTimeMs));
  chess.setHeader('BlackTime', formatClockTag(game.blackTimeMs));
  return chess.pgn();
}

function formatClockTag(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`;
}

export function createGame({ pairing, playerId = 'student', playerName, opponentName, opponentRating, round, clockMs, initialFen }) {
  const fen = initialFen || new Chess().fen();
  const playerColor = pairing.whiteId === playerId ? 'w' : 'b';
  return {
    round,
    opponentId: playerColor === 'w' ? pairing.blackId : pairing.whiteId,
    opponentName,
    opponentRating,
    playerColor,
    initialFen: fen,
    moves: [],
    uciMoves: [],
    turn: fen.split(' ')[1] || 'w',
    whiteTimeMs: clockMs,
    blackTimeMs: clockMs,
    lastTickAt: null,
    result: null,
    playerName: playerName || '学生',
  };
}

export function scoreForColor(result, color) {
  if (!result) return 0;
  if (!result.winner) return 0.5;
  return result.winner === color ? 1 : 0;
}

export function tickGameClock(game, now) {
  if (game.result || !game.lastTickAt) {
    return game.lastTickAt === now ? game : { ...game, lastTickAt: game.result ? game.lastTickAt : now };
  }
  const delta = Math.max(0, now - game.lastTickAt);
  const key = game.turn === 'w' ? 'whiteTimeMs' : 'blackTimeMs';
  const remaining = game[key] - delta;
  const next = { ...game, [key]: Math.max(0, remaining), lastTickAt: now };
  if (remaining <= 0) {
    next.result = {
      type: 'timeout',
      winner: game.turn === 'w' ? 'b' : 'w',
      reasonText: game.turn === 'w' ? '白方超时判负' : '黑方超时判负',
    };
  }
  return next;
}

function evaluateBoardAfterMove(game, now, chess) {
  if (chess.isCheckmate()) {
    return {
      winner: chess.turn() === 'w' ? 'b' : 'w',
      reasonText: `将杀 · ${chess.turn() === 'w' ? '黑方' : '白方'}获胜`,
      type: 'checkmate',
    };
  }
  if (chess.isStalemate()) return { winner: null, reasonText: '逼和（无子可动）', type: 'draw' };
  if (chess.isInsufficientMaterial()) return { winner: null, reasonText: '子力不足和棋', type: 'draw' };
  if (chess.isThreefoldRepetition()) return { winner: null, reasonText: '三次重复局面和棋', type: 'draw' };
  if (chess.isDraw()) return { winner: null, reasonText: '五十步规则和棋', type: 'draw' };
  return null;
}

export function applyMoveToGame(game, move, now = Date.now()) {
  const current = tickGameClock(game, now);
  if (current.result) return { game: current, error: '本局已结束或超时' };
  const { chess } = replayGame(current.initialFen, current.moves);
  let applied;
  try {
    applied = chess.move(move);
  } catch {
    return { game: current, error: '这一步不符合国际象棋规则' };
  }
  const spentKey = current.turn === 'w' ? 'whiteTimeMs' : 'blackTimeMs';
  const next = {
    ...current,
    [spentKey]: Math.max(0, current[spentKey] - Math.max(0, now - (current.lastTickAt || now))),
    moves: [...current.moves, applied.san],
    uciMoves: [...current.uciMoves, `${applied.from}${applied.to}${applied.promotion || ''}`],
    turn: chess.turn(),
    lastTickAt: now,
  };
  const outcome = evaluateBoardAfterMove(next, now, chess);
  if (outcome) next.result = { ...outcome, type: outcome.type };
  return { game: next, move: applied };
}

export function resignGame(game, now = Date.now()) {
  const current = tickGameClock(game, now);
  if (current.result) return current;
  return {
    ...current,
    result: {
      type: 'resign',
      winner: game.turn === 'w' ? 'b' : 'w',
      reasonText: game.turn === 'w' ? '白方认输' : '黑方认输',
    },
  };
}

export function agreeDraw(game, now = Date.now()) {
  const current = tickGameClock(game, now);
  if (current.result) return current;
  return {
    ...current,
    result: { type: 'agreement', winner: null, reasonText: '双方协议和棋' },
  };
}

export function formatClock(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
