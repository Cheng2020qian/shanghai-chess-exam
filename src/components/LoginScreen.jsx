import { useState } from 'react';
import { Crown, Lock, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { listStudents, loginStudent } from '../utils/profiles.js';
import { GRADE_LABELS } from '../domain/levels.js';

export function LoginScreen({ onLogin, onOpenAdmin }) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [existing] = useState(() => listStudents());
  const base = import.meta.env.BASE_URL || './';

  const submit = (value) => {
    const target = String(value ?? name).trim();
    if (!target) {
      setError('请输入你的姓名后再进入练习');
      return;
    }
    try {
      const session = loginStudent(target);
      onLogin(session.name);
    } catch {
      setError('建档失败，请检查浏览器存储权限');
    }
  };

  return (
    <div className="login-screen">
      <img src={`${base}images/magic-stars.svg`} alt="Magic castle" className="login-bg-img" />
      <div className="login-scrim" />
      <div className="login-layout">
        <section className="login-intro">
          <span className="slogan-crest"><Sparkles size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} />HOGWARTS CHESS TRAINING</span>
          <h1>“It is our choices that show what we truly are, far more than our abilities.”</h1>
          <p className="login-author">— Albus Dumbledore · Harry Potter and the Chamber of Secrets</p>
          <p className="login-desc">每次进入先登记姓名建立专属棋手档案。你的级位、升级记录、考级成绩与棋具外观都会独立保存，比赛棋盘与积分榜将显示你的姓名。</p>
        </section>

        <section className="login-card" aria-label="选手登录建档">
          <div className="login-brand">
            <span className="brand-mark"><Crown size={22} /></span>
            <div>
              <strong>Chase ME</strong>
              <small>上海升级赛模拟 · 选手建档</small>
            </div>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <label className="login-label" htmlFor="student-name-input">
              <UserRound size={16} /> 选手姓名
            </label>
            <input
              id="student-name-input"
              className="login-input"
              type="text"
              value={name}
              maxLength={20}
              autoFocus
              placeholder="请输入姓名（1–20 个字符）"
              onChange={(e) => { setName(e.target.value); setError(''); }}
            />
            {error && <p className="login-error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-primary btn-lg btn-block login-submit">
              <WandIcon /> 进入练习 · 建立档案
            </button>
          </form>

          {existing.length > 0 && (
            <div className="login-existing">
              <small>本机已有档案，点击直接登录：</small>
              <div className="login-chips">
                {existing.slice(0, 8).map((s) => (
                  <button key={s.name} type="button" className="login-chip" onClick={() => submit(s.name)}>
                    <strong>{s.name}</strong>
                    <span>{GRADE_LABELS[s.currentGradeId] || s.currentGradeId}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="login-footer-row">
            <span><ShieldCheck size={14} style={{ verticalAlign: '-2px', marginRight: 4 }} />档案保存在本机浏览器</span>
            <button type="button" className="login-admin-link" onClick={onOpenAdmin}>
              <Lock size={13} style={{ verticalAlign: '-2px', marginRight: 3 }} /> 后台管理
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}

function WandIcon() {
  return <Sparkles size={18} />;
}
