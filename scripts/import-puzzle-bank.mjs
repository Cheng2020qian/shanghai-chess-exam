import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';
import { parsePgnCollection } from '../src/domain/pgn.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../public/puzzles');
const bankDir = process.env.PUZZLE_BANK_DIR
  || 'C:/Users/Mason/WorkBuddy AI/2026-12-29-09-59-14/puzzle-bank/output';

const volumes = [
  {
    prefix: 'vol04_promote-4_1200-1350',
    id: 'bank-vol04',
    file: 'bank-vol04-promote-4.pgn',
    category: '第04册 · 晋升4级',
    label: '第04册',
    title: '第04册 · 晋升4级（5级升4级）',
    ratingText: '1200–1350',
    description: 'Lichess 谜题评分 1200–1350，得子与将杀混编、不提示题型，共 600 题（保留该册全部不重复题）。',
  },
  {
    prefix: 'vol03_promote-3_1300-1450',
    id: 'bank-vol03',
    file: 'bank-vol03-promote-3.pgn',
    category: '第03册 · 晋升3级',
    label: '第03册',
    title: '第03册 · 晋升3级（4级升3级）',
    ratingText: '1300–1450',
    description: 'Lichess 谜题评分 1300–1450，已去除与第04册重复的解题局面，保留独有题。',
  },
];

const HINT_TEXT = '先列出所有强制性的候选着法（将军、吃子、直接攻击），再比较走完之后子力和位置的变化。';

function serializeGame(g, meta) {
  const chess = new Chess(g.initialFen);
  const sans = g.uciMoves.map((uci) => {
    const mv = { from: uci.slice(0, 2), to: uci.slice(2, 4), ...(uci.length > 4 ? { promotion: uci.slice(4, 5) } : {}) };
    return chess.move(mv).san;
  });
  const result = '*';
  const headers = [
    `[Event "${meta.eventTitle}"]`,
    '[Site "Chase ME · Lichess Puzzle Database (CC0)"]',
    '[Date "2026.12.29"]',
    `[Round "${meta.origIndex}"]`,
    '[White "Solver"]',
    '[Black "Solver"]',
    `[Result "${result}"]`,
    '[SetUp "1"]',
    `[FEN "${g.initialFen}"]`,
    `[PuzzleId "${meta.puzzleId}"]`,
    `[PuzzleRating "${meta.rating}"]`,
    `[PlyCount "${g.uciMoves.length}"]`,
    `[Category "${meta.category}"]`,
    `[Notes "本题答案步数 ${g.uciMoves.length} 步（每两步为你走一着、对手应一着）。${meta.noteSuffix}"]`,
  ];
  const tokens = [];
  let moveNum = Number(g.initialFen.split(' ')[5] || 1);
  let turn = g.initialFen.split(' ')[1];
  sans.forEach((san, i) => {
    if (i % 2 === 0) tokens.push(turn === 'w' ? `${moveNum}.` : `${moveNum}...`);
    tokens.push(san);
    if (i === 0) tokens.push(`{${HINT_TEXT}}`);
    turn = turn === 'w' ? 'b' : 'w';
    if (turn === 'w') moveNum += 1;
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

const seenFen = new Set();
const summary = [];

for (const vol of volumes) {
  const text = fs.readFileSync(path.join(bankDir, `${vol.prefix}_solver-view.pgn`), 'utf8');
  const metaManifest = JSON.parse(fs.readFileSync(path.join(bankDir, `${vol.prefix}.manifest.json`), 'utf8'));
  const { games, errors } = parsePgnCollection(text);
  if (errors.length) throw new Error(`${vol.id} 解析出现 ${errors.length} 处错误：${errors[0].message}`);

  const kept = [];
  let skippedDup = 0;
  for (const g of games) {
    const normFen = g.initialFen.split(' ').slice(0, 4).join(' ');
    if (seenFen.has(normFen)) { skippedDup += 1; continue; }
    seenFen.add(normFen);
    kept.push(g);
  }

  const pgnBlocks = kept.map((g, idx) => {
    // 从原文件头部按顺序找元数据：parsePgnCollection 已存 puzzleId / puzzleRating 到字段
    const puzzleId = g.puzzleId || `${vol.id}-${idx}`;
    const rating = Number(g.puzzleRating) || Math.round(metaManifest.rating_stats.median);
    return serializeGame(g, {
      eventTitle: `${vol.label} 第 ${String(idx + 1).padStart(3, '0')} 题`,
      origIndex: idx + 1,
      puzzleId,
      rating,
      category: vol.category,
      noteSuffix: `题目来源：Lichess puzzle database (CC0 1.0)，谜题评分 ${rating}。`,
    });
  });

  fs.writeFileSync(path.join(outDir, vol.file), `${pgnBlocks.join('\n\n')}\n`, 'utf8');
  summary.push({
    id: vol.id,
    label: vol.label,
    original: games.length,
    kept: kept.length,
    skippedDup,
    file: vol.file,
  });
}

const manifestPath = path.join(outDir, 'manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const existing = manifest.collections.filter((c) => !c.id.startsWith('bank-vol'));
manifest.updatedAt = '2026-12-29';
manifest.source = '内置将杀题 + Lichess puzzle database (CC0 1.0)';
manifest.collections = [
  ...existing,
  ...volumes.map((v, i) => ({
    id: v.id,
    title: v.title,
    file: v.file,
    category: v.category,
    description: v.description,
    count: summary[i].kept,
    ratingRange: v.ratingText,
  })),
];
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log('Import summary:', JSON.stringify(summary), 'total Lichess unique =', summary.reduce((s, x) => s + x.kept, 0));
