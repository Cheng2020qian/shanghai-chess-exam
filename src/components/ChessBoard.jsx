import { useEffect, useMemo, useState } from 'react';
import { Chess } from 'chess.js';
import { BOARD_THEMES, CHINESE_PIECE_NAMES, PROMOTION_NAMES } from '../domain/levels.js';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];
const base = import.meta.env.BASE_URL || './';

export function pieceSrc(pieceSet, color, type) {
  return `${base}pieces/${pieceSet}/${color}${type.toUpperCase()}.svg`;
}

export function ChessBoard({
  fen,
  onMove,
  interactive = true,
  disabled = false,
  orientation = 'w',
  boardTheme = 'gryffindor',
  pieceSet = 'cburnett',
  lastMove = null,
  showHints = true,
  label = '国际象棋棋盘',
}) {
  const [selected, setSelected] = useState(null);
  const [dragFrom, setDragFrom] = useState(null);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const chess = useMemo(() => new Chess(fen), [fen]);
  const theme = BOARD_THEMES.find((item) => item.id === boardTheme) || BOARD_THEMES[0];

  useEffect(() => {
    setSelected(null);
    setDragFrom(null);
    setPendingPromotion(null);
  }, [fen]);

  const board = chess.board();
  const inCheck = typeof chess.isCheck === 'function' ? chess.isCheck() : chess.inCheck();
  const turn = chess.turn();
  const legalMoves = useMemo(
    () => (selected ? chess.moves({ square: selected, verbose: true }) : []),
    [selected, chess],
  );

  const rows = orientation === 'w' ? [...RANKS].reverse() : RANKS;
  const cols = orientation === 'w' ? FILES : [...FILES].reverse();

  const tryMove = (from, to, promotion) => {
    const candidates = chess.moves({ square: from, verbose: true }).filter((m) => m.to === to);
    if (!candidates.length) return false;
    const needsPromotion = candidates.some((m) => m.promotion);
    if (needsPromotion && !promotion) {
      setPendingPromotion({ from, to });
      return true;
    }
    const accepted = onMove?.({ from, to, ...(promotion ? { promotion } : {}) });
    if (accepted !== false) setSelected(null);
    return true;
  };

  const handleSquareClick = (square, piece) => {
    if (!interactive || disabled || pendingPromotion) return;
    if (selected) {
      const canTarget = legalMoves.some((m) => m.to === square);
      if (canTarget && (!piece || piece.color !== turn)) {
        tryMove(selected, square);
        return;
      }
    }
    if (piece && piece.color === turn) {
      setSelected(square === selected ? null : square);
    } else {
      setSelected(null);
    }
  };

  const squares = [];
  rows.forEach((rankLabel, visualRow) => {
    cols.forEach((fileLabel, visualCol) => {
      const square = `${fileLabel}${rankLabel}`;
      const rankIndex = 8 - Number(rankLabel);
      const fileIndex = FILES.indexOf(fileLabel);
      const piece = board[rankIndex][fileIndex];
      const isLight = (fileIndex + Number(rankLabel)) % 2 === 1;
      const isSelected = selected === square;
      const isLast = lastMove && (lastMove.from === square || lastMove.to === square);
      const isTarget = legalMoves.some((m) => m.to === square);
      const isKingCheck = inCheck && piece?.type === 'k' && piece.color === turn;
      const showFile = visualRow === 7;
      const showRank = visualCol === 0;
      const pieceName = piece ? CHINESE_PIECE_NAMES[piece.type] : '';

      squares.push(
        <button
          type="button"
          key={square}
          className={`board-square ${isLight ? 'light-square' : 'dark-square'}${isSelected ? ' selected-square' : ''}${isLast ? ' last-move-square' : ''}${isKingCheck ? ' check-square' : ''}`}
          style={{
            backgroundColor: isSelected
              ? (isLight ? '#f9dc7a' : '#d8a83e')
              : isLast
                ? (isLight ? '#f2cd6b' : '#c28f34')
                : isLight ? theme.light : theme.dark,
          }}
          onClick={() => handleSquareClick(square, piece)}
          onDragOver={(event) => { if (interactive && !disabled) event.preventDefault(); }}
          onDrop={(event) => {
            event.preventDefault();
            if (!interactive || disabled || !dragFrom) return;
            tryMove(dragFrom, square);
            setDragFrom(null);
          }}
          draggable={Boolean(interactive && !disabled && piece && piece.color === turn)}
          onDragStart={(event) => {
            if (!interactive || disabled || piece?.color !== turn) {
              event.preventDefault();
              return;
            }
            setDragFrom(square);
            setSelected(square);
            event.dataTransfer.effectAllowed = 'move';
          }}
          onDragEnd={() => setDragFrom(null)}
          aria-label={`${square}${piece ? ` ${piece.color === 'w' ? '白' : '黑'}${pieceName}` : ''}${isTarget ? ' 可落子' : ''}`}
        >
          {piece && (
            <img
              src={pieceSrc(pieceSet, piece.color, piece.type)}
              alt={`${piece.color === 'w' ? '白' : '黑'}${pieceName}`}
              className={`piece-img${dragFrom === square ? ' dragging-piece' : ''}`}
              draggable="false"
            />
          )}
          {isTarget && showHints && (
            <span className={piece ? 'capture-ring' : 'move-dot'} aria-hidden="true" />
          )}
          {showRank && (
            <span className={`coord coord-rank ${isLight ? 'coord-dark' : 'coord-light'}`}>
              {rankLabel}
            </span>
          )}
          {showFile && (
            <span className={`coord coord-file ${isLight ? 'coord-dark' : 'coord-light'}`}>
              {fileLabel}
            </span>
          )}
        </button>,
      );
    });
  });

  return (
    <div
      className="board-frame"
      style={{
        '--frame-bg': theme.frame || '#2b1d22',
        '--frame-accent': theme.accent || '#f2c14e',
        backgroundColor: theme.frame || '#2b1d22',
      }}
    >
      <div className="chess-board" role="grid" aria-label={label}>
        {squares}
      </div>
      {pendingPromotion && (
        <div className="board-overlay promotion-overlay" role="dialog" aria-label="选择升变棋子">
          <div className="promotion-card">
            <div className="promotion-title">兵升变 · 选择棋子</div>
            <div className="promotion-options">
              {['q', 'r', 'b', 'n'].map((type) => (
                <button
                  type="button"
                  key={type}
                  className="promotion-option"
                  onClick={() => {
                    const promo = pendingPromotion;
                    setPendingPromotion(null);
                    onMove?.({ from: promo.from, to: promo.to, promotion: type });
                    setSelected(null);
                  }}
                >
                  <img src={pieceSrc(pieceSet, turn, type)} alt="" />
                  <span>{PROMOTION_NAMES[type]}</span>
                </button>
              ))}
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPendingPromotion(null)}>
              取消
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
