import { Chess } from 'chess.js';

function normalizeScore(candidate) {
  if (typeof candidate.mate === 'number') {
    return candidate.mate >= 0 ? 30000 - candidate.mate * 200 : -30000 - candidate.mate * 200;
  }
  return Number.isFinite(candidate.cp) ? candidate.cp : 0;
}

export function pickCandidateMove({ candidates, allMoves, bookMoves = [], profile, rng = Math.random }) {
  if (!allMoves.length) return null;
  const legal = new Set(allMoves);
  const legalCandidates = (candidates || []).filter((item) => item && legal.has(item.move));
  const bestMove = legalCandidates[0]?.move || null;

  if (bookMoves.length && rng() < profile.bookChance) {
    const pool = bookMoves.filter((item) => legal.has(item.move));
    if (pool.length) {
      const total = pool.reduce((sum, item) => sum + item.weight, 0);
      let cursor = rng() * total;
      for (const item of pool) {
        cursor -= item.weight;
        if (cursor <= 0) return item.move;
      }
      return pool[0].move;
    }
  }

  if (rng() < profile.blunderRate && allMoves.length > 2) {
    const excluded = new Set(legalCandidates.slice(0, 2).map((item) => item.move));
    const weakerPool = allMoves.filter((move) => !excluded.has(move));
    const pool = weakerPool.length ? weakerPool : allMoves;
    return pool[Math.floor(rng() * pool.length)];
  }

  if (!legalCandidates.length) return allMoves[Math.floor(rng() * allMoves.length)];
  if (profile.multiPv <= 1 || !profile.temperatureCp) return bestMove;

  const bestScore = Math.max(...legalCandidates.map(normalizeScore));
  const weights = legalCandidates.map((candidate) => {
    const delta = Math.max(-2500, normalizeScore(candidate) - bestScore);
    return Math.exp(delta / profile.temperatureCp);
  });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let cursor = rng() * total;
  for (let i = 0; i < legalCandidates.length; i += 1) {
    cursor -= weights[i];
    if (cursor <= 0) return legalCandidates[i].move;
  }
  return bestMove;
}

const PIECE_VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

export function chooseFallbackMove({ fen, profile, rng = Math.random, bookMoves = [] }) {
  const chess = new Chess(fen);
  const moves = chess.moves({ verbose: true });
  if (!moves.length) return null;
  const uciList = moves.map((m) => `${m.from}${m.to}${m.promotion || ''}`);
  const aiColor = chess.turn();

  const scored = moves.map((move) => {
    chess.move(move);
    let score = 0;
    const board = chess.board();
    for (let r = 0; r < 8; r += 1) {
      for (let f = 0; f < 8; f += 1) {
        const piece = board[r][f];
        if (!piece) continue;
        const centerBonus = (3.5 - Math.abs(f - 3.5)) * 4 + (3.5 - Math.abs(r - 3.5)) * 4;
        const value = PIECE_VALUE[piece.type] + centerBonus;
        score += piece.color === aiColor ? value : -value;
      }
    }
    if (chess.isCheckmate()) score = aiColor === chess.turn() ? -100000 : 100000;
    chess.undo();
    const uci = `${move.from}${move.to}${move.promotion || ''}`;
    return { move: uci, cp: score + (rng() - 0.5) * 12 };
  });
  scored.sort((a, b) => b.cp - a.cp);

  return pickCandidateMove({
    candidates: scored.slice(0, profile.multiPv),
    allMoves: uciList,
    bookMoves,
    profile,
    rng,
  });
}
