import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../public/puzzles');
fs.mkdirSync(outDir, { recursive: true });

// 强制连将求解器：返回能将死所有防守的完整主变（含对方最强防守着法），找不到返回 null
function findForcedMate(chess, pliesLeft, solverColor, memo = new Map(), checksOnly = false) {
  if (chess.isCheckmate() || chess.isDraw() || pliesLeft <= 0) return null;
  const key = `${chess.fen()}|${pliesLeft}|${checksOnly}`;
  if (memo.has(key)) return memo.get(key);

  let moves = chess.moves({ verbose: true });
  moves.sort((a, b) => (b.san.includes('+') ? 1 : 0) - (a.san.includes('+') ? 1 : 0));
  if (checksOnly && chess.turn() === solverColor && pliesLeft > 1) {
    moves = moves.filter((m) => m.san.includes('+'));
  }

  const isSolverTurn = chess.turn() === solverColor;
  let result = null;

  if (isSolverTurn) {
    for (const m of moves) {
      chess.move(m);
      if (chess.isCheckmate()) {
        chess.undo();
        memo.set(key, [m.san]);
        return [m.san];
      }
      const rest = findForcedMate(chess, pliesLeft - 1, solverColor, memo, checksOnly);
      chess.undo();
      if (rest) { result = [m.san, ...rest]; break; }
    }
  } else {
    let longest = [];
    for (const m of moves) {
      chess.move(m);
      const rest = chess.isCheckmate() ? null : findForcedMate(chess, pliesLeft - 1, solverColor, memo, checksOnly);
      chess.undo();
      if (rest === null) { memo.set(key, null); return null; }
      if (rest.length + 1 > longest.length) longest = [m.san, ...rest];
    }
    result = longest;
  }

  memo.set(key, result);
  return result;
}

// 简单确定性随机数，便于复现题库
let seed = 20261229;
function rng() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

const PIECE_VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
function materialBalance(chess, color) {
  const board = chess.board().flat();
  return board.reduce((sum, p) => sum + (p && p.color === color ? PIECE_VAL[p.type] : p ? -PIECE_VAL[p.type] : 0), 0);
}

function randomPosition(maxDepth, avoidFens) {
  const chess = new Chess();
  const depth = 12 + Math.floor(rng() * (maxDepth - 12));
  for (let i = 0; i < depth; i += 1) {
    const moves = chess.moves({ verbose: true });
    if (!moves.length) return null;
    // 偏向吃子与将军，更快产生战术节点
    const weighted = [];
    for (const m of moves) {
      const w = (m.captured ? 4 : 1) + (m.san.includes('+') ? 3 : 0);
      for (let k = 0; k < w; k += 1) weighted.push(m);
    }
    chess.move(weighted[Math.floor(rng() * weighted.length)]);
  }
  const fen = chess.fen();
  if (avoidFens.has(fen) || chess.isGameOver()) return null;
  return chess;
}

const picked = { 1: [], 3: [], 5: [] };
const seenFens = new Set();
const manualSeeds = [
  { setup: ['e4', 'e5', 'Bc4', 'Nc6', 'Qh5', 'Nf6'], title: '学者将杀 · 对准 f7 弱点', note: '最常见的开局杀法：白后与象同时指向 f7 格。', hint: '观察 f7 格：哪两个白棋子正在瞄准它？' },
  { setup: ['e4', 'e5', 'Nf3', 'd6', 'Bc4', 'Bg4', 'Nc3', 'g6', 'Nxe5', 'Bxd1', 'Bxf7+', 'Ke7'], title: '莱加尔陷阱 · 轻子连杀', note: '著名的弃后陷阱收尾，不看后也能将死黑王。', hint: '白后已被吃掉，想想哪匹马能跳到 d5 形成绝杀。' },
  { setup: ['f3', 'e5', 'g4'], title: '愚人将杀 · 黑方速胜', note: '白方王翼兵阵过早松动，斜线直接敞开。', hint: '白王在 e1，h4 斜线没有遮挡。' },
  { setup: ['e4', 'e5', 'Nf3', 'd6', 'd4', 'Bg4', 'dxe5', 'Bxf3', 'Qxf3', 'dxe5', 'Bc4', 'Nf6', 'Qb3', 'Qe7', 'Nc3', 'c6', 'Bg5', 'b5', 'Nxb5', 'cxb5', 'Bxb5+', 'Nbd7', 'O-O-O', 'Rd8', 'Rxd7', 'Rxd7', 'Rd1', 'Qe6', 'Bxd7+', 'Nxd7'], title: '歌剧院对局 · 莫菲收官', note: '1858 年经典名局的最终一击：弃后引离，车走底线。', hint: '先把后送到 b8 逼黑方唯一一手吃后。' },
  { setup: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Nd4', 'Nxe5', 'Qg5', 'Nxf7', 'Qxg2', 'Rf1', 'Qxe4+', 'Be2'], title: '反击开局陷阱 · 黑方收官', note: '白方贪吃 f7 兵导致底线与王翼崩溃。', hint: '白王被自己的象堵住，观察 f3 格。' },
];

for (const item of manualSeeds) {
  const c = new Chess();
  item.setup.forEach((m) => c.move(m));
  const fen = c.fen();
  const line = findForcedMate(new Chess(fen), 1, c.turn(), new Map(), false);
  if (line && line.length === 1) {
    seenFens.add(fen);
    picked[1].push({ fen, line, solverColor: c.turn(), title: item.title, note: item.note, firstHint: item.hint });
  }
}

// 歌剧院对局两步杀（单独验证强制主变）
{
  const c = new Chess();
  ['e4','e5','Nf3','d6','d4','Bg4','dxe5','Bxf3','Qxf3','dxe5','Bc4','Nf6','Qb3','Qe7','Nc3','c6','Bg5','b5','Nxb5','cxb5','Bxb5+','Nbd7','O-O-O','Rd8','Rxd7','Rxd7','Rd1','Qe6','Bxd7+','Nxd7'].forEach((m) => c.move(m));
  const line = findForcedMate(new Chess(c.fen()), 3, c.turn(), new Map(), false);
  if (line && line.length === 3) {
    seenFens.add(c.fen());
    picked[3].unshift({ fen: c.fen(), line, solverColor: c.turn(), title: '歌剧院对局 · 莫菲收官', note: '弃后引离黑马，车沉底线绝杀。', firstHint: '先把后送到 b8 逼黑方唯一一手吃后。' });
  }
}

// 从战术型局面中采样两步杀与三步杀
let attempts = 0;
while ((picked[3].length < 5 || picked[5].length < 3 || picked[1].length < 6) && attempts < 3000) {
  attempts += 1;
  const chess = randomPosition(44, seenFens);
  if (!cheeseInvalid(chess)) {
    const turn = chess.turn();
    if (materialBalance(chess, turn) < 1) continue;
    const fen = chess.fen();
    if (picked[1].length < 6) {
      const l1 = findForcedMate(new Chess(fen), 1, turn, new Map(), true);
      if (l1 && l1.length === 1) {
        seenFens.add(fen);
        picked[1].push({ fen, line: l1, solverColor: turn, title: null, note: '抓住对方王翼防线松动的机会，用最小代价完成一步将杀。', firstHint: '这一步直接是将杀，观察对方王周围的封锁子力。' });
        continue;
      }
    }
    if (picked[3].length < 5) {
      const l3 = findForcedMate(new Chess(fen), 3, turn, new Map(), true);
      if (l3 && l3.length === 3) {
        seenFens.add(fen);
        picked[3].push({ fen, line: l3, solverColor: turn, title: null, note: '先将军逼迫王走到预设位置，再用第二步完成将杀。', firstHint: '第一步是带“+”的先手将军，把黑/白王赶到预定位置。' });
        continue;
      }
    }
    if (picked[5].length < 3) {
      const l5 = findForcedMate(new Chess(fen), 5, turn, new Map(), true);
      if (l5 && l5.length === 5) {
        seenFens.add(fen);
        picked[5].push({ fen, line: l5, solverColor: turn, title: null, note: '连续三步先手将军，逐步压缩王的逃生空间。', firstHint: '连续三步都要保持先手将军，从逼迫对方王移动的那一手开始。' });
      }
    }
  }
}

function cheeseInvalid(c) { return !c; }

const CAT_NAME = { 1: '一步杀', 3: '两步杀', 5: '三步杀' };
let serial = 0;
function enrich(item, idx) {
  serial += 1;
  const sideLabel = item.solverColor === 'w' ? '白方' : '黑方';
  const title = item.title || `${sideLabel}连将练习 · 第 ${idx + 1} 题`;
  // 为每一步生成有信息量的中文提示/讲解
  const chess = new Chess(item.fen);
  const comments = {};
  item.line.forEach((san, i) => {
    const m = chess.move(san);
    if (i === 0) comments[1] = item.firstHint;
    else if (i === item.line.length - 1) comments[i + 1] = `关键一击：${san} 完成将杀！${item.note}`;
    else if (m.san.includes('+')) comments[i + 1] = `继续先手将军（${san}），不让对方王有喘息之机。`;
    else comments[i + 1] = `对手被迫应对：${san}。`;
  });
  return {
    title,
    fen: item.fen,
    line: item.line,
    solverColor: item.solverColor,
    category: CAT_NAME[item.line.length],
    level: item.line.length === 1 ? '无级–7级' : item.line.length === 3 ? '8级–4级' : '5级–2级',
    notes: item.note,
    comments,
  };
}

const p1 = picked[1].map(enrich);
const p3 = picked[3].map(enrich);
const p5 = picked[5].map(enrich);

const collections = [
  {
    id: 'mate-basics',
    title: '一步杀与两步杀基础库',
    file: 'mate-basics.pgn',
    category: '一步杀',
    description: '先练熟一眼看穿将杀的眼力，适合无级到 5 级热身。',
    puzzles: [...p1, ...p3.filter((_, i) => i < 4)],
  },
  {
    id: 'mate-tactics',
    title: '连将攻坚挑战库',
    file: 'mate-tactics.pgn',
    category: '三步杀',
    description: '两步杀进阶与三步连将挑战，练习连续计算。',
    puzzles: [...p3.slice(4), ...p5],
  },
].filter((c) => c.puzzles.length > 0);

function formatPgn(p) {
  const chess = new Chess(p.fen);
  const sans = p.line.map((m) => chess.move(m).san);
  const white = p.solverColor === 'w' ? '练习者（你）' : '解题对手';
  const black = p.solverColor === 'b' ? '练习者（你）' : '解题对手';
  const result = p.solverColor === 'w' ? '1-0' : '0-1';
  const headers = [
    `[Event "${p.title}"]`,
    '[Site "Chase ME 解题库"]',
    '[Date "2026.12.29"]',
    '[Round "1"]',
    `[White "${white}"]`,
    `[Black "${black}"]`,
    `[Result "${result}"]`,
    '[SetUp "1"]',
    `[FEN "${p.fen}"]`,
    `[Category "${p.category}"]`,
    `[Level "${p.level}"]`,
    `[Notes "${p.notes}"]`,
  ];
  const tokens = [];
  const startMoveNum = Number(p.fen.split(' ')[5] || 1);
  let side = p.fen.split(' ')[1];
  sans.forEach((san, i) => {
    if (i % 2 === 0) tokens.push(side === 'w' ? `${startMoveNum}.` : `${startMoveNum}...`);
    tokens.push(san);
    if (p.comments[i + 1]) tokens.push(`{${p.comments[i + 1]}}`);
    side = side === 'w' ? 'b' : 'w';
  });
  tokens.push(result);

  const lines = [];
  let cur = '';
  for (const t of tokens) {
    if (!cur) cur = t;
    else if (cur.length + t.length + 1 <= 80) cur += ` ${t}`;
    else { lines.push(cur); cur = t; }
  }
  if (cur) lines.push(cur);
  return `${headers.join('\n')}\n\n${lines.join('\n')}`;
}

for (const col of collections) {
  fs.writeFileSync(path.join(outDir, col.file), `${col.puzzles.map(formatPgn).join('\n\n')}\n`, 'utf8');
}
// 清理旧命名文件避免 manifest 混淆
const oldFile = path.join(outDir, 'mate-one-two.pgn');
if (fs.existsSync(oldFile)) fs.unlinkSync(oldFile);

const manifest = {
  updatedAt: '2026-12-29',
  collections: collections.map(({ puzzles, ...meta }) => ({ ...meta, count: puzzles.length })),
};
fs.writeFileSync(path.join(outDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log('Generated puzzle counts:', collections.map((c) => `${c.id}=${c.puzzles.length} [${c.puzzles.map((p) => `${p.solverColor}${p.category}`).join(' ')}]`).join(' | '), 'attempts=', attempts);
