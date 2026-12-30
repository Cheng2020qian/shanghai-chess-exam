// 离线 AI 对手强度自对弈校准与胜率验收脚本（可复现）
// 用法：
//   node scripts/calibrate-opponents.mjs validate --games 12 --workers 12
// 说明：
// 1. 直接使用生产函数 src/engine/aiCalibration.js 的 getProfileForOpponent / buildCalibratedProfile 和
//    src/engine/moveSelector.js 的 pickHumanLikeMove，通过本地 Stockfish 子进程自对弈；
// 2. 对手池分数直接来自 src/domain/tournament.js 的 createTournament（与线上完全一致）；
// 3. 晋级概率由实测胜/和/负比例代入官方轮数与分数线做精确多项式分布计算（非官方统计承诺，仅作模型参考）。

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { LEVELS, getLevel } from '../src/domain/levels.js';
import { createTournament, STUDENT_ID } from '../src/domain/tournament.js';
import { buildCalibratedProfile, getProfileForOpponent, CALIBRATION_META, TARGET_ELO_MIN, TARGET_ELO_MAX } from '../src/engine/aiCalibration.js';
import { pickHumanLikeMove } from '../src/engine/moveSelector.js';

const require = createRequire(import.meta.url);
const { Chess } = require('chess.js');

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 精确多项式 DP：在单局胜率为 w、和棋率为 d（负率 1-w-d）时，打满 rounds 轮总分 >= target 的概率
export function passProbability(rounds, target, w, d) {
  const l = Math.max(0, 1 - w - d);
  let dist = new Map([[0, 1]]);
  for (let r = 0; r < rounds; r++) {
    const next = new Map();
    for (const [score, p] of dist.entries()) {
      for (const [delta, prob] of [[1, w], [0.5, d], [0, l]]) {
        if (prob <= 0) continue;
        const key = Math.round((score + delta) * 2) / 2;
        next.set(key, (next.get(key) || 0) + p * prob);
      }
    }
    dist = next;
  }
  let sum = 0;
  for (const [score, p] of dist.entries()) if (score >= target - 1e-9) sum += p;
  return sum;
}

class SfWorker {
  constructor(id, binDir) {
    this.id = id;
    this.proc = spawn(process.execPath, [path.join(binDir, 'calib-stockfish.js')], { stdio: ['pipe', 'pipe', 'ignore'] });
    this.buf = '';
    this.lines = [];
    this.proc.stdout.on('data', (d) => {
      this.buf += d.toString();
      const parts = this.buf.split(/\r?\n/);
      this.buf = parts.pop();
      for (const line of parts) if (line.trim()) this.lines.push(line.trim());
    });
    this.cfgKey = '';
  }

  send(cmd) { this.proc.stdin.write(cmd + '\n'); }

  async init() {
    this.send('uci');
    await this.waitFor((l) => l.includes('uciok'));
    this.send('setoption name Hash value 16');
    this.send('setoption name Ponder value false');
    this.send('isready');
    await this.waitFor((l) => l.includes('readyok'));
  }

  waitFor(pred, timeoutMs = 30000) {
    return new Promise((resolve, reject) => {
      const t0 = Date.now();
      const tick = () => {
        const idx = this.lines.findIndex(pred);
        if (idx >= 0) return resolve(this.lines.splice(0, idx + 1));
        if (Date.now() - t0 > timeoutMs) {
          this.send('stop');
          return reject(new Error('Stockfish timeout: ' + this.lines.slice(-4).join(' | ')));
        }
        setTimeout(tick, 3);
      };
      tick();
    });
  }

  async search(profile, uciMoves) {
    const multiPv = profile.multiPv || 10;
    const key = `${profile.skill}|${multiPv}`;
    if (this.cfgKey !== key) {
      this.send('setoption name UCI_LimitStrength value false');
      this.send(`setoption name Skill Level value ${profile.skill ?? 20}`);
      this.send(`setoption name MultiPV value ${multiPv}`);
      this.cfgKey = key;
    }
    if (!uciMoves.length) this.send('ucinewgame');
    this.send(`position startpos${uciMoves.length ? ' moves ' + uciMoves.join(' ') : ''}`);
    this.send(`go depth ${profile.depth} movetime ${profile.moveTimeMs || 500}`);
    const out = await this.waitFor((l) => l.startsWith('bestmove'));
    const map = new Map();
    for (const line of out) {
      if (!line.startsWith('info ') || !line.includes(' pv ')) continue;
      const mp = line.match(/\bmultipv (\d+)/);
      const pv = line.match(/\bpv (\S+)/);
      const sc = line.match(/\bscore (cp|mate) (-?\d+)/);
      const dm = line.match(/\bdepth (\d+)/);
      if (!mp || !pv) continue;
      const idx = Number(mp[1]);
      const depth = dm ? Number(dm[1]) : 0;
      if (!map.has(idx) || depth >= map.get(idx).depth) {
        map.set(idx, {
          move: pv[1],
          cp: sc?.[1] === 'cp' ? Number(sc[2]) : undefined,
          mate: sc?.[1] === 'mate' ? Number(sc[2]) : undefined,
          depth,
        });
      }
    }
    const best = out[out.length - 1].split(/\s+/)[1];
    const list = [...map.entries()].sort((a, b) => a[0] - b[0]).map((e) => e[1]).filter((c) => c.move !== '(none)');
    if (best && best !== '(none)' && !list.some((c) => c.move === best)) list.unshift({ move: best, cp: 0, depth: 0 });
    return list;
  }

  close() { try { this.send('quit'); this.proc.kill(); } catch {} }
}

class WorkerPool {
  constructor(size, binDir) {
    this.workers = Array.from({ length: size }, (_, i) => new SfWorker(i, binDir));
    this.free = [...this.workers];
    this.waiters = [];
  }
  async init() { await Promise.all(this.workers.map((w) => w.init())); }
  acquirePair() {
    if (this.free.length >= 2) return Promise.resolve(this.free.splice(0, 2));
    return new Promise((r) => this.waiters.push(r));
  }
  releasePair(a, b) {
    while (this.free.length >= 2 && this.waiters.length) {
      const [x, y] = this.free.splice(0, 2);
      this.waiters.shift()([x, y]);
    }
    const next = this.waiters.shift();
    if (next) next([a, b]); else this.free.push(a, b);
  }
  close() { this.workers.forEach((w) => w.close()); }
}

async function chooseStudentMove(worker, profile, uciMoves, chess, rng) {
  const cands = await worker.search(profile, uciMoves);
  const uci = pickHumanLikeMove(cands, profile, rng) || (cands[0] && cands[0].move);
  if (!uci) throw new Error('No move returned by Stockfish');
  const m = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
  if (!m) throw new Error('Illegal Stockfish move ' + uci);
  return m;
}

export async function runValidation({ gamesPerCell = 12, workers = 12, levelFilter = null, onProgress = null } = {}) {
  // 把 ESM 版 stockfish JS 复制为 .cjs 及同名 .wasm 到临时目录，确保 Node 子进程按 CJS 加载
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'chase-me-sf-calib-'));
  fs.copyFileSync('public/engine/stockfish-19-lite-single.js', path.join(tmpDir, 'calib-stockfish.js'));
  // CJS 分支按文件名拼接 wasm：basename(__filename, '.js') + '.wasm'
  fs.copyFileSync('public/engine/stockfish-19-lite-single.wasm', path.join(tmpDir, 'calib-stockfish.wasm'));

  const pool = new WorkerPool(workers, tmpDir);
  await pool.init();

  const levels = levelFilter ? LEVELS.filter((l) => l.id === levelFilter) : LEVELS;
  const cells = [];
  for (const level of levels) {
    const t = createTournament(level.id, mulberry32(20270000 + level.band * 977));
    const oppRatings = t.players.filter((p) => p.id !== STUDENT_ID).map((p) => p.rating);
    for (const tier of [
      { key: 'weak', label: '略低于平均线（-100分）', delta: -100 },
      { key: 'avg', label: '同级平均线（0分）', delta: 0 },
      { key: 'solid', label: '扎实达标（+90分）', delta: 90 },
    ]) {
      cells.push({ level, tier, oppRatings });
    }
  }

  const tasks = [];
  for (const cell of cells) {
    for (let g = 0; g < gamesPerCell; g++) {
      tasks.push({ cell, gameIndex: g });
    }
  }

  let done = 0;
  await Promise.all(tasks.map(({ cell, gameIndex }) => (async () => {
    const { level, tier, oppRatings } = cell;
    const studentElo = Math.max(TARGET_ELO_MIN, Math.min(TARGET_ELO_MAX, level.opponentRating + tier.delta));
    const studentProfile = { ...buildCalibratedProfile(studentElo), bookChance: 0 };
    const oppRating = oppRatings[gameIndex % oppRatings.length];
    const oppProfile = getProfileForOpponent(level, oppRating);

    const studentIsWhite = gameIndex % 2 === 0;
    const [wWorker, bWorker] = await pool.acquirePair();
    const rng = mulberry32(900000 + level.band * 10000 + Math.round(tier.delta + 500) * 31 + gameIndex * 7919);
    const chess = new Chess();
    const uciMoves = [];
    try {
      // 开局前 4 步从常规非吃子着法中随机，增加对局多样性（双方均一致）
      for (let i = 0; i < 4; i++) {
        const quiet = chess.moves({ verbose: true }).filter((m) => !m.captured);
        if (!quiet.length) break;
        const m = chess.move(quiet[Math.floor(rng() * quiet.length)]);
        uciMoves.push(m.from + m.to + (m.promotion || ''));
      }
      let pliesLimit = 130;
      while (!chess.isGameOver() && chess.history().length < pliesLimit) {
        const studentTurn = (chess.turn() === 'w') === studentIsWhite;
        const profile = studentTurn ? studentProfile : oppProfile;
        const worker = chess.turn() === 'w' ? wWorker : bWorker;
        const cands = await worker.search(profile, uciMoves);
        const uci = pickHumanLikeMove(cands, profile, rng) || (cands[0] && cands[0].move);
        const move = uci && chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
        if (!move) throw new Error(`Invalid move ${uci} at fen ${chess.fen()}`);
        uciMoves.push(move.from + move.to + (move.promotion || ''));
      }
      let studentScore = 0.5;
      if (chess.isCheckmate()) {
        const whiteWon = chess.turn() === 'b';
        studentScore = whiteWon === studentIsWhite ? 1 : 0;
      }
      cell.results = cell.results || [];
      cell.results.push(studentScore);
    } finally {
      pool.releasePair(wWorker, bWorker);
    }
    done++;
    if (onProgress) onProgress(done, tasks.length);
    else if (done % 30 === 0) console.log(`[calib] 已完成 ${done}/${tasks.length} 盘`);
  })()));

  pool.close();
  try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}

  const summary = cells.map((cell) => {
    const n = cell.results.length;
    const wins = cell.results.filter((s) => s === 1).length;
    const draws = cell.results.filter((s) => s === 0.5).length;
    const losses = cell.results.filter((s) => s === 0).length;
    const w = wins / n;
    const d = draws / n;
    const scoreRate = (wins + draws * 0.5) / n;
    const passRate = passProbability(cell.level.rounds, cell.level.targetScore, w, d);
    return {
      levelId: cell.level.id,
      path: `${cell.level.grade}→${cell.level.nextGrade}`,
      rounds: cell.level.rounds,
      targetScore: cell.level.targetScore,
      poolRefRange: cell.level.aiRangeLabel,
      tier: cell.tier.key,
      tierLabel: cell.tier.label,
      games: n,
      winDrawLoss: `${wins}/${draws}/${losses}`,
      scoreRate: Number(scoreRate.toFixed(3)),
      passRate: Number(passRate.toFixed(3)),
    };
  });

  return { meta: { ...CALIBRATION_META, gamesPerCell, workers }, summary };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const args = process.argv.slice(2);
  const getArg = (name, fallback) => {
    const idx = args.indexOf(name);
    return idx >= 0 && args[idx + 1] ? Number(args[idx + 1]) : fallback;
  };
  const levelArg = args.includes('--level') ? args[args.indexOf('--level') + 1] : null;
  const games = getArg('--games', 12);
  const workers = getArg('--workers', 12);
  const t0 = Date.now();
  const report = await runValidation({ gamesPerCell: games, workers, levelFilter: levelArg });
  console.log(`\n自对弈标定参数验收完成，用时 ${((Date.now() - t0) / 1000).toFixed(1)}s；刻度锚点：${report.meta.anchorNote}\n`);
  console.log('| 报考路径 | 对手池参考范围 | 考生相对水平 | 实测胜/和/负 | 平均得分率 | 规程线估算晋级率 |');
  console.log('| --- | --- | --- | --- | --- | --- |');
  for (const r of report.summary) {
    console.log(`| ${r.path} | ${r.poolRefRange} | ${r.tierLabel} | ${r.winDrawLoss} | ${(r.scoreRate * 100).toFixed(1)}% | ${(r.passRate * 100).toFixed(1)}% |`);
  }
  fs.writeFileSync(path.join(os.tmpdir(), 'chase-me-calibration-report.json'), JSON.stringify(report, null, 2));
}
