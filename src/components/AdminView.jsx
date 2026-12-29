import { Fragment, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Database, Download, RefreshCw, ShieldCheck, Trash2, Users } from 'lucide-react';
import { GRADE_LABELS, LEVELS, getLevel } from '../domain/levels.js';
import { ADMIN_PASSWORD, deleteStudent, listStudents, updateStudentProfile } from '../utils/profiles.js';
import { downloadText } from '../utils/files.js';
import { ConfirmDialog } from './ConfirmDialog.jsx';

function formatTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function AdminView({ onClose, onDataChanged }) {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [students, setStudents] = useState([]);
  const [expandedName, setExpandedName] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState('');
  const [manifests, setManifests] = useState({ puzzles: [], pgn: [] });
  const base = import.meta.env.BASE_URL || './';

  const refresh = () => setStudents(listStudents());

  useEffect(() => {
    if (!authed) return undefined;
    refresh();
    Promise.all([
      fetch(`${base}puzzles/manifest.json`).then((r) => (r.ok ? r.json() : { collections: [] })).catch(() => ({ collections: [] })),
      fetch(`${base}pgn/manifest.json`).then((r) => (r.ok ? r.json() : { collections: [] })).catch(() => ({ collections: [] })),
    ]).then(([pz, pgn]) => {
      setManifests({ puzzles: pz.collections || [], pgn: pgn.collections || [] });
    });
    return undefined;
  }, [authed, base]);

  const stats = useMemo(() => {
    const examCount = students.reduce((sum, s) => sum + (s.examRecords?.length || 0), 0);
    const promoCount = students.reduce((sum, s) => sum + (s.promotions?.length || 0), 0);
    return { count: students.length, examCount, promoCount };
  }, [students]);

  const exportJson = () => {
    downloadText(`chase-me-students-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(students, null, 2));
    setNotice('已导出全部学生档案 JSON 备份');
  };

  const exportCsv = () => {
    const header = ['姓名', '当前级位', '已解锁徽章数', '已升级次数', '完成考级场次', '通过场次', '通过率', '最后登录时间'];
    const rows = students.map((s) => {
      const total = s.examRecords?.length || 0;
      const passed = (s.examRecords || []).filter((r) => r.passed).length;
      return [
        `"${String(s.name).replace(/"/g, '""')}"`,
        GRADE_LABELS[s.currentGradeId] || s.currentGradeId,
        s.unlockedBadges?.length || 0,
        s.promotions?.length || 0,
        total,
        passed,
        total ? `${Math.round((passed / total) * 100)}%` : '—',
        formatTime(s.lastLoginAt),
      ].join(',');
    });
    downloadText(`chase-me-students.csv`, `﻿${header.join(',')}\n${rows.join('\n')}\n`);
    setNotice('已导出 CSV 汇总表');
  };

  if (!authed) {
    return (
      <div className="admin-gate-page">
        <section className="card admin-gate-card">
          <span className="brand-mark"><ShieldCheck size={24} /></span>
          <h2>Chase ME 后台管理</h2>
          <p className="muted-text">管理本机学生档案、级位、考级记录与线上题库配置说明。</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (password === ADMIN_PASSWORD) {
                setAuthed(true);
                setPwdError('');
              } else {
                setPwdError('口令不正确，请重试');
              }
            }}
          >
            <input
              type="password"
              className="login-input"
              placeholder="请输入管理员口令"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setPwdError(''); }}
              autoFocus
            />
            {pwdError && <p className="login-error" role="alert">{pwdError}</p>}
            <p className="tiny-note">默认管理员口令：chase2026</p>
            <div className="two-btn-row" style={{ marginTop: 14 }}>
              <button type="submit" className="btn btn-primary btn-block">进入后台</button>
              <button type="button" className="btn btn-secondary" onClick={onClose}>返回</button>
            </div>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="admin-page">
      <header className="admin-topbar">
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}><ArrowLeft size={16} /> 返回前台</button>
        <h1>Chase ME 后台管理</h1>
        <div className="admin-top-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => { refresh(); setNotice('已刷新档案列表'); }}><RefreshCw size={14} /> 刷新</button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={exportCsv}><Download size={14} /> 导出 CSV</button>
          <button type="button" className="btn btn-primary btn-sm" onClick={exportJson}><Download size={14} /> 导出 JSON</button>
        </div>
      </header>

      {notice && <div className="admin-notice" role="status">{notice}</div>}

      <div className="admin-stats">
        <div className="card admin-stat"><Users size={22} /><div><strong>{stats.count}</strong><span>本机建档学生数</span></div></div>
        <div className="card admin-stat"><ShieldCheck size={22} /><div><strong>{stats.examCount}</strong><span>已完成考级场次</span></div></div>
        <div className="card admin-stat"><Database size={22} /><div><strong>{stats.promoCount}</strong><span>累计模拟升级次数</span></div></div>
      </div>

      <section className="card admin-section">
        <h2>学生档案管理</h2>
        <p className="muted-text">纯静态站点的档案保存在各自使用的浏览器本机（localStorage）。在此可查看、调整级位、删除或导出备份；换电脑汇总可导出 JSON 备份。</p>
        {students.length === 0 ? (
          <div className="empty-state">还没有学生建档记录。回到前台登录页输入姓名即可创建第一份档案。</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>姓名</th><th>当前级位（可修改）</th><th>徽章</th><th>升级次数</th><th>考级记录</th><th>通过率</th><th>最近登录</th><th>操作</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const records = s.examRecords || [];
                  const passedCount = records.filter((r) => r.passed).length;
                  const rate = records.length ? `${Math.round((passedCount / records.length) * 100)}%` : '—';
                  const expanded = expandedName === s.name;
                  return (
                    <Fragment key={s.name}>
                      <tr>
                        <td><strong>{s.name}</strong></td>
                        <td>
                          <select
                            className="admin-grade-select"
                            value={s.currentGradeId}
                            aria-label={`修改${s.name}当前级位`}
                            onChange={(e) => {
                              const nextId = e.target.value;
                              updateStudentProfile(s.name, (prev) => ({ ...prev, currentGradeId: nextId }));
                              refresh();
                              onDataChanged?.(s.name);
                              setNotice(`已将 ${s.name} 的当前级位调整为 ${GRADE_LABELS[nextId] || nextId}`);
                            }}
                          >
                            {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.grade}（升{l.nextGrade}）</option>)}
                          </select>
                        </td>
                        <td><strong>{s.unlockedBadges?.length || 0}</strong> / 29</td>
                        <td>{s.promotions?.length || 0}</td>
                        <td>{records.length} 场（通过 {passedCount}）</td>
                        <td>{rate}</td>
                        <td>{formatTime(s.lastLoginAt)}</td>
                        <td>
                          <div className="admin-row-actions">
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setExpandedName(expanded ? null : s.name)}>
                              {expanded ? '收起' : '详情'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger-outline btn-sm"
                              onClick={() => setDialog({
                                title: `确认删除 ${s.name} 的档案？`,
                                body: '将删除该学生的级位、升级记录、考级成绩和未完成的比赛进度，此操作不可撤销（可提前导出 JSON 备份）。',
                                confirmText: '删除档案',
                                danger: true,
                                onConfirm: () => {
                                  deleteStudent(s.name);
                                  refresh();
                                  onDataChanged?.(s.name);
                                  setNotice(`已删除 ${s.name} 的档案`);
                                },
                              })}
                            >
                              <Trash2 size={13} /> 删除
                            </button>
                          </div>
                        </td>
                      </tr>
                      {expanded && (
                        <tr className="admin-detail-row">
                          <td colSpan={8}>
                            <div className="admin-detail-grid">
                              <div>
                                <strong>升级记录</strong>
                                {s.promotions?.length ? (
                                  <ul>
                                    {s.promotions.map((p, i) => (
                                      <li key={i}>{p.fromGrade} → {p.toGrade}（{p.score}/{p.targetScore} 分 · {p.rounds} 轮）{p.promotedAt ? ` · ${formatTime(p.promotedAt)}` : ''}</li>
                                    ))}
                                  </ul>
                                ) : <p className="muted-text">暂无升级记录</p>}
                              </div>
                              <div>
                                <strong>考级模拟历史</strong>
                                {records.length ? (
                                  <ul>
                                    {[...records].reverse().map((r, i) => (
                                      <li key={i}>
                                        {getLevel(r.levelId).grade}升{getLevel(r.levelId).nextGrade}：{r.score}/{r.targetScore} 分（{r.rounds} 轮）· {r.passed ? '达标' : '未达标'} · {formatTime(r.finishedAt)}
                                      </li>
                                    ))}
                                  </ul>
                                ) : <p className="muted-text">暂无已完赛考级记录</p>}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card admin-section">
        <h2>线上题库后台管理（统一更新）</h2>
        <p className="muted-text">前台已关闭本地导入功能，棋谱研习与棋谱解题统一使用仓库内题库文件。更新后重新部署即可全站生效，无需改代码。</p>
        <div className="admin-detail-grid">
          <div>
            <strong>解题题库 · public/puzzles/（替换 .pgn 文件并核对 manifest.json）</strong>
            <ul>
              {manifests.puzzles.map((c) => (
                <li key={c.id}>
                  {c.title} · 文件 <code>{c.file}</code> · {c.count ?? '—'} 题
                  {Array.isArray(c.subVolumes) && (
                    <div className="muted-text" style={{ fontSize: 12, marginTop: 3 }}>
                      {c.subVolumes.map((s) => `${s.category}（${s.ratingRange}，${s.count} 题）`).join('；')}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <strong>研习棋谱 · public/pgn/（替换 .pgn 文件并核对 manifest.json）</strong>
            <ul>
              {manifests.pgn.map((c) => (
                <li key={c.id}>{c.title || c.id} · 文件 <code>{c.file}</code> · {c.levelRange || c.category || ''}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <ConfirmDialog dialog={dialog} onCancel={() => setDialog(null)} />
    </div>
  );
}
