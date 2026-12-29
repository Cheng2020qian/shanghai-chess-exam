import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crown, Palette, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import { ExamView } from './components/ExamView.jsx';
import { StudyView } from './components/StudyView.jsx';
import { RulesView } from './components/RulesView.jsx';
import { PuzzleView } from './components/PuzzleView.jsx';
import { gamesToPuzzles } from './domain/puzzle.js';
import { ThemeModal } from './components/ThemeModal.jsx';
import { ConfirmDialog } from './components/ConfirmDialog.jsx';
import { BOARD_THEMES, GRADE_LABELS, HOUSE_META, LEVELS, PIECE_SETS, getLevel } from './domain/levels.js';
import {
  confirmPromotion,
  createExamSession,
  offerDraw,
  playExamMove,
  resignExamSession,
  startNextRound,
  tickExamClock,
} from './domain/exam.js';
import { replayGame } from './domain/game.js';
import { getOpeningBookMoves, parsePgnCollection, splitPgnGames } from './domain/pgn.js';
import { chooseEngineMove, getProfileForOpponent } from './engine/stockfishClient.js';
import { playMoveSound } from './utils/sound.js';

const STORAGE_KEY = 'sh-chess-exam:v3';
const BASE = import.meta.env.BASE_URL || './';

function loadSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function buildInitialState() {
  const saved = loadSaved() || {};
  let activeExam = saved.activeExam || null;
  if (activeExam?.status === 'playing') {
    activeExam = {
      ...activeExam,
      game: { ...activeExam.game, lastTickAt: activeExam.game.result ? activeExam.game.lastTickAt : Date.now() },
    };
  }
  return {
    currentGradeId: saved.currentGradeId || 'none',
    boardTheme: BOARD_THEMES.some((t) => t.id === saved.boardTheme) ? saved.boardTheme : 'gryffindor',
    pieceSet: PIECE_SETS.some((s) => s.id === saved.pieceSet) ? saved.pieceSet : 'wizard',
    soundEnabled: saved.soundEnabled !== false,
    promotions: Array.isArray(saved.promotions) ? saved.promotions : [],
    activeExam,
  };
}

function soundKindForMove(game, move) {
  if (game.result) return 'end';
  if (move?.captured) return 'capture';
  const { chess } = replayGame(game.initialFen, game.moves);
  return chess.isCheck() ? 'check' : 'move';
}

export default function App() {
  const [initial] = useState(buildInitialState);
  const [tab, setTab] = useState('exam');
  const [selectedLevelId, setSelectedLevelId] = useState(initial.activeExam?.levelId || 'none');
  const [currentGradeId, setCurrentGradeId] = useState(initial.currentGradeId);
  const [boardTheme, setBoardTheme] = useState(initial.boardTheme);
  const [pieceSet, setPieceSet] = useState(initial.pieceSet);
  const [soundEnabled, setSoundEnabled] = useState(initial.soundEnabled);
  const [promotions, setPromotions] = useState(initial.promotions);
  const [activeExam, setActiveExam] = useState(initial.activeExam);
  const examRef = useRef(activeExam);
  examRef.current = activeExam;


  const [repositoryGames, setRepositoryGames] = useState([]);
  const [importedGames, setImportedGames] = useState([]);
  const [pgnLoading, setPgnLoading] = useState(true);
  const [repositoryPuzzles, setRepositoryPuzzles] = useState([]);
  const [puzzlesLoading, setPuzzlesLoading] = useState(true);
  const [themeOpen, setThemeOpen] = useState(false);
  const [dialog, setDialog] = useState(null);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  const notify = useCallback((text) => {
    setToast({ id: Date.now(), text });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        currentGradeId, boardTheme, pieceSet, soundEnabled, promotions, activeExam,
      }));
    } catch {
      // 存储空间不足时保持当前内存状态可用
    }
  }, [currentGradeId, boardTheme, pieceSet, soundEnabled, promotions, activeExam]);

  useEffect(() => {
    let cancelled = false;
    async function loadPgnLibrary() {
      setPgnLoading(true);
      try {
        const manifestRes = await fetch(`${BASE}pgn/manifest.json`);
        if (!manifestRes.ok) throw new Error('manifest 读取失败');
        const manifest = await manifestRes.json();
        const results = await Promise.all(
          (manifest.collections || []).map(async (collection) => {
            const res = await fetch(`${BASE}pgn/${collection.file}`);
            if (!res.ok) throw new Error(`${collection.file} 读取失败`);
            const text = await res.text();
            const { games } = parsePgnCollection(text);
            return games.map((game) => ({
              ...game,
              id: `${collection.id}-${game.id}`,
              category: collection.category || '名局精讲',
              collectionId: collection.id,
              levelTag: game.levelTag || collection.levelRange || '',
            }));
          }),
        );
        if (!cancelled) setRepositoryGames(results.flat());
      } catch {
        if (!cancelled) notify('仓库棋谱读取失败，可在“棋谱研习”手动导入 PGN');
      } finally {
        if (!cancelled) setPgnLoading(false);
      }
    }
    loadPgnLibrary();
    return () => { cancelled = true; };
  }, [notify]);

  useEffect(() => {
    let cancelled = false;
    async function loadPuzzles() {
      setPuzzlesLoading(true);
      try {
        const manifestRes = await fetch(`${BASE}puzzles/manifest.json`);
        if (!manifestRes.ok) throw new Error('puzzle manifest 读取失败');
        const manifest = await manifestRes.json();
        const results = await Promise.all(
          (manifest.collections || []).map(async (collection) => {
            const res = await fetch(`${BASE}puzzles/${collection.file}`);
            if (!res.ok) throw new Error(`${collection.file} 读取失败`);
            const text = await res.text();
            const chunks = splitPgnGames(text);
            // 大题库分批解析并让步给浏览器渲染，避免一次性阻塞主线程约2秒
            const allGames = [];
            for (let i = 0; i < chunks.length; i += 100) {
              const { games } = parsePgnCollection(chunks.slice(i, i + 100).join('\n\n'));
              allGames.push(...games);
              await new Promise((resolve) => setTimeout(resolve, 0));
            }
            return gamesToPuzzles(allGames, { idPrefix: `repo-${collection.id}`, fallbackCategory: collection.category || '杀王练习', source: 'repo' });
          }),
        );
        if (!cancelled) setRepositoryPuzzles(results.flat());
      } catch {
        if (!cancelled) notify('内置解题题库读取失败，可手动导入解题 PGN');
      } finally {
        if (!cancelled) setPuzzlesLoading(false);
      }
    }
    loadPuzzles();
    return () => { cancelled = true; };
  }, [notify]);

  // AI 对手回合：调用本地 Stockfish 引擎并应用着法
  const isAiTurn = Boolean(
    activeExam
    && activeExam.status === 'playing'
    && !activeExam.game.result
    && activeExam.game.turn !== activeExam.game.playerColor,
  );
  const aiPlyCount = activeExam?.game.moves.length || 0;
  const aiExamId = activeExam?.id;

  useEffect(() => {
    if (!isAiTurn || !activeExam) return undefined;
    let cancelled = false;
    const sessionSnapshot = activeExam;
    const { game } = sessionSnapshot;
    const level = getLevel(sessionSnapshot.levelId);
    const profile = getProfileForOpponent(level, game.opponentRating);
    const bookMoves = getOpeningBookMoves([...importedGames, ...repositoryGames], game.uciMoves);
    const startedAt = Date.now();

    chooseEngineMove({
      initialFen: game.initialFen,
      uciMoves: game.uciMoves,
      fen: replayGame(game.initialFen, game.moves).chess.fen(),
      profile,
      bookMoves,
    }).then(async (result) => {
      const minDelay = 550;
      const waitMs = Math.max(0, minDelay - (Date.now() - startedAt));
      if (waitMs) await new Promise((resolve) => setTimeout(resolve, waitMs));
      if (cancelled || !result?.move) return;
      const uci = result.move;
      const moveObj = {
        from: uci.slice(0, 2),
        to: uci.slice(2, 4),
        ...(uci.length > 4 ? { promotion: uci.slice(4, 5) } : {}),
      };
      const current = examRef.current;
      if (!current || current.id !== sessionSnapshot.id || current.status !== 'playing') return;
      if (current.game.moves.length !== game.moves.length || current.game.turn === current.game.playerColor) return;
      const applied = playExamMove(current, moveObj, Date.now());
      if (applied.move) {
        examRef.current = applied.session;
        setActiveExam(applied.session);
        playMoveSound(soundKindForMove(applied.session.game, applied.move), soundEnabled);
      }
    }).catch(() => {});

    return () => { cancelled = true; };
  }, [isAiTurn, aiExamId, aiPlyCount, activeExam?.game.turn, importedGames, repositoryGames, soundEnabled]);

  // 棋钟计时：每 250ms 结算一次增量
  useEffect(() => {
    if (!activeExam || activeExam.status !== 'playing' || activeExam.game.result) return undefined;
    const timer = setInterval(() => {
      const current = examRef.current;
      if (!current || current.status !== 'playing' || current.game.result) return;
      const next = tickExamClock(current, Date.now());
      if (next !== current) {
        examRef.current = next;
        setActiveExam(next);
        if (next.status !== 'playing') playMoveSound('end', soundEnabled);
      }
    }, 250);
    return () => clearInterval(timer);
  }, [activeExam?.status, activeExam?.game.result, soundEnabled]);

  const handleStartExam = (levelId, clockMinutes) => {
    const launch = () => {
      const session = createExamSession(levelId, { clockMinutes });
      setActiveExam(session);
      setSelectedLevelId(levelId);
      notify(`已创建 ${getLevel(levelId).grade}升${getLevel(levelId).nextGrade} 模拟赛，第1轮开始`);
    };
    if (activeExam && activeExam.status === 'playing' && (activeExam.levelId !== levelId || activeExam.game.moves.length > 0)) {
      setDialog({
        title: '开始新的模拟将替换当前进度',
        body: `当前有一场进行中的模拟（第 ${activeExam.tournament.currentRound} 轮）。重新开始会清空该场未完成的比赛进度，是否继续？`,
        confirmText: '开始新模拟',
        danger: true,
        onConfirm: launch,
      });
    } else {
      launch();
    }
  };

  const handlePlayerMove = (move) => {
    const current = examRef.current;
    if (!current || current.status !== 'playing') return false;
    const result = playExamMove(current, move, Date.now());
    if (!result.move) {
      if (result.error) notify(result.error);
      return false;
    }
    examRef.current = result.session;
    setActiveExam(result.session);
    playMoveSound(soundKindForMove(result.session.game, result.move), soundEnabled);
    return true;
  };

  const handleConfirmPromotion = () => {
    if (!activeExam) return;
    const result = confirmPromotion(activeExam);
    if (!result.ok) {
      notify(result.error);
      return;
    }
    setCurrentGradeId(result.nextGradeId);
    setPromotions((prev) => [...prev, result.record]);
    setActiveExam(result.session);
    playMoveSound('end', soundEnabled);
    notify(`已确认升级至 ${result.record.toGrade}，可继续挑战下一级`);
  };

  const handleImportFiles = async (files) => {
    const added = [];
    let failed = 0;
    for (const file of files) {
      try {
        const text = await file.text();
        const { games, errors } = parsePgnCollection(text);
        failed += errors.length;
        games.forEach((game, index) => {
          added.push({
            ...game,
            id: `import-${Date.now()}-${index}-${game.id}`,
            category: '本机导入',
            levelTag: game.levelTag || file.name.replace(/\.(pgn|txt)$/i, ''),
          });
        });
      } catch {
        failed += 1;
      }
    }
    if (added.length) {
      setImportedGames((prev) => [...added, ...prev]);
      notify(`已导入 ${added.length} 盘棋谱${failed ? `，${failed} 盘格式有误已跳过` : ''}`);
    } else {
      notify('未解析到有效棋谱，请检查 PGN 格式');
    }
  };

  const examProfile = useMemo(() => ({
    currentGradeLabel: GRADE_LABELS[currentGradeId] || currentGradeId,
    promotions,
    boardTheme,
    pieceSet,
    activeExam,
  }), [currentGradeId, promotions, boardTheme, pieceSet, activeExam]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => setTab('exam')}>
          <span className="brand-mark"><Crown size={21} /></span>
          <span className="brand-text">
            <strong>Chase ME</strong>
            <small>上海升级赛模拟练习</small>
          </span>
        </button>

        <nav className="main-nav" aria-label="主导航">
          {[
            ['exam', '考级模拟'],
            ['puzzle', '棋谱解题'],
            ['study', '棋谱研习'],
            ['rules', '赛制说明'],
          ].map(([id, label]) => (
            <button
              type="button"
              key={id}
              className={`nav-tab${tab === id ? ' active' : ''}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="topbar-actions">
          <label className="top-select-chip house-select-chip" title="选择学院，联动切换横幅与棋盘配色">
            <Crown size={14} />
            <select
              aria-label="选择学院"
              value={HOUSE_META[boardTheme] ? boardTheme : 'gryffindor'}
              onChange={(e) => {
                setBoardTheme(e.target.value);
                setPieceSet('wizard');
                notify(`已切换至${HOUSE_META[e.target.value].shortName}，棋子同步为魔法石像棋`);
              }}
            >
              {Object.values(HOUSE_META).map((h) => (
                <option key={h.id} value={h.id}>{h.shortName} {h.enName}</option>
              ))}
            </select>
          </label>
          <label className="top-select-chip grade-chip" title="选择当前级位，显示对应应升级的级别">
            <ShieldCheck size={15} />
            <select
              aria-label="选择当前级位"
              value={currentGradeId}
              onChange={(e) => {
                const id = e.target.value;
                const lv = getLevel(id);
                setCurrentGradeId(id);
                setSelectedLevelId(id);
                notify(`当前级位设为${lv.grade}，对应应升级为：${lv.nextGrade}`);
              }}
            >
              {LEVELS.map((l) => (
                <option key={l.id} value={l.id}>{l.grade} → 升{l.nextGrade}</option>
              ))}
            </select>
          </label>
          <button type="button" className="top-icon-btn" onClick={() => setThemeOpen(true)} title="棋盘与棋子风格">
            <Palette size={18} /><span>外观</span>
          </button>
          <button
            type="button"
            className="top-icon-btn icon-only"
            onClick={() => setSoundEnabled((v) => !v)}
            title={soundEnabled ? '关闭走子音效' : '开启走子音效'}
            aria-label={soundEnabled ? '关闭走子音效' : '开启走子音效'}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
        </div>
      </header>

      {tab === 'exam' && (
        <ExamView
          profile={examProfile}
          selectedLevelId={selectedLevelId}
          onSelectLevel={setSelectedLevelId}
          onStartExam={handleStartExam}
          onNextRound={() => setActiveExam((prev) => (prev ? startNextRound(prev) : prev))}
          onPlayerMove={handlePlayerMove}
          onResign={() => {
            setDialog({
              title: '确认认输本局？',
              body: '本局将记为负（0 分），并计入本场模拟积分。',
              confirmText: '确认认输',
              danger: true,
              onConfirm: () => {
                setActiveExam((prev) => (prev ? resignExamSession(prev) : prev));
                playMoveSound('end', soundEnabled);
              },
            });
          }}
          onOfferDraw={() => {
            setActiveExam((prev) => {
              if (!prev) return prev;
              const result = offerDraw(prev);
              notify(result.message);
              if (result.accepted) playMoveSound('end', soundEnabled);
              return result.session;
            });
          }}
          onConfirmPromotion={() => {
            setDialog({
              title: '确认升级至下一级？',
              body: `已满足 ${getLevel(activeExam.levelId).rounds} 轮完赛且达到升级分数线。确认后本机档案级位将更新为 ${getLevel(activeExam.levelId).nextGrade}。`,
              confirmText: '确认升级',
              onConfirm: handleConfirmPromotion,
            });
          }}
          onRestartExam={(levelId, clockMinutes) => handleStartExam(levelId, clockMinutes)}
          onOpenTheme={() => setThemeOpen(true)}
          onBoardThemeChange={setBoardTheme}
          onNotify={notify}
        />
      )}

      {tab === 'puzzle' && (
        <PuzzleView
          repositoryPuzzles={repositoryPuzzles}
          puzzlesLoading={puzzlesLoading}
          boardTheme={boardTheme}
          pieceSet={pieceSet}
          soundEnabled={soundEnabled}
          onOpenTheme={() => setThemeOpen(true)}
          onNotify={notify}
        />
      )}

      {tab === 'study' && (
        <StudyView
          repositoryGames={repositoryGames}
          importedGames={importedGames}
          loading={pgnLoading}
          boardTheme={boardTheme}
          pieceSet={pieceSet}
          onImportFiles={handleImportFiles}
          onOpenTheme={() => setThemeOpen(true)}
          onNotify={notify}
        />
      )}

      {tab === 'rules' && (
        <RulesView
          onSelectLevelAndGo={(levelId) => {
            setSelectedLevelId(levelId);
            setTab('exam');
          }}
        />
      )}

      <footer className="site-footer">
        <span>免责声明：Chase ME 仅供个人学习与棋艺交流使用，非商业用途。所有模拟对局、AI 棋力参考、棋谱解题反馈与升级记录均为练习辅助，不代表官方考级成绩或证书效力。</span>
        <span>赛制参考《2027年1月上海市国际象棋升级赛规程（试行）》 · 正式考试信息以官方通知为准</span>
      </footer>

      {themeOpen && (
        <ThemeModal
          boardTheme={boardTheme}
          pieceSet={pieceSet}
          onChange={(patch) => {
            if (patch.boardTheme) setBoardTheme(patch.boardTheme);
            if (patch.pieceSet) setPieceSet(patch.pieceSet);
          }}
          onClose={() => setThemeOpen(false)}
        />
      )}
      <ConfirmDialog dialog={dialog} onCancel={() => setDialog(null)} />
      {toast && (
        <div className="toast" role="status">{toast.text}</div>
      )}
    </div>
  );
}
