import { AlertCircle, CalendarDays, CheckCircle2, Info, MapPin, Scale, Trophy } from 'lucide-react';
import { LEVELS, SOURCE_META } from '../domain/levels.js';

const OFFICIAL_METHODS = [
  '按国家体育总局审定的最新《国际象棋竞赛规则》执行。',
  '按级别编组，40人左右编为一组。男女棋手同组，升级标准一样。',
  '比赛采用淘汰制，中途升级无望者作自然淘汰。',
  '2级—5级组进行七轮瑞士制比赛，电脑编排；6级—10级、无级组进行五轮比赛。',
  '2级—5级组每轮比赛每方用时25分钟包干，超时判负。其它组别根据比赛进程由裁判酌情加钟限时，超时判负。',
  '如有虚报级位者，一经查实退回原级位计算成绩，并作为违纪一次，记录于证书，再次违纪者暂停参赛资格一年。',
  '迟到30分钟者不能参加比赛。',
];

const STANDARD_GROUPS = [
  { label: '原级位 2级–3级', score: '4.5分', detail: '2级、3级报原级位升一级' },
  { label: '原级位 4级–5级', score: '4分', detail: '4级、5级报原级位升一级' },
  { label: '原级位 6级–8级', score: '2.5分', detail: '6级、7级、8级均按 2.5 分' },
  { label: '原级位 9级–10级', score: '2分', detail: '9级、10级按 2 分' },
  { label: '原级位 无级别', score: '2分升10级', detail: '无级组 5 轮达到 2 分' },
];

export function RulesView({ onSelectLevelAndGo }) {
  return (
    <div className="rules-page">
      <section className="rules-hero">
        <p className="eyebrow">规则出处透明 · 不做模糊假设</p>
        <h1>{SOURCE_META.title}</h1>
        <p>以下信息逐条核对你提供的规程图片。模拟器把“官方规则”和“练习默认设定”分开标注，方便赛前核对。</p>
        <div className="rules-meta-strip">
          <span><Trophy size={15} /> 主办：{SOURCE_META.organizer}</span>
          <span><CalendarDays size={15} /> 比赛：{SOURCE_META.date}</span>
          <span><AlertCircle size={15} /> 报名截止：2027年1月11日 17:00</span>
        </div>
      </section>

      <div className="rules-grid">
        <section className="card rules-card">
          <h2><Trophy size={20} /> 八、升级标准（原图原文）</h2>
          <div className="standard-cards">
            {STANDARD_GROUPS.map((item) => (
              <div className="standard-card" key={item.label}>
                <span>{item.label}</span>
                <strong>{item.score}</strong>
                <small>{item.detail}</small>
              </div>
            ))}
          </div>

          <h2><CalendarDays size={20} /> 十级报考对应表（模拟器内置）</h2>
          <div className="rules-table-wrap">
            <table className="rules-table">
              <thead>
                <tr><th>报考路径</th><th>编组</th><th>日期与开赛</th><th>轮数</th><th>升级线</th><th>模拟对手参考</th><th></th></tr>
              </thead>
              <tbody>
                {LEVELS.map((level) => (
                  <tr key={level.id}>
                    <td><strong>{level.grade} → {level.nextGrade}</strong></td>
                    <td>{level.group}</td>
                    <td>{level.dateLabel} {level.startLabel.replace(' · 共7轮', '')}</td>
                    <td>{level.rounds} 轮</td>
                    <td><span className="table-score">{level.targetScore} 分</span></td>
                    <td>{level.aiRangeLabel}</td>
                    <td><button type="button" className="link-btn" onClick={() => onSelectLevelAndGo(level.id)}>去练习</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="tiny-note">注：8级虽与9级同在“8级、9级组”开赛，但升级分数线按“原级位”表 6级–8级 的 2.5 分执行；同理 4级虽在 4级、5级组，分数线按 4级–5级 的 4 分执行。</p>
        </section>

        <section className="card rules-card">
          <h2><Scale size={20} /> 七、比赛办法（原图原文）</h2>
          <ol className="official-method-list">
            {OFFICIAL_METHODS.map((text, index) => (
              <li key={text} className={index === 2 || index === 3 ? 'highlight-clause' : ''}>
                <span className="clause-num">{index + 1}</span>
                <p>{text}</p>
              </li>
            ))}
          </ol>

          <div className="interpretation-box">
            <Info size={19} />
            <div>
              <strong>两处原文口径如何处理？</strong>
              <p><b>第3条与第4条并存：</b>第3条提到“淘汰制 / 中途升级无望者作自然淘汰”，第4条又明确“2级—5级组七轮瑞士制”。模拟器按你的要求，默认让学员下满 5 或 7 盘后再按积分线判定，不提前强制淘汰；当理论最高分已低于升级线时会在积分卡给出提醒。</p>
              <p><b>其它组别用时：</b>原文为“裁判酌情加钟限时”，没有固定分钟数。因此练习默认 15 分钟包干，可在开赛前改为 10 或 25 分钟。2–5级严格默认 25 分钟包干。</p>
            </div>
          </div>
        </section>

        <section className="card rules-card">
          <h2><MapPin size={20} /> 三、五、赛场与日程核对</h2>
          <div className="venue-detail-list">
            <div>
              <strong>{SOURCE_META.venues.venue1}</strong>
              <ul>
                <li>4级、5级组：1月16日，第1–7轮 8:30 / 9:30 / 10:30 / 12:30 / 13:30 / 14:30 / 15:30，一天结束。</li>
                <li>8级、9级组：1月16日 14:00 开始，半天结束。</li>
                <li>6级组：1月17日 8:30 开始；7级组：1月17日 9:00 开始；10级：1月17日 10:30 开始，均半天结束。</li>
              </ul>
            </div>
            <div>
              <strong>{SOURCE_META.venues.venue2}</strong>
              <ul>
                <li>2级、3级组：1月16日，第1–7轮时间同赛场一（8:30 至 15:30），一天结束。</li>
                <li>无级组：1月16日 <b>15:30</b> 开始，半天结束。</li>
              </ul>
            </div>
          </div>
          <p className="tiny-note">参加办法补充：2级（含2级）以下棋手及无级别棋手均可报名；报名费、报名平台、联系人电话及办证照片等事务性信息请以协会正式报名通知和参赛证为准。</p>
        </section>

        <section className="card rules-card practice-boundary-card">
          <h2><CheckCircle2 size={20} /> 模拟器能力边界</h2>
          <ul className="boundary-list">
            <li>完整国际象棋走子规则：王车易位、吃过路兵、兵升变、将杀、逼和、子力不足、三次重复与五十步规则由 chess.js 判定。</li>
            <li>40 人虚拟棋手积分与对手分（Buchholz）同步演算；学生配对避免重复对手并平衡执白/执黑次数。对手间比赛结果为按棋力概率模拟。</li>
            <li>AI 难度按报考级别分 10 档，使用本地 Stockfish 19 Lite 结合 Skill、深度、多候选概率采样与受控失误生成。界面棋力仅为参考区间，未经官方等级分校准。</li>
            <li>“确认升级”是本机练习档案晋级，不产生官方证书，也不向协会成绩系统录入。清除浏览器数据会清空进度。</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
