import { Check, X } from 'lucide-react';
import { BOARD_THEMES, PIECE_SETS } from '../domain/levels.js';
import { pieceSrc } from './ChessBoard.jsx';

export function ThemeModal({ boardTheme, pieceSet, onChange, onClose }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-card theme-modal" role="dialog" aria-modal="true" aria-labelledby="theme-title">
        <div className="modal-header">
          <div>
            <p className="eyebrow">学院与棋盘棋子外观</p>
            <h2 id="theme-title">选择学院与顺手的棋具</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="关闭外观设置">
            <X size={20} />
          </button>
        </div>

        <div className="theme-live-preview">
          <div className="mini-board" aria-hidden="true">
            {Array.from({ length: 16 }).map((_, i) => {
              const t = BOARD_THEMES.find((item) => item.id === boardTheme) || BOARD_THEMES[0];
              const row = Math.floor(i / 4);
              const col = i % 4;
              return <span key={i} style={{ background: (row + col) % 2 === 0 ? t.dark : t.light }} />;
            })}
          </div>
          <div className="preview-pieces" aria-hidden="true">
            {['wK', 'bQ', 'wN', 'bR', 'wP'].map((code) => (
              <img key={code} src={pieceSrc(pieceSet, code[0], code[1].toLowerCase())} alt="" />
            ))}
          </div>
          <div>
            <strong>实时预览</strong>
            <p>外观会保存在本机，考级模拟与棋谱研习同步生效。</p>
          </div>
        </div>

        <h3 className="section-label">学院选择（切换横幅背景、院训与棋盘配色）</h3>
        <div className="theme-grid">
          {BOARD_THEMES.map((theme) => (
            <button
              type="button"
              key={theme.id}
              className={`theme-option${boardTheme === theme.id ? ' active' : ''}`}
              onClick={() => onChange({ boardTheme: theme.id })}
            >
              <span className="swatch-pair">
                <span style={{ background: theme.light }} />
                <span style={{ background: theme.dark }} />
              </span>
              <span className="theme-option-copy">
                <strong>{theme.name}</strong>
                <small>{theme.note}</small>
              </span>
              {boardTheme === theme.id && <Check size={17} className="check-mark" />}
            </button>
          ))}
        </div>

        <h3 className="section-label">棋子风格</h3>
        <div className="theme-grid piece-theme-grid">
          {PIECE_SETS.map((set) => (
            <button
              type="button"
              key={set.id}
              className={`theme-option piece-set-option${pieceSet === set.id ? ' active' : ''}`}
              onClick={() => onChange({ pieceSet: set.id })}
            >
              <span className="piece-set-icons" aria-hidden="true">
                <img src={pieceSrc(set.id, 'w', 'k')} alt="" />
                <img src={pieceSrc(set.id, 'b', 'n')} alt="" />
              </span>
              <span className="theme-option-copy">
                <strong>{set.name}</strong>
                <small>{set.note}</small>
              </span>
              {pieceSet === set.id && <Check size={17} className="check-mark" />}
            </button>
          ))}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn btn-primary" onClick={onClose}>完成设置</button>
        </div>
      </section>
    </div>
  );
}
