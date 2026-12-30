import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { parsePgnCollection } from './pgn.js';
import { applyPuzzleSolutionStep, evaluatePuzzleMove, gamesToPuzzles, getPuzzlePosition, uciToMove } from './puzzle.js';

describe('棋谱解题模块', () => {
  const manifest = JSON.parse(fs.readFileSync(path.resolve('public/puzzles/manifest.json'), 'utf8'));
  const repoPuzzles = [];
  const matePuzzles = [];
  for (const col of manifest.collections) {
    const text = fs.readFileSync(path.resolve('public/puzzles', col.file), 'utf8');
    const { games, errors } = parsePgnCollection(text);
    expect(errors).toEqual([]);
    const list = gamesToPuzzles(games, { idPrefix: col.id, fallbackCategory: col.category });
    repoPuzzles.push(...list);
    if (!col.id.startsWith('bank-')) matePuzzles.push(...list);
  }

  it('内置热身题与十册 6000 题 Lichess 题库全部解析成功，数量准确且主线可走完', () => {
    expect(matePuzzles.length).toBe(14);
    const ladderRanges = {
      '第10册 · 晋升10级': [400, 600],
      '第09册 · 晋升9级': [600, 800],
      '第08册 · 晋升8级': [750, 900],
      '第07册 · 晋升7级': [850, 1000],
      '第06册 · 晋升6级': [1000, 1150],
      '第05册 · 晋升5级': [1100, 1250],
      '第04册 · 晋升4级': [1200, 1350],
      '第03册 · 晋升3级': [1300, 1450],
      '第02册 · 晋升2级': [1400, 1550],
      '第01册 · 晋升1级': [1500, 1650],
    };
    expect(repoPuzzles.length).toBe(6014);

    const fenKeys = new Set();
    for (const p of repoPuzzles) {
      expect(p.uciMoves.length % 2).toBe(1);
      expect(new Chess(p.initialFen).turn()).toBe(p.solverColor);
      const end = getPuzzlePosition(p, p.uciMoves.length);
      expect(end.playedSans.length).toBe(p.uciMoves.length);
      if (p.category in ladderRanges) {
        const [lo, hi] = ladderRanges[p.category];
        expect(p.rating).toBeGreaterThanOrEqual(lo);
        expect(p.rating).toBeLessThanOrEqual(hi);
        fenKeys.add(p.initialFen.split(' ').slice(0, 4).join(' '));
      }
    }
    // 十册各 600 题、跨册 6000 个局面完全去重
    for (const cat of Object.keys(ladderRanges)) {
      expect(repoPuzzles.filter((p) => p.category === cat)).toHaveLength(600);
    }
    expect(fenKeys.size).toBe(6000);

    for (const p of matePuzzles) {
      expect(getPuzzlePosition(p, p.uciMoves.length).isMate).toBe(true);
    }
  }, 30000);

  it('Lichess 蓝宝书式题库彻底剥离泄露题型的 PGN 头（Themes/PuzzleType/SourceFEN）且携带难度评分', () => {
    const bank = repoPuzzles.filter((p) => p.rating);
    expect(bank.length).toBe(6000);
    for (const p of bank) {
      expect(p.category).not.toMatch(/mate|win|得子|优势/i);
      expect(p.title).not.toMatch(/mate|得子|优势/i);
      expect(p.pgn).not.toContain('[Themes');
      expect(p.pgn).not.toContain('[PuzzleType');
      expect(p.pgn).not.toContain('[SourceFEN');
      expect(p).not.toHaveProperty('themes');
      expect(p).not.toHaveProperty('puzzleType');
    }
  });

  it('一步解题题接受另一种合法杀法', () => {
    const fen = '7k/5K2/6Q1/8/8/8/8/8 w - - 0 1';
    const chess = new Chess(fen);
    const mates = chess.moves().filter((m) => m.includes('#'));
    expect(mates.length).toBeGreaterThan(1);
    const mainSan = mates[0];
    const altSan = mates[1];
    const c2 = new Chess(fen);
    const altUci = c2.move(altSan);
    const uciOf = (m) => m.from + m.to + (m.promotion || '');
    const mainVerbose = new Chess(fen).move(mainSan);
    const fakeGame = {
      event: '双解测试', initialFen: fen, uciMoves: [uciOf(mainVerbose)], moves: [mainSan],
      comments: {}, notes: '', pgn: '', puzzleCategory: '一步杀',
    };
    const p = gamesToPuzzles([fakeGame], { idPrefix: 'alt' })[0];
    const res = evaluatePuzzleMove(p, 0, { from: altUci.from, to: altUci.to });
    expect(res.correct).toBe(true);
    expect(res.solved).toBe(true);
  });

  it('错误着法被拒绝且局面回退，按正解走能通关（含对手自动应招）', () => {
    const p = repoPuzzles[0];
    const wrong = evaluatePuzzleMove(p, 0, { from: 'a2', to: 'a3' });
    expect(wrong.correct).toBe(false);
    expect(wrong.position.fen).toBe(getPuzzlePosition(p, 0).fen);

    let ply = 0;
    let guard = 0;
    while (ply < p.uciMoves.length && guard < 30) {
      guard += 1;
      if (ply % 2 !== 0) {
        const step = applyPuzzleSolutionStep(p, ply);
        ply = step.nextPly;
      } else {
        const move = uciToMove(p.uciMoves[ply]);
        const res = evaluatePuzzleMove(p, ply, move);
        expect(res.correct).toBe(true);
        ply = res.nextPly;
        if (res.solved) expect(ply).toBe(p.uciMoves.length);
      }
    }
    expect(ply).toBe(p.uciMoves.length);
  });

  it('支持从 FEN 头导入自定义题目并识别解题方', () => {
    const fen = new Chess().fen();
    const customPgn = `[Event "自定义一步杀"]\n[SetUp "1"]\n[FEN "${fen}"]\n[Category "开局练习"]\n\n1. e4 {控制中心} e5 {黑方对称应招} 1-0`;
    // 上面最后以黑棋应招收尾只用于测试非将杀线路也能被判定走完
    const { games, errors } = parsePgnCollection(customPgn);
    expect(errors).toEqual([]);
    const puzzles = gamesToPuzzles(games, { source: 'import', idPrefix: 'custom' });
    expect(puzzles).toHaveLength(1);
    expect(puzzles[0].solverColor).toBe('w');
    expect(puzzles[0].category).toBe('开局练习');
    const first = evaluatePuzzleMove(puzzles[0], 0, { from: 'e2', to: 'e4' });
    expect(first.correct).toBe(true);
    expect(first.nextPly).toBe(1);
  });
});
