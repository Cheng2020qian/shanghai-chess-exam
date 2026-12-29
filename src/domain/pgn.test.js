import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { getOpeningBookMoves, getPositionAtPly, parsePgnCollection } from './pgn.js';
import { pickCandidateMove } from '../engine/moveSelector.js';

describe('可替换 PGN 棋谱解析', () => {
  const manifest = JSON.parse(fs.readFileSync(path.resolve('public/pgn/manifest.json'), 'utf8'));
  const allGames = [];

  for (const item of manifest.collections) {
    it(`${item.file} 全部棋谱可解析且带中文讲解`, () => {
      const text = fs.readFileSync(path.resolve('public/pgn', item.file), 'utf8');
      const { games, errors } = parsePgnCollection(text);
      expect(errors).toEqual([]);
      expect(games.length).toBeGreaterThan(0);
      for (const game of games) {
        expect(game.moves.length).toBeGreaterThan(4);
        expect(game.uciMoves).toHaveLength(game.moves.length);
        expect(Object.keys(game.comments).length).toBeGreaterThan(0);
      }
      allGames.push(...games);
    });
  }

  it('坏文本不抛异常，开局库能按当前局面匹配续着', () => {
    expect(() => parsePgnCollection('这根本不是PGN\n@@@@')).not.toThrow();
    expect(parsePgnCollection('garbage text').games).toHaveLength(0);

    const pos1 = getPositionAtPly({ initialFen: undefined, moves: ['e4'] }, 1);
    const book = getOpeningBookMoves(allGames, ['e2e4']);
    expect(book.length).toBeGreaterThan(0);
    for (const b of book) expect(b.weight).toBeGreaterThan(0);
    expect(pos1.fen).toContain(' b ');

    const chosen = pickCandidateMove({
      candidates: [{ move: 'e2e4', cp: 30 }],
      allMoves: ['e2e4', 'd2d4', 'g1f3'],
      bookMoves: [{ move: 'g1f3', weight: 1 }],
      profile: { bookChance: 1, blunderRate: 0, multiPv: 1, temperatureCp: 0 },
      rng: () => 0.1,
    });
    expect(chosen).toBe('g1f3');
  });
});
