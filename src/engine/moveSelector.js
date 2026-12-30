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
  const floor = -Math.abs(profile.maxDropCp || 2500);
  const weights = legalCandidates.map((candidate) => {
    const delta = Math.max(floor, normalizeScore(candidate) - bestScore);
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

// 人类失误混合模型：大多数时候走评估最优着；按 slipRate 触发“漏算失误”，
// 从候选池里挑选损失在 [minLossCp, maxLossCp] 内的着法（对应丢兵/漏牵制/漏击双等常见失误，而非随手乱走），损失越小越常被选中。
export function pickHumanLikeMove(candidates, profile, rng = Math.random) {
  const list = (candidates || []).filter((c) => c && c.move);
  if (!list.length) return null;
  const bestScore = Math.max(...list.map(normalizeScore));
  const scored = list.map((c) => ({ move: c.move, loss: Math.max(0, bestScore - normalizeScore(c)) }));
  const best = scored.reduce((min, item) => (item.loss < min.loss ? item : min), scored[0]).move;

  const slipRate = Number.isFinite(profile.slipRate) ? profile.slipRate : 0;
  if (rng() >= slipRate) return best;

  const minLoss = Number.isFinite(profile.minLossCp) ? profile.minLossCp : 80;
  const maxLoss = Number.isFinite(profile.maxLossCp) ? profile.maxLossCp : 520;
  let pool = scored.filter((s) => s.loss >= minLoss && s.loss <= maxLoss);
  if (!pool.length) pool = scored.filter((s) => s.loss >= minLoss);
  if (!pool.length) return best;

  const weights = pool.map((s) => 1 / (1 + s.loss / 140));
  const total = weights.reduce((sum, w) => sum + w, 0);
  let cursor = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    cursor -= weights[i];
    if (cursor <= 0) return pool[i].move;
  }
  return pool[pool.length - 1].move;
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
