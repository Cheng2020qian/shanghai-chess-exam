import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  ChevronRight,
  Clock,
  Download,
  Flag,
  Handshake,
  MapPin,
  Palette,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { BOARD_THEMES, getLevel, HOUSE_META, SOURCE_META } from '../domain/levels.js';
import { buildPgnFromGame, formatClock, replayGame } from '../domain/game.js';
import { canConfirmPromotion, getExamScore } from '../domain/exam.js';
import { getPlayerMap, getStandings, getStudentPairing, STUDENT_ID } from '../domain/tournament.js';
import { ChessBoard, pieceSrc } from './ChessBoard.jsx';
import { SpellResultOverlay } from './SpellResultOverlay.jsx';
import { downloadText, copyText } from '../utils/files.js';

function scoreLabel(score) {
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}

function roundTimeLabel(level, round) {
  if (!level.roundTimes?.length) return '';
  return level.roundTimes[Math.min(round - 1, level.roundTimes.length - 1)] || '';
}

function FxDemoCard({ onPreview, compact = false }) {
  return (
    <section className={`card fx-demo-card${compact ? ' fx-demo-compact' : ''}`}>
      <div className="fx-demo-head">
        <Sparkles size={17} />
        <div>
          <strong>比赛结算魔法特效（Demo 预览）</strong>
          <span>点击按钮即可查看对应咒语动画与配音效果</span>
        </div>
      </div>
      <div className="fx-demo-buttons">
        <button type="button" className="btn btn-primary btn-sm" onClick={() => onPreview('win')}>预览胜利 · 守护神咒</button>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => onPreview('draw')}>预览和棋 · 时间转换</button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onPreview('loss')}>预览惜败 · 昏昏倒地</button>
      </div>
    </section>
  );
}

function ExamSetup({ level, clockMinutes, onClockChange, onStart, activeSession, onResume, onPreviewFx }) {
  return (
    <div className="setup-stack">
      {activeSession && activeSession.status !== 'promoted' && (
        <div className="resume-banner">
          <div>
            <strong>有一场进行中的模拟：{getLevel(activeSession.levelId).grade}升{getLevel(activeSession.levelId).nextGrade}</strong>
            <span>当前第 {activeSession.tournament.currentRound} 轮，积分 {scoreLabel(getExamScore(activeSession))} 分，进度已保存在本机。</span>
          </div>
          <button type="button" className="btn btn-secondary" onClick={onResume}>回到这场模拟</button>
        </div>
      )}

      <section className="card exam-setup-card">
        <div className="setup-topline">
          <span className="tag tag-green">{level.group}</span>
          <span className="muted-text">参考规程：2027年1月上海升级赛（试行）</span>
        </div>
        <div className="setup-title-row">
          <div>
            <p className="eyebrow">本场模拟目标</p>
            <h2>{level.grade} <span className="title-arrow">→</span> {level.nextGrade}</h2>
          </div>
          <div className="score-stamp">
            <strong>{level.targetScore}</strong>
            <span>/ {level.rounds} 分升级</span>
          </div>
        </div>

        <div className="setup-metrics">
          <div className="metric-box">
            <Users size={19} />
            <span>比赛轮次</span>
            <strong>{level.rounds} 轮{level.rounds === 7 ? ' · 瑞士制' : ' · 积分编排'}</strong>
          </div>
          <div className="metric-box">
            <Swords size={19} />
            <span>对手棋力参考</span>
            <strong>约 {level.aiRangeLabel}</strong>
          </div>
          <div className="metric-box">
            <Clock size={19} />
            <span>{level.id === '5' || level.id === '4' || level.id === '3' || level.id === '2' ? '规程用时' : '练习默认用时'}</span>
            <strong>{level.clockMinutes === 25 && level.rounds === 7 ? '25分钟包干' : `${level.defaultClockMinutes}分钟包干`}</strong>
          </div>
        </div>

        <div className="venue-card">
          <div className="venue-row"><MapPin size={17} /><span>{level.venue}</span></div>
          <div className="venue-row"><Clock size={17} /><span>{level.dateLabel} · {level.startLabel} · {level.rounds === 7 ? '一天结束' : '半天结束'}</span></div>
          {level.roundTimes.length > 1 && (
            <div className="schedule-chips" aria-label="规程各轮开赛时间">
              {level.roundTimes.map((time, index) => (
                <span key={time}>第{index + 1}轮 {time}</span>
              ))}
            </div>
          )}
        </div>

        <div className="difficulty-block">
          <div className="difficulty-head">
            <strong>本级 AI 难度设定</strong>
            <span>{level.grade}考级模拟 · 对手强度分档 {level.band + 1}/10</span>
          </div>
          <div className="difficulty-bars" aria-label={`难度 ${level.band + 1} 级，共 10 级`}>
            {Array.from({ length: 10 }).map((_, index) => (
              <span key={index} className={index <= level.band ? 'filled' : ''} />
            ))}
          </div>
          <p>高等级更侧重连续深度计算；低等级保留常见漏算和机会型失误。棋力区间为练习参考值，非官方标定。</p>
          <p className="opening-focus"><Sparkles size={15} /> 考查重点：{level.openingFocus}</p>
        </div>

        <div className="clock-setting-row">
          <div>
            <strong>本场练习棋钟</strong>
            <small>
              {level.rounds === 7
                ? '规程规定2–5级组每方25分钟包干，默认已对齐规程。'
                : '规程规定其它组别由裁判酌情加钟限时，练习默认15分钟。'}
            </small>
          </div>
          <div className="segmented-control" role="group" aria-label="选择棋钟分钟数">
            {[10, 15, 25].map((minutes) => (
              <button
                type="button"
                key={minutes}
                className={clockMinutes === minutes ? 'active' : ''}
                onClick={() => onClockChange(minutes)}
              >
                {minutes}分
              </button>
            ))}
          </div>
        </div>

        <div className="setup-actions">
          <button type="button" className="btn btn-primary btn-lg" onClick={() => onStart(level.id, clockMinutes)}>
            开始本场模拟 · 第1轮 <ChevronRight size={19} />
          </button>
          <span>完成后须下满 {level.rounds} 盘且达到 {level.targetScore} 分，才可点击“确认升级”。切换级别请使用页面右上角的级位下拉框。</span>
        </div>
      </section>

      <FxDemoCard onPreview={onPreviewFx} />
    </div>
  );
}

function PlayerStrip({ name, subtitle, timeMs, isTurn, avatarColor, avatarText, isThinking }) {
  return (
    <div className={`player-strip${isTurn ? ' turn-active' : ''}`}>
      <div className="player-ident">
        <span className="player-avatar" style={{ background: avatarColor }}>{avatarText}</span>
        <div>
          <div className="player-name-line">
            <strong>{name}</strong>
            {isThinking && <span className="thinking-pill"><span />思考中</span>}
          </div>
          <small>{subtitle}</small>
        </div>
      </div>
      <div className={`chess-clock${timeMs < 180000 ? ' clock-low' : ''}${isTurn ? ' active' : ''}`}>
        {formatClock(timeMs)}
      </div>
    </div>
  );
}

function MoveTable({ moves }) {
  const pairs = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({ num: i / 2 + 1, white: moves[i], black: moves[i + 1] });
  }
  if (!pairs.length) return <div className="empty-state">尚未走子。点击棋子后选择高亮格落子，也可直接拖拽。</div>;
  return (
    <div className="move-table">
      {pairs.map((pair) => (
        <div className="move-row" key={pair.num}>
          <span className="move-number">{pair.num}.</span>
          <span>{pair.white}</span>
          <span>{pair.black || ''}</span>
        </div>
      ))}
    </div>
  );
}

function StandingsTable({ tournament, studentName }) {
  const standings = getStandings(tournament);
  const top = standings.slice(0, 8);
  const student = standings.find((p) => p.id === STUDENT_ID);
  const rows = student && student.rank > 8 ? [...top, null, student] : top;
  return (
    <div className="standings-table">
      <div className="standings-row head">
        <span>名次</span><span>棋手</span><span>积分</span><span>对手分</span>
      </div>
      {rows.map((player, index) => player === null ? (
        <div className="standings-divider" key={`gap-${index}`}>…</div>
      ) : (
        <div className={`standings-row${player.id === STUDENT_ID ? ' me' : ''}`} key={player.id}>
          <span>{player.rank}</span>
          <span>{player.id === STUDENT_ID ? `${studentName}（我）` : `${player.name} · 模拟`}</span>
          <strong>{scoreLabel(player.score)}</strong>
          <span>{scoreLabel(player.buchholz || 0)}</span>
        </div>
      ))}
      {student && <div className="standings-footnote">{studentName} 目前位列第 {student.rank} 名（共 {tournament.size} 人）</div>}
    </div>
  );
}

function RoundReviewPanel({ session, onNextRound, onShowPgn, studentName }) {
  const level = getLevel(session.levelId);
  const last = session.history[session.history.length - 1];
  const nextPairing = getStudentPairing(session.tournament);
  const players = getPlayerMap(session.tournament);
  const nextOpponent = nextPairing
    ? players.get(nextPairing.whiteId === STUDENT_ID ? nextPairing.blackId : nextPairing.whiteId)
    : null;
  const nextColor = nextPairing?.whiteId === STUDENT_ID ? '执白' : '执黑';
  const score = getExamScore(session);

  return (
    <div className="round-review-card">
      <div className={`result-banner result-${last.score === 1 ? 'win' : last.score === 0.5 ? 'draw' : 'loss'}`}>
        <span className="result-badge">第 {last.round} 轮 · {last.resultText}</span>
        <strong>{scoreLabel(score)} <small>/ {level.targetScore} 升级线</small></strong>
        <p>{last.reasonText} · 本局 {last.moveCount} 回合</p>
      </div>

      <div className="next-round-box">
        <p className="eyebrow">下一轮编排结果</p>
        <div className="next-opponent-row">
          <div className="opponent-medallion">{nextOpponent?.name?.slice(0, 1)}</div>
          <div>
            <strong>第 {last.round + 1} 轮 对阵 {nextOpponent?.name}</strong>
            <span>{studentName}{nextColor} · 对手参考棋力 {nextOpponent?.rating}</span>
          </div>
        </div>
        <div className="next-meta">
          <span>规程参考时间：{level.dateLabel} {roundTimeLabel(level, last.round + 1)}</span>
          <span>已避开前 {last.round} 轮所有交手对手</span>
        </div>
      </div>

      <button type="button" className="btn btn-primary btn-block btn-lg" onClick={onNextRound}>
        进入第 {last.round + 1} 轮 <ChevronRight size={18} />
      </button>
      <div className="two-btn-row">
        <button type="button" className="btn btn-secondary" onClick={() => onShowPgn(last)}>复盘本轮棋谱</button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => downloadText(`第${last.round}轮-${last.opponentName}.pgn`, last.pgn)}
        >
          下载 PGN
        </button>
      </div>
    </div>
  );
}

function ExamReport({ session, onConfirmPromotion, onRestart, onExportAll }) {
  const level = getLevel(session.levelId);
  const score = getExamScore(session);
  const passed = score >= level.targetScore;
  const confirmable = canConfirmPromotion(session);

  return (
    <div className="report-card card">
      <div className={`report-hero ${passed ? 'report-pass' : 'report-miss'}`}>
        <div className="report-medal"><Trophy size={30} /></div>
        <div>
          <p className="eyebrow">{level.grade} → {level.nextGrade} · {level.rounds} 轮全部完成</p>
          <h2>{passed ? '恭喜，本场模拟达到升级线！' : '本场模拟暂未达线，成绩也是定位短板的参照'}</h2>
        </div>
        <div className="report-score">
          <strong>{scoreLabel(score)}</strong>
          <span>升级线 {level.targetScore}</span>
        </div>
      </div>

      <div className="report-table-wrap">
        <table className="report-table">
          <thead>
            <tr><th>轮次</th><th>对手（模拟）</th><th>执棋</th><th>结果</th><th>积分</th><th>结束方式</th></tr>
          </thead>
          <tbody>
            {session.history.map((item) => (
              <tr key={item.round}>
                <td>第 {item.round} 轮</td>
                <td>{item.opponentName} <small>({item.opponentRating})</small></td>
                <td>{item.color === 'w' ? '白方' : '黑方'}</td>
                <td><span className={`score-pill score-${item.score === 1 ? 'win' : item.score === 0.5 ? 'draw' : 'loss'}`}>{item.resultText}</span></td>
                <td><strong>{scoreLabel(item.score)}</strong></td>
                <td className="muted-cell">{item.reasonText}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {session.promotedAt ? (
        <div className="confirmed-banner">
          <Award size={22} />
          <div>
            <strong>已确认升级至 {level.nextGrade}</strong>
            <span>升级记录已保存在本机。练习级位已更新，可继续向下一等级冲刺。</span>
          </div>
        </div>
      ) : passed ? (
        <div className="promotion-callout">
          <div>
            <strong>成绩已满足“完成 {level.rounds} 盘且达到 {level.targetScore} 分”</strong>
            <span>点击确认后，本机档案的当前级位将正式变更为 {level.nextGrade}。</span>
          </div>
          <button type="button" className="btn btn-primary btn-lg" disabled={!confirmable} onClick={onConfirmPromotion}>
            <ShieldCheck size={19} /> 确认升级至 {level.nextGrade}
          </button>
        </div>
      ) : (
        <div className="miss-callout">
          还差 <strong>{scoreLabel(level.targetScore - score)}</strong> 分达到升级线。建议复盘失分轮次，重点练习“{level.openingFocus}”。
        </div>
      )}

      <div className="report-actions">
        <button type="button" className="btn btn-secondary" onClick={onRestart}><RefreshCw size={16} /> 重新模拟本场考级</button>
        <button type="button" className="btn btn-secondary" onClick={onExportAll}><Download size={16} /> 导出全部轮次 PGN</button>
      </div>
    </div>
  );
}

export function ExamView({
  profile,
  selectedLevelId,
  onSelectLevel,
  onStartExam,
  onNextRound,
  onPlayerMove,
  onResign,
  onOfferDraw,
  onConfirmPromotion,
  onRestartExam,
  onOpenTheme,
  onBoardThemeChange,
  onNotify,
  studentName = '学生',
}) {
  const level = getLevel(selectedLevelId);
  const session = profile.activeExam;
  const matchingSession = session && session.levelId === selectedLevelId ? session : null;
  const [clockMinutes, setClockMinutes] = useState(level.defaultClockMinutes);
  const [panelTab, setPanelTab] = useState('moves');
  const [flipped, setFlipped] = useState(false);
  const [pgnPreview, setPgnPreview] = useState(null);
  const [fxOverlay, setFxOverlay] = useState(null);

  const openFx = (kind, extra = {}) => {
    setFxOverlay({ kind, key: Date.now(), ...extra });
  };

  const historyCount = matchingSession?.history.length || 0;
  const lastHistoryRef = useRef({ examId: matchingSession?.id, count: historyCount });
  useEffect(() => {
    const prev = lastHistoryRef.current;
    const examId = matchingSession?.id;
    if (prev.examId === examId && historyCount > prev.count && matchingSession) {
      const last = matchingSession.history[matchingSession.history.length - 1];
      openFx(last.score === 1 ? 'win' : last.score === 0.5 ? 'draw' : 'loss', {
        scoreText: `本局积分 ${last.resultText} · 累计 ${scoreLabel(getExamScore(matchingSession))} / ${level.targetScore}`,
        reasonText: last.reasonText,
      });
    }
    lastHistoryRef.current = { examId, count: historyCount };
  }, [historyCount, matchingSession?.id]);

  const handleSelectLevel = (id) => {
    setClockMinutes(getLevel(id).defaultClockMinutes);
    onSelectLevel(id);
  };

  const game = matchingSession?.game;
  const positionInfo = useMemo(
    () => (game ? replayGame(game.initialFen, game.moves) : null),
    [game?.initialFen, game?.moves],
  );
  const fen = positionInfo ? positionInfo.chess.fen() : 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const lastMove = positionInfo?.verbose.length
    ? { from: positionInfo.verbose[positionInfo.verbose.length - 1].from, to: positionInfo.verbose[positionInfo.verbose.length - 1].to }
    : null;

  const orientation = game
    ? (flipped ? (game.playerColor === 'w' ? 'b' : 'w') : game.playerColor)
    : 'w';
  const isStudentTurn = game && game.turn === game.playerColor && !game.result && matchingSession.status === 'playing';
  const score = matchingSession ? getExamScore(matchingSession) : 0;
  const completedRounds = matchingSession ? matchingSession.history.length : 0;
  const maxPossibleScore = score + (level.rounds - completedRounds);
  const currentRound = matchingSession?.tournament.currentRound || 1;
  const topColor = orientation === 'w' ? 'b' : 'w';
  const bottomColor = orientation === 'w' ? 'w' : 'b';
  const clockActive = matchingSession?.status === 'playing' && Boolean(game && !game.result);
  const houseInfo = HOUSE_META[profile.boardTheme] || HOUSE_META.gryffindor;

  return (
    <div className="exam-page">
      <section className="exam-hero hero-banner">
        <img
          key={houseInfo.id}
          src={`${import.meta.env.BASE_URL || './'}${houseInfo.image}`}
          alt={`${houseInfo.enName} castle banner`}
          className="hero-banner-img"
        />
        <div className="hero-banner-scrim" aria-hidden="true" />
        <div className="hero-slogan">
          <span className="slogan-crest">{houseInfo.crest}</span>
          <h1 className="house-motto">{houseInfo.motto}</h1>
          <p className="house-subline">{houseInfo.subline} · 当前学院：{houseInfo.shortName}（在外观中切换）</p>
        </div>
      </section>

      <div className="exam-workspace single-column">
        <main className="exam-main">
          {!matchingSession && (
            <ExamSetup
              level={level}
              clockMinutes={clockMinutes}
              onClockChange={setClockMinutes}
              onStart={onStartExam}
              activeSession={session}
              onResume={() => handleSelectLevel(session.levelId)}
              onPreviewFx={(kind) => openFx(kind, {
                scoreText: '特效演示',
                reasonText: '正式对局每轮结束时会自动播放对应胜负结算动画',
              })}
            />
          )}

          {matchingSession && (matchingSession.status === 'finished' || matchingSession.status === 'promoted') && (
            <ExamReport
              session={matchingSession}
              onConfirmPromotion={onConfirmPromotion}
              onRestart={() => onRestartExam(level.id, matchingSession.clockMinutes)}
              onExportAll={() => downloadText(
                `${level.grade}升${level.nextGrade}-模拟总成绩.pgn`,
                matchingSession.history.map((item) => item.pgn).join('\n\n') + '\n',
              )}
            />
          )}

          {matchingSession && (matchingSession.status === 'playing' || matchingSession.status === 'round-review') && (
            <div className="arena-layout">
              <div className="board-column">
                <PlayerStrip
                  name={topColor === game.playerColor ? `${studentName}（我）` : game.opponentName}
                  subtitle={topColor === game.playerColor
                    ? `本场目标：${level.grade}升${level.nextGrade}`
                    : `虚拟对手 · 参考棋力 ${game.opponentRating}`}
                  timeMs={topColor === 'w' ? game.whiteTimeMs : game.blackTimeMs}
                  isTurn={clockActive && game.turn === topColor}
                  avatarColor={topColor === game.playerColor ? '#4f46e5' : '#8b5cf6'}
                  avatarText={topColor === game.playerColor ? studentName.slice(0, 1) : game.opponentName.slice(0, 1)}
                  isThinking={clockActive && game.turn !== game.playerColor && topColor === game.turn}
                />

                <ChessBoard
                  fen={fen}
                  onMove={(move) => onPlayerMove(move)}
                  interactive={Boolean(isStudentTurn)}
                  disabled={!isStudentTurn}
                  orientation={orientation}
                  boardTheme={profile.boardTheme}
                  pieceSet={profile.pieceSet}
                  lastMove={lastMove}
                />

                <PlayerStrip
                  name={bottomColor === game.playerColor ? `${studentName}（我）` : game.opponentName}
                  subtitle={bottomColor === game.playerColor
                    ? `本场目标：${level.grade}升${level.nextGrade}`
                    : `虚拟对手 · 参考棋力 ${game.opponentRating}`}
                  timeMs={bottomColor === 'w' ? game.whiteTimeMs : game.blackTimeMs}
                  isTurn={clockActive && game.turn === bottomColor}
                  avatarColor={bottomColor === game.playerColor ? '#4f46e5' : '#8b5cf6'}
                  avatarText={bottomColor === game.playerColor ? studentName.slice(0, 1) : game.opponentName.slice(0, 1)}
                  isThinking={clockActive && game.turn !== game.playerColor && bottomColor === game.turn}
                />

                <div className="board-toolbar">
                  <div className="quick-themes" aria-label="快速切换棋盘颜色">
                    {BOARD_THEMES.map((theme) => (
                      <button
                        type="button"
                        key={theme.id}
                        title={theme.name}
                        className={`quick-theme-dot${profile.boardTheme === theme.id ? ' active' : ''}`}
                        style={{ background: `linear-gradient(135deg, ${theme.light} 50%, ${theme.dark} 50%)` }}
                        onClick={() => onBoardThemeChange(theme.id)}
                      />
                    ))}
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setFlipped((v) => !v)}>
                    <RotateCcw size={15} /> 翻转棋盘
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenTheme}>
                    <Palette size={15} /> 棋具风格
                  </button>
                </div>

                <div className="round-dots-card card">
                  <div className="round-dots-head">
                    <span>赛程进度</span>
                    <strong>第 {currentRound} / {level.rounds} 轮</strong>
                  </div>
                  <div className="round-dots">
                    {Array.from({ length: level.rounds }).map((_, index) => {
                      const record = matchingSession.history[index];
                      const isCurrent = !record && index + 1 === game.round && matchingSession.status === 'playing';
                      return (
                        <div
                          key={index}
                          className={`round-dot${record ? ` ${record.score === 1 ? 'win' : record.score === 0.5 ? 'draw' : 'loss'}` : ''}${isCurrent ? ' current' : ''}`}
                        >
                          <span>{record ? record.resultText : index + 1}</span>
                          <small>{record ? `${scoreLabel(record.score)}分` : isCurrent ? '进行中' : ''}</small>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <aside className="arena-sidebar">
                <section className="card score-overview-card">
                  <div className="score-overview-top">
                    <div>
                      <span className="muted-text">{level.grade}升{level.nextGrade} · 当前积分</span>
                      <div className="score-big">{scoreLabel(score)} <small>/ {level.targetScore} 分升级</small></div>
                    </div>
                    <div className={`goal-badge${score >= level.targetScore ? ' goal-met' : ''}`}>
                      {score >= level.targetScore
                        ? '已达升级线'
                        : maxPossibleScore < level.targetScore
                          ? '已无达标可能'
                          : `还差 ${scoreLabel(level.targetScore - score)} 分`}
                    </div>
                  </div>
                  <div className="score-progress-track">
                    <div
                      className="score-progress-fill"
                      style={{ width: `${Math.min(100, (score / level.rounds) * 100)}%` }}
                    />
                    <span className="target-tick" style={{ left: `${(level.targetScore / level.rounds) * 100}%` }} title={`升级线 ${level.targetScore} 分`} />
                  </div>
                  <p className="tiny-note">完成 {completedRounds}/{level.rounds} 盘。每盘胜 1 分、和 0.5 分、负 0 分；超时判负。</p>
                </section>

                <FxDemoCard compact onPreview={(kind) => openFx(kind, { scoreText: '特效演示', reasonText: '预览模式不影响当前比赛成绩' })} />

                {matchingSession.status === 'round-review' ? (
                  <div className="card side-card">
                    <RoundReviewPanel
                      session={matchingSession}
                      onNextRound={onNextRound}
                      onShowPgn={setPgnPreview}
                      studentName={studentName}
                    />
                  </div>
                ) : (
                  <section className="card side-card action-panel">
                    <div className="turn-status-line">
                      <span className={`turn-indicator ${isStudentTurn ? 'your-turn' : ''}`} />
                      <div>
                        <strong>{game.result ? '本局结束' : isStudentTurn ? '轮到你了，请落子' : '对手正在计算…'}</strong>
                        <small>{game.playerColor === 'w' ? '你本场执白棋' : '你本场执黑棋'} · 第 {game.round} 轮</small>
                      </div>
                    </div>
                    <div className="action-grid">
                      <button type="button" className="btn btn-secondary" onClick={onOfferDraw} disabled={!isStudentTurn}>
                        <Handshake size={16} /> 提议和棋
                      </button>
                      <button type="button" className="btn btn-danger-outline" onClick={onResign}>
                        <Flag size={16} /> 认输判负
                      </button>
                    </div>
                    <p className="tiny-note">考级模式不提供悔棋。提和需轮到本方回合，对手根据级别与局势决定是否接受。</p>
                  </section>
                )}

                <section className="card side-card moves-panel">
                  <div className="panel-tabs">
                    <button type="button" className={panelTab === 'moves' ? 'active' : ''} onClick={() => setPanelTab('moves')}>实时棋谱</button>
                    <button type="button" className={panelTab === 'standings' ? 'active' : ''} onClick={() => setPanelTab('standings')}>40人积分榜</button>
                  </div>
                  {panelTab === 'moves' ? (
                    <>
                      <div className="moves-scroll"><MoveTable moves={game.moves} /></div>
                      <div className="pgn-mini-actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => copyText(buildPgnFromGame(game)).then((ok) => onNotify(ok ? '已复制当前棋谱 PGN' : '复制失败，请重试'))}
                        >
                          复制 PGN
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => downloadText(`第${game.round}轮.pgn`, buildPgnFromGame(game))}
                        >
                          下载 PGN
                        </button>
                      </div>
                    </>
                  ) : (
                    <StandingsTable tournament={matchingSession.tournament} studentName={studentName} />
                  )}
                </section>
              </aside>
            </div>
          )}
        </main>
      </div>



      {pgnPreview && (
        <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setPgnPreview(null); }}>
          <section className="modal-card pgn-modal" role="dialog" aria-modal="true" aria-label="本轮复盘棋谱">
            <div className="modal-header">
              <div>
                <p className="eyebrow">第 {pgnPreview.round} 轮复盘</p>
                <h2>对 {pgnPreview.opponentName} · {pgnPreview.resultText}</h2>
              </div>
              <button type="button" className="btn btn-ghost" onClick={() => setPgnPreview(null)}>关闭</button>
            </div>
            <MoveTable moves={pgnPreview.moves} />
            <pre className="pgn-pre">{pgnPreview.pgn}</pre>
          </section>
        </div>
      )}

      {fxOverlay && (
        <SpellResultOverlay
          key={fxOverlay.key}
          resultKind={fxOverlay.kind}
          scoreText={fxOverlay.scoreText}
          reasonText={fxOverlay.reasonText}
          studentName={studentName}
          soundEnabled={profile.soundEnabled !== false}
          onClose={() => setFxOverlay(null)}
        />
      )}
    </div>
  );
}

