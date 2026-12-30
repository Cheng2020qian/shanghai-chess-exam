import { chooseFallbackMove, pickCandidateMove, pickHumanLikeMove } from './moveSelector.js';
import { getProfileForOpponent } from './aiCalibration.js';
import { Chess } from 'chess.js';

export { getProfileForOpponent };

class StockfishClient {
  constructor() {
    this.worker = null;
    this.readyPromise = null;
    this.listeners = new Set();
    this.queue = Promise.resolve();
  }

  ensureWorker() {
    if (this.worker) return;
    const base = import.meta.env.BASE_URL || './';
    const url = new URL(`${base}engine/stockfish-19-lite-single.js`, document.baseURI).href;
    this.worker = new Worker(url);
    this.worker.onmessage = (event) => {
      const text = String(typeof event.data === 'string' ? event.data : event.data?.data || '');
      for (const listener of this.listeners) listener(text);
    };
    this.worker.onerror = () => {
      this.resetWorker();
    };
  }

  resetWorker() {
    if (this.worker) {
      try { this.worker.terminate(); } catch { /* 已退出 */ }
    }
    this.worker = null;
    this.readyPromise = null;
    this.listeners.clear();
  }

  init() {
    if (this.readyPromise) return this.readyPromise;
    this.ensureWorker();
    this.readyPromise = new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.listeners.delete(onLine);
        reject(new Error('引擎初始化超时'));
      }, 15000);
      const onLine = (line) => {
        if (line.includes('uciok')) {
          clearTimeout(timer);
          this.listeners.delete(onLine);
          this.worker?.postMessage('setoption name Hash value 16');
          resolve(true);
        }
      };
      this.listeners.add(onLine);
      this.worker.postMessage('uci');
    }).catch((error) => {
      this.readyPromise = null;
      throw error;
    });
    return this.readyPromise;
  }

  search({ initialFen, uciMoves, profile }) {
    const task = async () => {
      try {
        await this.init();
      } catch {
        return null;
      }
      return new Promise((resolve) => {
        const candidates = new Map();
        let settled = false;
        const finish = (value) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          this.listeners.delete(onLine);
          resolve(value);
        };
        const timer = setTimeout(() => {
          this.resetWorker();
          finish(null);
        }, profile.moveTimeMs + 6000);

        const onLine = (line) => {
          if (line.startsWith('info ') && line.includes(' pv ')) {
            const multipvMatch = line.match(/\bmultipv (\d+)/);
            const scoreMatch = line.match(/\bscore (cp|mate) (-?\d+)/);
            const pvMatch = line.match(/\bpv (\S+)/);
            const depthMatch = line.match(/\bdepth (\d+)/);
            if (multipvMatch && pvMatch) {
              const index = Number(multipvMatch[1]);
              const depth = depthMatch ? Number(depthMatch[1]) : 0;
              const prev = candidates.get(index);
              if (!prev || depth >= prev.depth) {
                candidates.set(index, {
                  move: pvMatch[1],
                  cp: scoreMatch?.[1] === 'cp' ? Number(scoreMatch[2]) : undefined,
                  mate: scoreMatch?.[1] === 'mate' ? Number(scoreMatch[2]) : undefined,
                  depth,
                });
              }
            }
          }
          if (line.startsWith('bestmove')) {
            const match = line.match(/^bestmove (\S+)/);
            const sorted = [...candidates.entries()]
              .sort((a, b) => a[0] - b[0])
              .map((entry) => entry[1])
              .filter((item) => item.move !== '(none)');
            if (match && match[1] !== '(none)' && !sorted.some((item) => item.move === match[1])) {
              sorted.unshift({ move: match[1], cp: 0, depth: 0 });
            }
            finish({ bestmove: match?.[1] || null, candidates: sorted });
          }
        };

        this.listeners.add(onLine);
        const send = (command) => this.worker?.postMessage(command);
        send('setoption name UCI_LimitStrength value false');
        send(`setoption name Skill Level value ${profile.skill}`);
        send(`setoption name MultiPV value ${profile.multiPv}`);
        if (!uciMoves?.length) send('ucinewgame');
        const positionPrefix = initialFen && initialFen !== new Chess().fen()
          ? `position fen ${initialFen}`
          : 'position startpos';
        const movesPart = uciMoves?.length ? ` moves ${uciMoves.join(' ')}` : '';
        send(`${positionPrefix}${movesPart}`);
        send(`go depth ${profile.depth} movetime ${profile.moveTimeMs}`);
      });
    };

    const resultPromise = this.queue.then(task, task);
    this.queue = resultPromise.catch(() => null);
    return resultPromise;
  }
}

const client = new StockfishClient();

// 预热引擎 worker 与 wasm，避免开局第一步才懒加载产生网络/编译等待（只设 Hash，不影响每步下发 profile）
export function preloadEngine() {
  return client.init().catch(() => null);
}

export async function chooseEngineMove({ initialFen, uciMoves, fen, profile, bookMoves = [], rng = Math.random }) {
  const chess = new Chess(fen);
  const allMoves = chess.moves({ verbose: true }).map((m) => `${m.from}${m.to}${m.promotion || ''}`);
  if (!allMoves.length) return { move: null, source: 'none' };

  const result = await client.search({ initialFen, uciMoves, profile });
  if (result && (result.bestmove || result.candidates.length)) {
    const humanMove = pickHumanLikeMove(result.candidates, profile, rng) || result.bestmove;
    const move = pickCandidateMove({
      candidates: humanMove ? [{ move: humanMove, cp: 0 }] : [],
      allMoves,
      bookMoves,
      profile: { bookChance: profile.bookChance || 0, blunderRate: 0, multiPv: 1, temperatureCp: 0 },
      rng,
    });
    if (move) {
      return { move, source: move !== result.bestmove ? 'human-model' : 'stockfish' };
    }
  }

  const fallback = chooseFallbackMove({
    fen,
    profile: { ...profile, multiPv: 3, blunderRate: 0.12 },
    rng,
    bookMoves,
  });
  return { move: fallback, source: 'fallback' };
}
