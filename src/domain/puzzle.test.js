import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { parsePgnCollection } from './pgn.js';
import { applyPuzzleSolutionStep, evaluatePuzzleMove, gamesToPuzzles, getPuzzlePosition, uciToMove } from './puzzle.js';

describe('棋谱解题模块', () => {
  const manifest = JSON.parse(fs.readFileSync(path.resolve('public/puzzles/manifest.json'), 'utf8'));
  const repoPuzzles = [];
  for (const col of manifest.collections) {
    const text = fs.readFileSync(path.resolve('public/puzzles', col.file), 'utf8');
    const { games, errors } = parsePgnCollection(text);
    expect(errors).toEqual([]);
    repoPuzzles.push(...gamesToPuzzles(games, { idPrefix: col.id, fallbackCategory: col.category }));
  }

  it('内置题库全部解析成功，且都是可完成将杀的奇数步主线', () => {
    expect(repoPuzzles.length).toBeGreaterThanOrEqual(12);
    const categories = new Set(repoPuzzles.map((p) => p.category));
    expect(categories.has('一步杀')).toBe(true);
    expect(categories.has('两步杀')).toBe(true);
    for (const p of repoPuzzles) {
      expect(p.uciMoves.length % 2).toBe(1);
      const end = getPuzzlePosition(p, p.uciMoves.length);
      expect(end.isMate).toBe(true);
    }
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
