import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Lightbulb,
  Maximize2,
  RotateCcw,
  Swords,
  Trophy,
  X,
} from 'lucide-react';
import { ChessBoard } from './ChessBoard.jsx';
import { MagicHeroBanner } from './MagicHeroBanner.jsx';
import { useBoardFullscreen } from './useBoardFullscreen.js';
import { applyPuzzleSolutionStep, evaluatePuzzleMove, getPuzzlePosition } from '../domain/puzzle.js';
import { playMoveSound } from '../utils/sound.js';

const SOLVED_KEY = 'chase-me:solved-puzzles:v1';

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function MovePairs({ sans }) {
  const pairs = [];
  for (let i = 0; i < sans.length; i += 2) {
    pairs.push({ num: Math.floor(i / 2) + 1, w: sans[i], b: sans[i + 1] || '' });
  }
  if (!pairs.length) return <div className="empty-state">轮到你走第一步。请仔细观察当前局面。</div>;
  return (
    <div className="move-table">
      {pairs.map((p) => (
        <div className="move-row" key={p.num}>
          <span className="move-number">{p.num}.</span>
          <span>{p.w}</span>
          <span>{p.b}</span>
        </div>
      ))}
    </div>
  );
}

function PuzzlePlayer({ puzzle, index, total, solvedStatus, onSolved, onPrev, onNext, boardTheme, pieceSet, soundEnabled, onOpenTheme }) {
  const [ply, setPly] = useState(0);
  const [aiThinking, setAiThinking] = useState(false);
  const [wrongMsg, setWrongMsg] = useState('');
  const [hintText, setHintText] = useState('');
  const [usedHint, setUsedHint] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const { fullscreen, toggle: toggleFullscreen, exit: exitFullscreen } = useBoardFullscreen();
  const timerRef = useRef(null);
  const usedHintRef = useRef(false);
  usedHintRef.current = usedHint;

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const position = useMemo(() => getPuzzlePosition(puzzle, ply), [puzzle, ply]);
  const isSolved = ply >= puzzle.uciMoves.length;
  const isYourTurn = !isSolved && !aiThinking && ply % 2 === 0;
  const orientation = (flipped ? (puzzle.solverColor === 'w' ? 'b' : 'w') : puzzle.solverColor);

  useEffect(() => {
    if (isSolved) {
      playMoveSound('win', soundEnabled);
      onSolved(puzzle.id, usedHintRef.current ? 'hinted' : 'clean');
    }
  }, [isSolved, puzzle.id, onSolved, soundEnabled]);

  const scheduleOpponentReply = (fromPly) => {
    if (fromPly >= puzzle.uciMoves.length) return;
    setAiThinking(true);
    timerRef.current = setTimeout(() => {
      const step = applyPuzzleSolutionStep(puzzle, fromPly);
      setPly(step.nextPly);
      setAiThinking(false);
    }, 520);
  };

  const handleMove = (move) => {
    if (!isYourTurn) return false;
    const result = evaluatePuzzleMove(puzzle, ply, move);
    if (!result.correct) {
      setWrongMsg(result.error || '再想一想');
      playMoveSound('check', soundEnabled);
      return false;
    }
    setWrongMsg('');
    setHintText('');
    setPly(result.nextPly);
    playMoveSound(result.solved ? 'end' : 'move', soundEnabled);
    if (!result.solved) scheduleOpponentReply(result.nextPly);
    return true;
  };

  const handleHint = () => {
    usedHintRef.current = true;
    setUsedHint(true);
    const expectedUci = puzzle.uciMoves[ply] || '';
    const fallbackPiece = position.chess.get(expectedUci.slice(0, 2));
    const pieceNames = { p: '兵', n: '马', b: '象', r: '车', q: '后', k: '王' };
    const text = puzzle.comments?.[ply + 1]
      || (expectedUci ? `观察 ${expectedUci.slice(0, 2)} 格的${pieceNames[fallbackPiece?.type || 'p'] || '子力'}，想想它怎样配合其它棋子。` : '');
    setHintText(text || '先列出所有强制性的候选着法（将军、吃子、直接攻击），再逐一推演后果。');
  };

  const handleDemo = () => {
    if (!isYourTurn) return;
    usedHintRef.current = true;
    setUsedHint(true);
    setWrongMsg('');
    const step = applyPuzzleSolutionStep(puzzle, ply);
    setPly(step.nextPly);
    setHintText('');
    playMoveSound('move', soundEnabled);
    if (!step.solved) scheduleOpponentReply(step.nextPly);
  };

  const resetPuzzle = () => {
    clearTimeout(timerRef.current);
    setPly(0);
    setAiThinking(false);
    setWrongMsg('');
    setHintText('');
    setUsedHint(false);
  };

  const topColor = orientation === 'w' ? 'b' : 'w';
  const bottomColor = orientation === 'w' ? 'w' : 'b';
  const stripFor = (color, isBottom) => {
    const isStudent = color === puzzle.solverColor;
    return (
      <div className={`player-strip${!isSolved && position.chess.turn() === color ? ' turn-active' : ''}`}>
        <div className="player-ident">
          <span className="player-avatar" style={{ background: isStudent ? '#4f46e5' : '#7c3aed' }}>
            {isStudent ? '我' : (isBottom ? '我' : '对')}
          </span>
          <div>
            <div className="player-name-line">
              <strong>{isStudent ? `你（执${color === 'w' ? '白' : '黑'}棋）` : '解题对手'}</strong>
              {aiThinking && !isStudent && <span className="thinking-pill"><span />应招中</span>}
            </div>
            <small>{isStudent ? '找出当前局面的最佳着法' : '按预设主线自动应招'}</small>
          </div>
        </div>
        {isBottom && isSolved && <span className="tag tag-green">已解出</span>}
      </div>
    );
  };

  return (
    <div className="puzzle-player-layout">
      <div className={`board-column${fullscreen ? ' board-fullscreen-mode' : ''}`}>
        {fullscreen && (
          <button
            type="button"
            className="board-fullscreen-close"
            onClick={exitFullscreen}
            aria-label="退出全屏"
            title="退出全屏 (Esc)"
          >
            <X size={20} />
          </button>
        )}
        {stripFor(topColor, false)}
        <ChessBoard
          fen={position.fen}
          onMove={handleMove}
          interactive={isYourTurn}
          disabled={!isYourTurn}
          orientation={orientation}
          boardTheme={boardTheme}
          pieceSet={pieceSet}
          lastMove={position.lastMove}
          showMoveArrow
          label="棋谱解题棋盘"
        />
        {stripFor(bottomColor, true)}

        <div className="board-toolbar">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFlipped((v) => !v)}>
            <RotateCcw size={15} /> 翻转棋盘
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenTheme}>棋盘与棋子风格</button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={toggleFullscreen}
            aria-label={fullscreen ? '退出全屏' : '全屏显示棋盘'}
          >
            <Maximize2 size={15} /> {fullscreen ? '退出全屏' : '全屏'}
          </button>
        </div>

        <div className="puzzle-action-bar card">
          <button type="button" className="btn btn-secondary" onClick={handleHint} disabled={!isYourTurn}>
            <Lightbulb size={16} /> 提示思路
          </button>
          <button type="button" className="btn btn-secondary" onClick={handleDemo} disabled={!isYourTurn}>
            <Eye size={16} /> 演示这一步
          </button>
          <button type="button" className="btn btn-ghost" onClick={resetPuzzle} disabled={ply === 0}>
            <RotateCcw size={15} /> 重来本题
          </button>
        </div>
      </div>

      <aside className="puzzle-side">
        <section className="card puzzle-status-card">
          <div className="puzzle-tag-row">
            <span className="tag tag-green">{puzzle.category}</span>
            {puzzle.rating ? (
              <span className="muted-text">难度评分 {puzzle.rating}</span>
            ) : puzzle.levelTag ? (
              <span className="muted-text">建议 {puzzle.levelTag}</span>
            ) : null}
          </div>
          <h2 className="puzzle-title">{puzzle.title}</h2>
          <p className="puzzle-goal">
            请执<strong>{puzzle.solverColor === 'w' ? '白棋（你）' : '黑棋（你）'}</strong>找到最佳着法，对手将自动应招。
          </p>

          {isSolved ? (
            <div className="puzzle-solved-box">
              <div className="puzzle-solved-head">
                <Trophy size={22} />
                <div>
                  <strong>恭喜，解题成功！</strong>
                  <span>{usedHint ? '本次借助了提示或演示，再独立试一次巩固一下吧。' : '完全独立解出，棋感又进了一步！'}</span>
                </div>
              </div>
              {puzzle.notes && <p className="puzzle-notes-text">{puzzle.notes}</p>}
              <p className="puzzle-notes-text">制胜着法：<strong>{puzzle.sans[puzzle.uciMoves.length - 1]}</strong></p>
              <div className="two-btn-row" style={{ marginTop: 12 }}>
                <button type="button" className="btn btn-secondary" onClick={resetPuzzle}>再练一遍</button>
                <button type="button" className="btn btn-primary" disabled={index >= total - 1} onClick={onNext}>
                  下一题 <ChevronRight size={16} />
                </button>
              </div>
            </div>
          ) : (
            <>
              {wrongMsg && <div className="puzzle-wrong-banner">{wrongMsg}</div>}
              {hintText && (
                <div className="puzzle-hint-banner">
                  <Lightbulb size={16} />
                  <span>{hintText}</span>
                </div>
              )}
              <p className="tiny-note">
                {aiThinking ? '对手正在走出应对着法…' : `已走对 ${Math.ceil(ply / 2)} 回合，保持冷静继续计算。`}
              </p>
            </>
          )}
        </section>

        <section className="card side-card">
          <div className="puzzle-pager">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onPrev} disabled={index <= 0}>
              <ChevronLeft size={16} /> 上一题
            </button>
            <span>第 {index + 1} / {total} 题</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onNext} disabled={index >= total - 1}>
              下一题 <ChevronRight size={16} />
            </button>
          </div>
          <div className="moves-scroll" style={{ marginTop: 8 }}>
            <MovePairs sans={position.playedSans} />
          </div>
          {solvedStatus && !isSolved && (
            <p className="tiny-note"><CheckCircle2 size={13} style={{ verticalAlign: '-2px' }} /> 本题之前已解出过，这次当作复习。</p>
          )}
        </section>
      </aside>
    </div>
  );
}

export function PuzzleView({
  repositoryPuzzles,
  puzzlesLoading,
  boardTheme,
  pieceSet,
  soundEnabled,
  onOpenTheme,
  studentName = '',
  onPuzzleSolved,
}) {
  const solvedKey = `${SOLVED_KEY}:${encodeURIComponent(studentName || 'default')}`;
  const [solvedMap, setSolvedMap] = useState(() => {
    const scoped = loadJson(solvedKey, null);
    if (scoped && typeof scoped === 'object') return scoped;
    const map = loadJson(SOLVED_KEY, {});
    return map && typeof map === 'object' ? map : {};
  });
  const [filter, setFilter] = useState('全部');
  const [activeId, setActiveId] = useState(null);
  const [page, setPage] = useState(0);
  const [jumpText, setJumpText] = useState('');
  const PAGE_SIZE = 40;

  const allPuzzles = repositoryPuzzles;
  const categories = useMemo(() => {
    const base = ['一步杀', '两步杀', '三步杀'];
    const extras = [...new Set(allPuzzles.map((p) => p.category))].filter((c) => !base.includes(c));
    const volumes = extras.filter((c) => c.startsWith('第') && c.includes('册'));
    const others = extras.filter((c) => !volumes.includes(c));
    return ['全部', ...volumes, ...base, ...others];
  }, [allPuzzles]);

  const filtered = useMemo(() => {
    if (filter === '全部') return allPuzzles;
    return allPuzzles.filter((p) => p.category === filter);
  }, [allPuzzles, filter]);

  useEffect(() => {
    if (!filtered.length) return;
    if (!filtered.some((p) => p.id === activeId)) setActiveId(filtered[0].id);
  }, [filtered, activeId]);

  useEffect(() => { setPage(0); }, [filter]);

  const activeIndex = Math.max(0, filtered.findIndex((p) => p.id === activeId));
  const activePuzzle = filtered[activeIndex] || null;
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const pageItems = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const selectByIndex = (idx) => {
    if (idx < 0 || idx >= filtered.length) return;
    setPage(Math.floor(idx / PAGE_SIZE));
    setActiveId(filtered[idx].id);
  };

  useEffect(() => {
    try { localStorage.setItem(solvedKey, JSON.stringify(solvedMap)); } catch { /* 忽略存储上限 */ }
  }, [solvedMap, solvedKey]);

  const handleSolved = useCallback((id, quality) => {
    setSolvedMap((prev) => (prev[id] === 'clean' ? prev : { ...prev, [id]: quality }));
    onPuzzleSolved?.(id, quality);
  }, [onPuzzleSolved]);

  const solvedCount = allPuzzles.filter((p) => solvedMap[p.id]).length;

  return (
    <div className="puzzle-page">
      <MagicHeroBanner eyebrow="棋谱解题 · 魔法思维训练营" />

      <div className="study-filter-bar">
        <div className="filter-pills">
          {categories.map((cat) => {
            const count = cat === '全部' ? allPuzzles.length : allPuzzles.filter((p) => p.category === cat).length;
            return (
              <button
                type="button"
                key={cat}
                className={`filter-pill${filter === cat ? ' active' : ''}`}
                onClick={() => setFilter(cat)}
              >
                {cat}
                {count > 0 && <span>{count}</span>}
              </button>
            );
          })}
        </div>
        <span className="muted-text">
          <Trophy size={14} style={{ verticalAlign: '-2px' }} /> 已解出 {solvedCount} / {allPuzzles.length} 题
          {puzzlesLoading ? ' · 正在分批读取内置题库…' : ''}
        </span>
      </div>

      <div className="puzzle-workspace-wrap">
        <aside className="card library-panel puzzle-library">
          <div className="library-head">
            <strong>题目列表</strong>
            <small>{filtered.length} 题</small>
          </div>
          {filtered.length > PAGE_SIZE && (
            <div className="puzzle-pager-controls">
              <button type="button" disabled={safePage <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))} aria-label="上一页题号">‹</button>
              <span>{safePage + 1}/{pageCount}</span>
              <button type="button" disabled={safePage >= pageCount - 1} onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))} aria-label="下一页题号">›</button>
            </div>
          )}
          <div className="puzzle-grid">
            {pageItems.map((p) => {
              const st = solvedMap[p.id];
              const i = filtered.findIndex((item) => item.id === p.id);
              return (
                <button
                  type="button"
                  key={p.id}
                  title={`第 ${i + 1} 题 · ${p.title}`}
                  className={`puzzle-cell${p.id === activePuzzle?.id ? ' active' : ''}${st ? ' solved' : ''}`}
                  onClick={() => selectByIndex(i)}
                >
                  {st ? <CheckCircle2 size={14} /> : <Swords size={13} />}
                  <span>{i + 1}</span>
                </button>
              );
            })}
          </div>
          {filtered.length > 0 && (
            <form
              className="puzzle-jump-row"
              onSubmit={(e) => {
                e.preventDefault();
                const target = Number(jumpText);
                if (Number.isFinite(target) && target >= 1) {
                  selectByIndex(Math.min(filtered.length, Math.floor(target)) - 1);
                  setJumpText('');
                }
              }}
            >
              <input
                type="number"
                min={1}
                max={filtered.length}
                value={jumpText}
                placeholder={`1–${filtered.length}`}
                onChange={(e) => setJumpText(e.target.value)}
                aria-label="跳转题号"
              />
              <button type="submit" className="btn btn-secondary btn-sm">跳转</button>
            </form>
          )}
          {!puzzlesLoading && !filtered.length && (
            <div className="empty-state">
              当前分类还没有题目，题库统一由后台在仓库 public/puzzles 目录更新。
            </div>
          )}
        </aside>

        {activePuzzle ? (
          <PuzzlePlayer
            key={activePuzzle.id}
            puzzle={activePuzzle}
            index={activeIndex}
            total={filtered.length}
            solvedStatus={solvedMap[activePuzzle.id]}
            onSolved={handleSolved}
            onPrev={() => { if (activeIndex > 0) selectByIndex(activeIndex - 1); }}
            onNext={() => { if (activeIndex < filtered.length - 1) selectByIndex(activeIndex + 1); }}
            boardTheme={boardTheme}
            pieceSet={pieceSet}
            soundEnabled={soundEnabled}
            onOpenTheme={onOpenTheme}
          />
        ) : (
          <div className="card empty-puzzle-card">
            <Swords size={32} />
            <h2>{puzzlesLoading ? '正在加载内置题库…' : '该分类暂无题目'}</h2>
            <p className="muted-text">你可以切换到“全部”，或等待后台更新该分类题库。</p>
          </div>
        )}
      </div>
    </div>
  );
}
