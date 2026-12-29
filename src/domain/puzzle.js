import { Chess } from 'chess.js';

export function puzzleFromGame(game, { idPrefix = 'pz', source = 'repo', fallbackCategory = '杀王练习', index = 0 } = {}) {
  if (!game || !Array.isArray(game.uciMoves) || game.uciMoves.length === 0) return null;
  let chess;
  try {
    chess = new Chess(game.initialFen);
  } catch {
    return null;
  }
  return {
    id: `${idPrefix}-${game.puzzleId || game.id || index}`,
    title: game.event || `解题练习 ${index + 1}`,
    category: game.puzzleCategory || game.levelTag || fallbackCategory,
    levelTag: game.levelTag || '',
    rating: Number(game.puzzleRating) || null,
    initialFen: game.initialFen,
    uciMoves: [...game.uciMoves],
    sans: [...game.moves],
    comments: game.comments || {},
    notes: game.notes || '',
    solverColor: chess.turn(),
    pgn: game.pgn || '',
    source,
  };
}

export function gamesToPuzzles(games, opts = {}) {
  return (games || [])
    .map((game, index) => puzzleFromGame(game, { ...opts, index }))
    .filter(Boolean);
}

export function uciToMove(uci) {
  return {
    from: uci.slice(0, 2),
    to: uci.slice(2, 4),
    ...(uci.length > 4 ? { promotion: uci.slice(4, 5) } : {}),
  };
}

export function moveToUci(move) {
  return `${move.from}${move.to}${move.promotion || ''}`;
}

export function getPuzzlePosition(puzzle, ply) {
  const chess = new Chess(puzzle.initialFen);
  const lastIndex = Math.min(Math.max(0, ply), puzzle.uciMoves.length);
  let lastMove = null;
  for (let i = 0; i < lastIndex; i += 1) {
    const applied = chess.move(uciToMove(puzzle.uciMoves[i]));
    lastMove = { from: applied.from, to: applied.to };
  }
  return {
    chess,
    fen: chess.fen(),
    lastMove,
    playedSans: puzzle.uciMoves.slice(0, lastIndex).map((uci, i) => puzzle.sans?.[i] || uci),
    isCheck: chess.isCheck(),
    isMate: chess.isCheckmate(),
  };
}

export function evaluatePuzzleMove(puzzle, ply, move) {
  const position = getPuzzlePosition(puzzle, ply);
  if (ply % 2 !== 0 || ply >= puzzle.uciMoves.length) {
    return { correct: false, error: '还没轮到你走棋', position };
  }
  const chess = position.chess;
  let applied;
  try {
    applied = chess.move({ from: move.from, to: move.to, ...(move.promotion ? { promotion: move.promotion } : {}) });
  } catch {
    return { correct: false, error: '这一步不符合国际象棋规则', position };
  }
  // 一步解题允许另一种合法杀法（蓝宝书式一步杀惯例）
  const isAlternativeMate = puzzle.uciMoves.length === 1 && chess.isCheckmate();
  if (moveToUci(applied) !== puzzle.uciMoves[ply] && !isAlternativeMate) {
    return { correct: false, error: '这步不是最佳着法，再比较一下其它候选着法的变化。', position };
  }
  const nextPly = ply + 1;
  const solved = nextPly >= puzzle.uciMoves.length;
  return { correct: true, nextPly, solved, position: getPuzzlePosition(puzzle, nextPly) };
}

export function applyPuzzleSolutionStep(puzzle, ply) {
  if (ply < 0 || ply >= puzzle.uciMoves.length) {
    return { nextPly: ply, solved: ply >= puzzle.uciMoves.length, position: getPuzzlePosition(puzzle, ply) };
  }
  const nextPly = ply + 1;
  return {
    nextPly,
    solved: nextPly >= puzzle.uciMoves.length,
    position: getPuzzlePosition(puzzle, nextPly),
  };
}
