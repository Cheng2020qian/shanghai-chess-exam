import { Chess } from 'chess.js';

export function splitPgnGames(text) {
  const lines = String(text || '').replace(/\r/g, '').split('\n');
  const chunks = [];
  let current = [];
  let hasMoves = false;

  const flush = () => {
    const value = current.join('\n').trim();
    if (value) chunks.push(value);
    current = [];
    hasMoves = false;
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('[') && hasMoves) flush();
    current.push(line);
    if (trimmed && !trimmed.startsWith('[') && !trimmed.startsWith('{')) hasMoves = true;
  }
  flush();
  return chunks;
}

function extractMoveAnnotations(chess, verbose, startFen) {
  const commentMap = new Map((chess.getComments?.() || []).map((item) => [item.fen, item.comment]));
  const replay = new Chess(startFen);
  const commentsByPly = {};
  verbose.forEach((move, index) => {
    replay.move(move.san);
    const comment = commentMap.get(replay.fen());
    if (comment) commentsByPly[index + 1] = comment;
  });
  return commentsByPly;
}

export function parsePgnCollection(text) {
  const chunks = splitPgnGames(text);
  const games = [];
  const errors = [];

  chunks.forEach((chunk, index) => {
    try {
      const chess = new Chess();
      chess.loadPgn(chunk);
      const headers = chess.getHeaders ? chess.getHeaders() : chess.header();
      const verbose = chess.history({ verbose: true });
      const startFen = headers.FEN || new Chess().fen();
      const sans = verbose.map((item) => item.san);
      games.push({
        id: `game-${index + 1}-${Math.abs(hashCode(chunk))}`,
        event: headers.Event || `棋谱 ${index + 1}`,
        white: headers.White || '白方',
        black: headers.Black || '黑方',
        result: headers.Result || '*',
        eco: headers.ECO || '',
        date: headers.Date || '',
        levelTag: headers.Level || '',
        puzzleCategory: headers.Category || '',
        puzzleId: headers.PuzzleId || '',
        puzzleRating: headers.PuzzleRating || '',
        notes: headers.Notes || headers.Annotation || '',
        initialFen: startFen,
        moves: sans,
        uciMoves: verbose.map((item) => `${item.from}${item.to}${item.promotion || ''}`),
        comments: extractMoveAnnotations(chess, verbose, startFen),
        pgn: chunk,
      });
    } catch (error) {
      errors.push(`第 ${index + 1} 盘棋谱解析失败：${error.message || '格式不合法'}`);
    }
  });

  return { games, errors };
}

function hashCode(value) {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = ((hash << 5) - hash + value.charCodeAt(i)) | 0;
  return hash;
}

export function getPositionAtPly(game, ply) {
  const chess = new Chess(game.initialFen);
  const verbose = [];
  const limit = Math.max(0, Math.min(ply, game.moves.length));
  for (let i = 0; i < limit; i += 1) {
    verbose.push(chess.move(game.moves[i]));
  }
  return {
    fen: chess.fen(),
    lastMove: verbose.length ? { from: verbose[verbose.length - 1].from, to: verbose[verbose.length - 1].to } : null,
    history: verbose,
  };
}

export function getOpeningBookMoves(games, uciMoves, maxBookPlies = 12) {
  const book = new Map();
  for (const game of games || []) {
    if (!game.uciMoves || uciMoves.length >= maxBookPlies || game.uciMoves.length <= uciMoves.length) continue;
    const prefixMatches = uciMoves.every((move, index) => game.uciMoves[index] === move);
    if (prefixMatches) {
      const next = game.uciMoves[uciMoves.length];
      book.set(next, (book.get(next) || 0) + 1);
    }
  }
  return [...book.entries()].map(([move, weight]) => ({ move, weight }));
}
