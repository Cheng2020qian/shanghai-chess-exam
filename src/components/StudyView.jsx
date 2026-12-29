import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Download,
  FileUp,
  FolderOpen,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { Chess } from 'chess.js';
import { getPositionAtPly } from '../domain/pgn.js';
import { ChessBoard } from './ChessBoard.jsx';
import { copyText, downloadText } from '../utils/files.js';

export function StudyView({
  repositoryGames,
  importedGames,
  loading,
  boardTheme,
  pieceSet,
  onImportFiles,
  onOpenTheme,
  onNotify,
}) {
  const allGames = useMemo(() => [...importedGames, ...repositoryGames], [importedGames, repositoryGames]);
  const [activeGameId, setActiveGameId] = useState(null);
  const [filter, setFilter] = useState('全部');
  const [ply, setPly] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [orientation, setOrientation] = useState('w');
  const [dragOver, setDragOver] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const fileInputRef = useRef(null);

  const filteredGames = useMemo(() => {
    if (filter === '全部') return allGames;
    if (filter === '本机导入') return importedGames;
    return allGames.filter((game) => game.category === filter);
  }, [allGames, filter, importedGames]);

  useEffect(() => {
    if (!filteredGames.length) return;
    if (!filteredGames.some((game) => game.id === activeGameId)) {
      setActiveGameId(filteredGames[0].id);
      setPly(0);
      setPlaying(false);
    }
  }, [filteredGames, activeGameId]);

  const activeGame = allGames.find((game) => game.id === activeGameId) || filteredGames[0] || null;

  useEffect(() => {
    if (!playing || !activeGame) return undefined;
    const timer = setInterval(() => {
      setPly((current) => {
        if (current >= activeGame.moves.length) {
          setPlaying(false);
          return current;
        }
        return current + 1;
      });
    }, 1250 / speed);
    return () => clearInterval(timer);
  }, [playing, speed, activeGame]);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.target.closest('input, textarea, select')) return;
      if (!activeGame) return;
      if (event.key === 'ArrowLeft') { setPlaying(false); setPly((p) => Math.max(0, p - 1)); }
      if (event.key === 'ArrowRight') { setPlaying(false); setPly((p) => Math.min(activeGame.moves.length, p + 1)); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeGame]);

  const position = useMemo(
    () => activeGame ? getPositionAtPly(activeGame, ply) : null,
    [activeGame, ply],
  );

  const currentComment = activeGame
    ? activeGame.comments?.[ply] || (ply === 0 ? activeGame.notes : '')
    : '';
  const sideToMove = position ? new Chess(position.fen).turn() : 'w';

  const handleFiles = async (files) => {
    const list = Array.from(files || []).filter((file) => /\.(pgn|txt)$/i.test(file.name) || file.type.startsWith('text'));
    if (!list.length) {
      onNotify('请选择 .pgn 或文本棋谱文件');
      return;
    }
    await onImportFiles(list);
  };

  return (
    <div className="study-page">
      <section className="study-hero">
        <div>
          <p className="eyebrow">PGN 棋谱库 · 可替换 · 可导入</p>
          <h1>棋谱不只是结果，<br />把每一步的理由讲明白。</h1>
          <p>仓库棋谱与本地导入分开管理。你可以在线替换 `.pgn` 文件长期更新，也可以临时拖入一份棋谱立即复盘。</p>
        </div>
        <div className="study-hero-actions">
          <button type="button" className="btn btn-primary btn-lg" onClick={() => fileInputRef.current?.click()}>
            <Upload size={18} /> 导入 PGN 棋谱
          </button>
          <button type="button" className="btn btn-secondary" onClick={() => setShowHelp((v) => !v)}>
            <FolderOpen size={16} /> 如何线上更新棋谱
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pgn,.txt"
            multiple
            hidden
            onChange={(event) => { handleFiles(event.target.files); event.target.value = ''; }}
          />
        </div>
      </section>

      {showHelp && (
        <section className="card pgn-help-card">
          <div className="pgn-help-head">
            <BookMarked size={20} />
            <div><strong>更新线上棋谱只需要两步</strong><span>无需改动 React 代码，也不需要数据库。</span></div>
          </div>
          <ol className="help-steps">
            <li>把新的标准 <code>.pgn</code> 文件放进仓库的 <code>public/pgn/</code> 目录（或覆盖同名文件）。</li>
            <li>若是新文件，在 <code>public/pgn/manifest.json</code> 的 <code>collections</code> 数组里加上文件名与标题。提交并推送 GitHub，GitHub Pages 自动更新。</li>
          </ol>
          <p>支持标准线性 PGN 与 <code>{'{中文注释}'}</code>；可选 <code>[Level "..."]</code>、<code>[Notes "..."]</code> 标签。AI 对手开局前 12 步也会参考这份棋谱库的主线变化。详细说明见目录内《使用说明.txt》。</p>
        </section>
      )}

      <div className="study-filter-bar">
        <div className="filter-pills">
          {['全部', '名局精讲', '开局主线', '本机导入'].map((item) => (
            <button
              type="button"
              key={item}
              className={`filter-pill${filter === item ? ' active' : ''}`}
              onClick={() => setFilter(item)}
            >
              {item}
              {item === '本机导入' && importedGames.length > 0 && <span>{importedGames.length}</span>}
            </button>
          ))}
        </div>
        <span className="muted-text">{loading ? '正在读取仓库棋谱…' : `共 ${filteredGames.length} 盘棋`}</span>
      </div>

      <div
        className={`study-workspace${dragOver ? ' drag-active' : ''}`}
        onDragOver={(event) => { event.preventDefault(); setDragOver(true); }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragOver(false); }}
        onDrop={(event) => { event.preventDefault(); setDragOver(false); handleFiles(event.dataTransfer.files); }}
      >
        {dragOver && <div className="drop-overlay"><Upload size={34} /><strong>松开鼠标，立即导入 PGN</strong></div>}

        <aside className="card library-panel">
          <div className="library-head">
            <strong>棋谱目录</strong>
            <small>点击切换</small>
          </div>
          <div className="game-list">
            {filteredGames.map((game) => (
              <button
                type="button"
                key={game.id}
                className={`game-list-item${activeGame?.id === game.id ? ' active' : ''}`}
                onClick={() => { setActiveGameId(game.id); setPly(0); setPlaying(false); }}
              >
                <span className="game-eco">{game.eco || 'PGN'}</span>
                <strong>{game.event}</strong>
                <small>{game.white} vs {game.black}</small>
                <span className="game-meta">{game.levelTag || game.result} · {Math.ceil(game.moves.length / 2)} 回合</span>
              </button>
            ))}
            {!loading && !filteredGames.length && (
              <div className="empty-state">当前分类暂无棋谱。点击右上角“导入 PGN”添加本地棋谱。</div>
            )}
          </div>
        </aside>

        {activeGame && (
          <>
            <div className="study-board-column">
              <div className="study-players-bar">
                <span className="eco-pill">{activeGame.eco || 'PGN'}</span>
                <strong>{activeGame.white} <em>vs</em> {activeGame.black}</strong>
                <span className="result-tag">{activeGame.result}</span>
              </div>
              <ChessBoard
                fen={position.fen}
                interactive={false}
                orientation={orientation}
                boardTheme={boardTheme}
                pieceSet={pieceSet}
                lastMove={position.lastMove}
                label="棋谱研习棋盘"
              />
              <div className="playback-card card">
                <div className="playback-controls">
                  <button type="button" className="icon-btn" title="回到开局" aria-label="回到开局" onClick={() => { setPlaying(false); setPly(0); }} disabled={ply === 0}>
                    <ChevronsLeft size={19} />
                  </button>
                  <button type="button" className="icon-btn" title="上一步 (←)" aria-label="上一步" onClick={() => { setPlaying(false); setPly((p) => Math.max(0, p - 1)); }} disabled={ply === 0}>
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    className="play-btn"
                    aria-label={playing ? '暂停自动播放' : '开始自动播放'}
                    onClick={() => {
                      if (!playing && ply >= activeGame.moves.length) setPly(0);
                      setPlaying((v) => !v);
                    }}
                  >
                    {playing ? <Pause size={20} /> : <Play size={20} />}
                  </button>
                  <button type="button" className="icon-btn" title="下一步 (→)" aria-label="下一步" onClick={() => { setPlaying(false); setPly((p) => Math.min(activeGame.moves.length, p + 1)); }} disabled={ply >= activeGame.moves.length}>
                    <ChevronRight size={20} />
                  </button>
                  <button type="button" className="icon-btn" title="最后一步" aria-label="最后一步" onClick={() => { setPlaying(false); setPly(activeGame.moves.length); }} disabled={ply >= activeGame.moves.length}>
                    <ChevronsRight size={19} />
                  </button>
                  <span className="ply-counter">{ply} / {activeGame.moves.length} 步</span>
                  <select className="speed-select" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="播放速度">
                    <option value={0.6}>慢速</option>
                    <option value={1}>1×</option>
                    <option value={1.8}>快速</option>
                  </select>
                </div>
                <input
                  type="range"
                  className="ply-slider"
                  min={0}
                  max={activeGame.moves.length}
                  value={ply}
                  onChange={(event) => { setPlaying(false); setPly(Number(event.target.value)); }}
                  aria-label="棋谱步数进度"
                />
                <div className="study-board-actions">
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))}>
                    <RotateCcw size={15} /> 翻转棋盘
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenTheme}>棋盘与棋子风格</button>
                </div>
              </div>
            </div>

            <aside className="study-side">
              <section className="card annotation-card">
                <div className="annotation-head">
                  <Lightbulb size={18} />
                  <span>{ply === 0 ? '棋局要点' : `第 ${Math.ceil(ply / 2)} 回合${ply % 2 ? ' · 白方' : ' · 黑方'}讲解`}</span>
                </div>
                <p className="annotation-text">
                  {currentComment || (ply === 0 ? '从头开始逐步播放，或点击右侧任意着法跳转。' : '这一步暂无单独注释，可结合局面与前后着法观察子力线路。')}
                </p>
                <div className="position-fact">
                  <span>当前局面</span>
                  <strong>{sideToMove === 'w' ? '轮到白方行棋' : '轮到黑方行棋'}</strong>
                </div>
              </section>

              <section className="card study-moves-card">
                <div className="panel-tabs">
                  <span className="panel-title">主线着法</span>
                  <div className="inline-actions">
                    <button
                      type="button"
                      className="icon-btn small"
                      title="复制 PGN"
                      aria-label="复制 PGN"
                      onClick={() => copyText(activeGame.pgn).then((ok) => onNotify(ok ? '已复制这盘棋的 PGN' : '复制失败'))}
                    >
                      <Copy size={15} />
                    </button>
                    <button
                      type="button"
                      className="icon-btn small"
                      title="下载 PGN"
                      aria-label="下载 PGN"
                      onClick={() => downloadText(`${activeGame.eco || 'game'}-${activeGame.event.replace(/[\\/:*?"<>|]/g, '_')}.pgn`, activeGame.pgn)}
                    >
                      <Download size={15} />
                    </button>
                  </div>
                </div>
                <div className="study-move-grid">
                  {activeGame.moves.map((san, index) => {
                    const movePly = index + 1;
                    return (
                      <button
                        type="button"
                        key={`${index}-${san}`}
                        className={`study-move-cell${ply === movePly ? ' active' : ''}`}
                        onClick={() => { setPlaying(false); setPly(movePly); }}
                      >
                        <span>{Math.floor(index / 2) + 1}{index % 2 === 0 ? '.' : '...'}</span>
                        <strong>{san}</strong>
                        {activeGame.comments?.[movePly] && <i title="有讲解注释">●</i>}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section className="card notes-card">
                <span>适用练习级别</span>
                <strong>{activeGame.levelTag || '通用'}</strong>
                {activeGame.notes && <p>{activeGame.notes}</p>}
              </section>
            </aside>
          </>
        )}
      </div>

      <div className="study-footer-hint">
        <FileUp size={15} /> 小技巧：可以把整个 `.pgn` 文件直接拖到本页任意位置，支持一次拖入多盘棋的文件。
      </div>
    </div>
  );
}
