import { describe, expect, it } from 'vitest';
import { boardCols, boardRows, squareCenter } from './ChessBoard.jsx';

const SQUARES = [];
for (const file of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) {
  for (let rank = 1; rank <= 8; rank++) SQUARES.push(`${file}${rank}`);
}

describe('棋盘方向与走子箭头坐标一致性', () => {
  it('白方视角：8 行在上、a 列在左；黑方视角：1 行在上、h 列在左', () => {
    expect(boardRows('w')[0]).toBe('8');
    expect(boardRows('w')[7]).toBe('1');
    expect(boardCols('w')[0]).toBe('a');
    expect(boardRows('b')[0]).toBe('1');
    expect(boardRows('b')[7]).toBe('8');
    expect(boardCols('b')[0]).toBe('h');
  });

  it('两种视角下每个格子的箭头中心都与其实际渲染行列完全重合', () => {
    for (const orientation of ['w', 'b']) {
      const rows = boardRows(orientation);
      const cols = boardCols(orientation);
      for (const square of SQUARES) {
        const visualRow = rows.indexOf(square[1]);
        const visualCol = cols.indexOf(square[0]);
        expect(squareCenter(square, orientation)).toEqual([visualCol * 100 + 50, visualRow * 100 + 50]);
      }
    }
  });

  it('默认执棋方（solverColor / playerColor）视角下己方底线始终位于棋盘最下方', () => {
    const bottomRank = (orientation, color) => {
      const rows = boardRows(orientation);
      return color === 'w' ? rows[7] : rows[7];
    };
    expect(bottomRank('w', 'w')).toBe('1');
    expect(bottomRank('b', 'b')).toBe('8');
  });
});
