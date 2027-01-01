import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crown, LogOut, Palette, ShieldCheck, UserRound, Volume2, VolumeX } from 'lucide-react';
import { ExamView } from './components/ExamView.jsx';
import { StudyView } from './components/StudyView.jsx';
import { RulesView } from './components/RulesView.jsx';
import { PuzzleView } from './components/PuzzleView.jsx';
import { AdminView } from './components/AdminView.jsx';
import { LoginScreen } from './components/LoginScreen.jsx';
import { gamesToPuzzles } from './domain/puzzle.js';
import { ThemeModal } from './components/ThemeModal.jsx';
import { ConfirmDialog } from './components/ConfirmDialog.jsx';
import { BadgeIcon } from './components/BadgeIcon.jsx';
import { BadgeBoxModal, BadgeUnlockToast } from './components/BadgeBoxModal.jsx';
import {
  BADGES,
  applyExamHistory,
  applyPuzzleSolved,
  applyStudyProgress,
  computeMetrics,
  getUnlockedBadgeIds,
  mergeGrowth,
  pickFeaturedBadge,
} from './domain/badges.js';
import { BOARD_THEMES, GRADE_LABELS, LEVELS, PIECE_SETS, getLevel } from './domain/levels.js';
import {
  confirmPromotion,
  createExamSession,
  getExamScore,
  offerDraw,
  playExamMove,
  resignExamSession,
  startNextRound,
  tickExamClock,
} from './domain/exam.js';
import { replayGame } from './domain/game.js';
import { getOpeningBookMoves, parsePgnCollection, splitPgnGames } from './domain/pgn.js';
import { chooseEngineMove, getProfileForOpponent, preloadEngine } from './engine/stockfishClient.js';
import { playMoveSound } from './utils/sound.js';
import { getSessionUser, getStudentProfile, logoutStudent, saveStudentProfile } from './utils/profiles.js';
import { clearAdminHash, isAdminEntry } from './utils/adminEntry.js';

const BASE = import.meta.env.BASE_URL || './';

function buildInitialState(currentUser) {
  const saved = getStudentProfile(currentUser) || {};
  let activeExam = saved.activeExam || null;
  if (activeExam) {
    activeExam = {
      ...activeExam,
      studentName: currentUser,
      game: {
        ...activeExam.game,
        playerName: currentUser,
        lastTickAt: activeExam.status === 'playing' && !activeExam.game.result ? Date.now() : activeExam.game.lastTickAt,
      },
    };
  }
  const promotions = Array.isArray(saved.promotions) ? saved.promotions : [];
  const examRecords = Array.isArray(saved.examRecords) ? saved.examRecords : [];
  const growth = mergeGrowth(saved.growth);
  // 老档案升级：首次进入时把已达成的考级/升级类徽章一并点亮（不弹窗打扰）
  const unlockedBadges = [...new Set([...(saved.unlockedBadges || []), ...getUnlockedBadgeIds(computeMetrics(growth, examRecords, promotions))])];
  return {
    currentGradeId: saved.currentGradeId || 'none',
    boardTheme: BOARD_THEMES.some((t) => t.id === saved.boardTheme) ? saved.boardTheme : 'gryffindor',
    pieceSet: PIECE_SETS.some((s) => s.id === saved.pieceSet) ? saved.pieceSet : 'wizard',
    soundEnabled: saved.soundEnabled !== false,
    promotions,
    examRecords,
    activeExam,
    growth,
    unlockedBadges,
    seenBadges: Array.isArray(saved.seenBadges) ? saved.seenBadges : [],
    featuredBadgeId: saved.featuredBadgeId || null,
  };
}

function soundKindForMove(game, move) {
  if (game.result) return 'end';
  if (move?.captured) return 'capture';
  const { chess } = replayGame(game.initialFen, game.moves);
  return chess.isCheck() ? 'check' : 'move';
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(() => getSessionUser());
  const [adminOpen, setAdminOpen] = useState(() => isAdminEntry());
  const [profileVersion, setProfileVersion] = useState(0);

  // 浏览器地址栏切换到 #admin 时也可直接进入后台
  useEffect(() => {
    const syncAdminEntry = () => {
      if (isAdminEntry()) setAdminOpen(true);
    };
    window.addEventListener('hashchange', syncAdminEntry);
    return () => window.removeEventListener('hashchange', syncAdminEntry);
  }, []);

  if (adminOpen) {
    return (
      <AdminView
        onClose={() => {
          clearAdminHash();
          setAdminOpen(false);
          setProfileVersion((v) => v + 1);
        }}
        onDataChanged={() => setProfileVersion((v) => v + 1)}
      />
    );
  }

  if (!currentUser) {
    return (
      <LoginScreen
        onLogin={(name) => setCurrentUser(name)}
      />
    );
  }

  return (
    <MainApp
      key={`${currentUser}:${profileVersion}`}
      currentUser={currentUser}
      onLogout={() => {
        logoutStudent();
        setCurrentUser(null);
      }}
    />
  );
}

function MainApp({ currentUser, onLogout }) {
  const [initial] = useState(() => buildInitialState(currentUser));
  const [tab, setTab] = useState('exam');
  const [selectedLevelId, setSelectedLevelId] = useState(initial.activeExam?.levelId || initial.currentGradeId || 'none');
  const [currentGradeId, setCurrentGradeId] = useState(initial.currentGradeId);
  const [boardTheme, setBoardTheme] = useState(initial.boardTheme);
  const [pieceSet, setPieceSet] = useState(initial.pieceSet);
  const [soundEnabled, setSoundEnabled] = useState(initial.soundEnabled);
  const [promotions, setPromotions] = useState(initial.promotions);
  const [examRecords, setExamRecords] = useState(initial.examRecords);
  const [growth, setGrowth] = useState(initial.growth);
  const [unlockedBadges, setUnlockedBadges] = useState(initial.unlockedBadges);
  const [seenBadges, setSeenBadges] = useState(initial.seenBadges);
  const [featuredBadgeId, setFeaturedBadgeId] = useState(initial.featuredBadgeId);
  const [badgeBoxOpen, setBadgeBoxOpen] = useState(false);
  const [pendingUnlocks, setPendingUnlocks] = useState([]);
  const prevPendingCountRef = useRef(0);
  const unlockToastTimer = useRef(null);
  const [activeExam, setActiveExam] = useState(initial.activeExam);
  const examRef = useRef(activeExam);
  examRef.current = activeExam;

  const [repositoryGames, setRepositoryGames] = useState([]);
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
    saveStudentProfile(currentUser, {
      currentGradeId, boardTheme, pieceSet, soundEnabled, promotions, examRecords, activeExam,
      growth, unlockedBadges, seenBadges, featuredBadgeId,
    });
  }, [currentUser, currentGradeId, boardTheme, pieceSet, soundEnabled, promotions, examRecords, activeExam, growth, unlockedBadges, seenBadges, featuredBadgeId]);

  const badgeMetrics = useMemo(() => computeMetrics(growth, examRecords, promotions), [growth, examRecords, promotions]);

  // 考级每轮结算后同步胜/和/负与连胜成长统计
  useEffect(() => {
    setGrowth((prev) => applyExamHistory(prev, activeExam));
  }, [activeExam]);

  // 统一检查徽章解锁：新解锁时点亮并存入待庆祝队列
  useEffect(() => {
    const nowUnlocked = getUnlockedBadgeIds(badgeMetrics);
    const fresh = nowUnlocked.filter((id) => !unlockedBadges.includes(id));
    if (!fresh.length) return;
    setUnlockedBadges(nowUnlocked);
    setPendingUnlocks((prev) => {
      const existing = new Set(prev.map((b) => b.id));
      const items = fresh.filter((id) => !existing.has(id)).map((id) => BADGES.find((b) => b.id === id)).filter(Boolean);
      return [...prev, ...items];
    });
  }, [badgeMetrics, unlockedBadges]);

  useEffect(() => {
    if (prevPendingCountRef.current === 0 && pendingUnlocks.length > 0) {
      playMoveSound('win', soundEnabled);
      clearTimeout(unlockToastTimer.current);
      unlockToastTimer.current = setTimeout(() => setPendingUnlocks([]), 9000);
    }
    prevPendingCountRef.current = pendingUnlocks.length;
  }, [pendingUnlocks, soundEnabled]);

  useEffect(() => () => clearTimeout(unlockToastTimer.current), []);

  const handlePuzzleSolved = useCallback((id, quality) => {
    setGrowth((prev) => applyPuzzleSolved(prev, id, quality));
  }, []);

  const handleStudyGame = useCallback((gameId) => {
    setGrowth((prev) => applyStudyProgress(prev, gameId));
  }, []);

  const handleMarkBadgesSeen = useCallback(() => {
    setSeenBadges((prev) => {
      const merged = new Set([...prev, ...unlockedBadges]);
      return merged.size === prev.length ? prev : [...merged];
    });
  }, [unlockedBadges]);

  const effectiveFeaturedId = pickFeaturedBadge(unlockedBadges, featuredBadgeId);
  const featuredBadgeObj = BADGES.find((b) => b.id === effectiveFeaturedId) || null;
  const hasUnseenBadges = unlockedBadges.some((id) => !seenBadges.includes(id));

  // 每场考级首次完赛时写入该学生的历史考级记录
  useEffect(() => {
    if (!activeExam || (activeExam.status !== 'finished' && activeExam.status !== 'promoted')) return;
    const level = getLevel(activeExam.levelId);
    const score = getExamScore(activeExam);
    if (examRecords.some((r) => r.examId === activeExam.id)) return;
    setExamRecords((prev) => (prev.some((r) => r.examId === activeExam.id) ? prev : [
      ...prev,
      {
        examId: activeExam.id,
        levelId: activeExam.levelId,
        score,
        targetScore: level.targetScore,
        rounds: level.rounds,
        passed: score >= level.targetScore,
        finishedAt: Date.now(),
      },
    ]));
  }, [activeExam, examRecords]);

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
        if (!cancelled) notify('线上棋谱读取失败，请检查网络或仓库 public/pgn 题库配置');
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
        if (!cancelled) notify('内置解题题库读取失败，请检查仓库 public/puzzles 配置');
      } finally {
        if (!cancelled) setPuzzlesLoading(false);
      }
    }
    loadPuzzles();
    return () => { cancelled = true; };
  }, [notify]);

  const isAiTurn = Boolean(
    activeExam
    && activeExam.status === 'playing'
    && !activeExam.game.result
    && activeExam.game.turn !== activeExam.game.playerColor,
  );
  const aiPlyCount = activeExam?.game.moves.length || 0;
  const aiExamId = activeExam?.id;

  // 页面进入后后台预热本地引擎，避免首局第一步临时下载编译 wasm
  useEffect(() => {
    const timer = setTimeout(() => { preloadEngine(); }, 600);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!isAiTurn || !activeExam) return undefined;
    let cancelled = false;
    const sessionSnapshot = activeExam;
    const { game } = sessionSnapshot;
    const level = getLevel(sessionSnapshot.levelId);
    const profile = getProfileForOpponent(level, game.opponentRating);
    const bookMoves = getOpeningBookMoves(repositoryGames, game.uciMoves);
    const startedAt = Date.now();

    chooseEngineMove({
      initialFen: game.initialFen,
      uciMoves: game.uciMoves,
      fen: replayGame(game.initialFen, game.moves).chess.fen(),
      profile,
      bookMoves,
    }).then(async (result) => {
      // 保留极短落子辨识间隔（200ms），避免引擎秒算却人为等待造成“卡顿感”
      const minDelay = 200;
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
  }, [isAiTurn, aiExamId, aiPlyCount, activeExam?.game.turn, repositoryGames, soundEnabled]);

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
      const session = createExamSession(levelId, { clockMinutes, studentName: currentUser });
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
    playMoveSound('win', soundEnabled);
    notify(`已确认升级至 ${result.record.toGrade}，可继续挑战下一级`);
  };

  const examProfile = useMemo(() => ({
    currentGradeLabel: GRADE_LABELS[currentGradeId] || currentGradeId,
    promotions,
    boardTheme,
    pieceSet,
    soundEnabled,
    activeExam,
  }), [currentGradeId, promotions, boardTheme, pieceSet, soundEnabled, activeExam]);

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
          <span className="top-user-chip" title="当前登录选手（切换选手请退出登录）">
            <UserRound size={14} /> <span className="top-user-name">{currentUser}</span>
            {featuredBadgeObj && <BadgeIcon badge={featuredBadgeObj} unlocked size={24} className="worn-mini-badge" />}
          </span>
          <button
            type="button"
            className={`top-badge-btn${hasUnseenBadges ? ' has-new' : ''}`}
            onClick={() => { setBadgeBoxOpen(true); setPendingUnlocks([]); }}
            title="打开魔法徽章收藏盒"
            aria-label={`打开徽章盒，已解锁${unlockedBadges.length}枚`}
          >
            <BadgeIcon badge={featuredBadgeObj || BADGES[0]} unlocked={Boolean(featuredBadgeObj)} size={24} />
            <span className="top-badge-label">徽章盒</span>
            <em>{unlockedBadges.length}</em>
            {hasUnseenBadges && <i className="badge-unread-dot" aria-hidden="true" />}
          </button>
          <label className="top-select-chip grade-chip" title="选择当前级位，切换对应考级页面">
            <ShieldCheck size={15} />
            <select
              aria-label="选择当前级位"
              value={selectedLevelId}
              onChange={(e) => {
                const id = e.target.value;
                const lv = getLevel(id);
                setSelectedLevelId(id);
                setCurrentGradeId(id);
                notify(`已切换至${lv.grade}考级页面，目标升级：${lv.nextGrade}`);
              }}
            >
              {LEVELS.map((l) => (
                <option key={l.id} value={l.id}>{l.grade} → 升{l.nextGrade}</option>
              ))}
            </select>
          </label>
          <button type="button" className="top-icon-btn" onClick={() => setThemeOpen(true)} title="学院与棋盘棋子风格">
            <Palette size={18} /><span>外观</span>
          </button>
          <button
            type="button"
            className="top-icon-btn icon-only"
            onClick={() => setSoundEnabled((v) => !v)}
            title={soundEnabled ? '关闭咒语落子音效' : '开启咒语落子音效'}
            aria-label={soundEnabled ? '关闭走子音效' : '开启走子音效'}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button type="button" className="top-icon-btn icon-only" onClick={onLogout} title="退出登录 / 切换选手" aria-label="退出登录">
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {tab === 'exam' && (
        <ExamView
          profile={examProfile}
          studentName={currentUser}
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
                playMoveSound('loss', soundEnabled);
              },
            });
          }}
          onOfferDraw={() => {
            setActiveExam((prev) => {
              if (!prev) return prev;
              const result = offerDraw(prev);
              notify(result.message);
              if (result.accepted) playMoveSound('draw', soundEnabled);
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
          studentName={currentUser}
          onPuzzleSolved={handlePuzzleSolved}
        />
      )}

      {tab === 'study' && (
        <StudyView
          repositoryGames={repositoryGames}
          loading={pgnLoading}
          boardTheme={boardTheme}
          pieceSet={pieceSet}
          onOpenTheme={() => setThemeOpen(true)}
          onNotify={notify}
          onStudyGame={handleStudyGame}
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
            if (patch.boardTheme) {
              setBoardTheme(patch.boardTheme);
              setPieceSet('wizard');
            }
            if (patch.pieceSet) setPieceSet(patch.pieceSet);
          }}
          onClose={() => setThemeOpen(false)}
        />
      )}
      {badgeBoxOpen && (
        <BadgeBoxModal
          studentName={currentUser}
          metrics={badgeMetrics}
          unlockedIds={unlockedBadges}
          featuredId={effectiveFeaturedId}
          onSelectFeatured={(id) => { setFeaturedBadgeId(id); notify('已佩戴到姓名旁'); }}
          onMarkSeen={handleMarkBadgesSeen}
          onClose={() => setBadgeBoxOpen(false)}
        />
      )}
      {!badgeBoxOpen && (
        <BadgeUnlockToast
          badges={pendingUnlocks}
          onOpenBox={() => { setBadgeBoxOpen(true); setPendingUnlocks([]); }}
          onDismiss={() => { setPendingUnlocks([]); handleMarkBadgesSeen(); }}
        />
      )}
      <ConfirmDialog dialog={dialog} onCancel={() => setDialog(null)} />
      {toast && (
        <div className="toast" role="status">{toast.text}</div>
      )}
    </div>
  );
}
