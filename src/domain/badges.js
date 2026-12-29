export const TIER_META = {
  common: { label: '青铜徽章', en: 'Bronze', rank: 1 },
  rare: { label: '秘银徽章', en: 'Silver', rank: 2 },
  epic: { label: '紫晶徽章', en: 'Crystal', rank: 3 },
  legendary: { label: '鎏金传说', en: 'Legendary', rank: 4 },
};

export const BADGE_SERIES = [
  { id: 'victory', name: '胜利之刃', subtitle: '按累计获胜场次解锁' },
  { id: 'guard', name: '守护与韧性', subtitle: '和棋防守与坚持完赛的惜败历练' },
  { id: 'puzzle', name: '破局智慧', subtitle: '按解题数与独立解题数解锁' },
  { id: 'study', name: '博览研习', subtitle: '认真研习名局棋谱（每盘至少 10 步）' },
  { id: 'exam', name: '考级荣耀', subtitle: '完整考级、升级确认与连胜纪录' },
  { id: 'master', name: '学院传说', subtitle: '集齐全部徽章的终极荣誉' },
];

export const BADGES = [
  // 胜利之刃（5）
  { id: 'win-1', name: '初试魔杖', enName: 'First Lumos', series: 'victory', tier: 'common', icon: 'wand', metric: 'wins', threshold: 1, cond: '在考级模拟中赢得 1 场比赛', lore: '“Lumos!” 第一束魔光亮起，棋盘上最难赢的是第一场胜利。' },
  { id: 'win-5', name: '狮院勇毅', enName: 'Gryffindor Valor', series: 'victory', tier: 'common', icon: 'lion', metric: 'wins', threshold: 5, cond: '累计赢得 5 场比赛', lore: '像狮院骑士一样果断出剑，勇敢不等于冒进，而是算清后再出击。' },
  { id: 'win-15', name: '银剑骑士', enName: 'Silver Knight', series: 'victory', tier: 'rare', icon: 'sword', metric: 'wins', threshold: 15, cond: '累计赢得 15 场比赛', lore: '十五场胜利磨亮了剑刃，你的战术组合已初见锋芒。' },
  { id: 'win-40', name: '凤凰社先锋', enName: 'Phoenix Vanguard', series: 'victory', tier: 'epic', icon: 'phoenix', metric: 'wins', threshold: 40, cond: '累计赢得 40 场比赛', lore: '在逆境对局中也能找到反击的火种，这是凤凰社先锋的证明。' },
  { id: 'win-100', name: '三强争霸冠军', enName: 'Triwizard Champion', series: 'victory', tier: 'legendary', icon: 'trophy', metric: 'wins', threshold: 100, cond: '累计赢得 100 场比赛', lore: '百胜加冕！三强杯的光芒属于在无数局面里保持专注的你。' },

  // 守护与韧性（6：3 和棋 + 3 坚持完赛惜败）
  { id: 'draw-1', name: '铁甲护身', enName: 'Protego Novice', series: 'guard', tier: 'common', icon: 'shield', metric: 'draws', threshold: 1, cond: '在考级模拟中取得 1 次和棋', lore: '“Protego!” 守住均势也是大智慧，和棋同样是棋手重要的武器。' },
  { id: 'draw-8', name: '坚不可摧', enName: 'Unbreakable Ward', series: 'guard', tier: 'rare', icon: 'shield', metric: 'draws', threshold: 8, cond: '累计取得 8 次和棋', lore: '八次顶住对手的进攻狂潮，你的王城防线如盔甲护身咒般稳固。' },
  { id: 'draw-25', name: '时光回环', enName: 'Time-Turner Poise', series: 'guard', tier: 'epic', icon: 'hourglass', metric: 'draws', threshold: 25, cond: '累计取得 25 次和棋', lore: '时间与耐心站在你这一边。二十五次稳健收官，功力已非一日。' },
  { id: 'grit-1', name: '韧性魔药试炼', enName: 'Resilience Draught', series: 'guard', tier: 'common', icon: 'potion', metric: 'gritLosses', threshold: 1, cond: '完成 1 场满 10 回合的惜败历练', lore: '输球不可怕，提前缴械才会错过翻盘。坚持满 10 回合的历练都会发光。' },
  { id: 'grit-5', name: '獾院不屈', enName: 'Hufflepuff Grit', series: 'guard', tier: 'rare', icon: 'crest', metric: 'gritLosses', threshold: 5, cond: '累计完成 5 场满 10 回合的惜败历练', lore: '赫奇帕奇从不轻言放弃。每一次坚持走完的棋局，都在积攒翻盘的力量。' },
  { id: 'grit-15', name: '浴火凤凰', enName: 'Rise from Ashes', series: 'guard', tier: 'epic', icon: 'phoenix', metric: 'gritLosses', threshold: 15, cond: '累计完成 15 场满 10 回合的惜败历练', lore: '真正的强者不是从不跌倒，而是每次复盘后都能浴火重生。' },

  // 破局智慧（6）
  { id: 'solve-1', name: '荧光一闪', enName: 'First Insight', series: 'puzzle', tier: 'common', icon: 'star', metric: 'solved', threshold: 1, cond: '解出 1 道棋谱解题', lore: '灵光一闪，找到制胜着法的感觉，就是解题魔法的起点。' },
  { id: 'solve-15', name: '鹰院之智', enName: 'Ravenclaw Wit', series: 'puzzle', tier: 'common', icon: 'owl', metric: 'solved', threshold: 15, cond: '累计解出 15 道不同的题目', lore: '“Wit beyond measure.” 十五道题的推演，让观察与计算更加敏锐。' },
  { id: 'solve-clean30', name: '独立破局者', enName: 'Unaided Solver', series: 'puzzle', tier: 'rare', icon: 'wand', metric: 'clean', threshold: 30, cond: '不借助提示或演示独立解出 30 道题', lore: '不靠提示找到答案，才真正把思路刻进了自己的棋感里。' },
  { id: 'solve-60', name: '冥想盆推演', enName: 'Pensieve Mind', series: 'puzzle', tier: 'rare', icon: 'orb', metric: 'solved', threshold: 60, cond: '累计解出 60 道不同的题目', lore: '把复杂局面放进冥想盆层层拆解，六十道题练就你的计算深度。' },
  { id: 'solve-150', name: '金色飞贼猎手', enName: 'Golden Snitch Seeker', series: 'puzzle', tier: 'epic', icon: 'snitch', metric: 'solved', threshold: 150, cond: '累计解出 150 道不同的题目', lore: '像找球手捕捉金色飞贼一样精准——一百五十次一击致命！' },
  { id: 'solve-300', name: '大魔导师棋局', enName: 'Archwizard Tactician', series: 'puzzle', tier: 'legendary', icon: 'crown', metric: 'solved', threshold: 300, cond: '累计解出 300 道不同的题目', lore: '三百道残局尽在掌握，你已拥有大魔导师般的局面洞察力。' },

  // 博览研习（4）
  { id: 'study-1', name: '活点地图', enName: 'Marauder’s Map', series: 'study', tier: 'common', icon: 'map', metric: 'studied', threshold: 1, cond: '研习 1 盘棋谱至第 10 步', lore: '“I solemnly swear that I am up to no good.” 展开活点地图，走进名局大师的路线。' },
  { id: 'study-3', name: '羊皮卷读者', enName: 'Parchment Reader', series: 'study', tier: 'common', icon: 'scroll', metric: 'studied', threshold: 3, cond: '累计研习 3 盘不同的棋谱至第 10 步', lore: '三卷古卷已展开，开局与子力配合的脉络正逐渐清晰。' },
  { id: 'study-6', name: '猫头鹰信使', enName: 'Owl Post Courier', series: 'study', tier: 'rare', icon: 'owl', metric: 'studied', threshold: 6, cond: '累计研习 6 盘不同的棋谱至第 10 步', lore: '猫头鹰为你衔来六份名家棋谱，每一页注释都是棋艺的密信。' },
  { id: 'study-9', name: '禁书区学者', enName: 'Restricted Section Scholar', series: 'study', tier: 'epic', icon: 'book', metric: 'studied', threshold: 9, cond: '研习全部 9 盘内置精选棋谱至第 10 步', lore: '披上隐形衣潜入禁书区，你已读尽馆藏的九部经典棋谱。' },

  // 考级荣耀（7）
  { id: 'exam-1', name: '考场初体验', enName: 'Exam Initiate', series: 'exam', tier: 'common', icon: 'scroll', metric: 'examCount', threshold: 1, cond: '完整打完一场考级模拟的全部轮次', lore: '走完一场完整赛程，比赢一盘棋更能检验真正的心理素质。' },
  { id: 'exam-pass1', name: '学院杯加分', enName: 'House Points Awarded', series: 'exam', tier: 'rare', icon: 'star', metric: 'examPass', threshold: 1, cond: '在一场完整考级模拟中达到升级分数线', lore: '邓布利多式加分时刻！积分达标，学院杯为你的表现闪耀。' },
  { id: 'promo-1', name: '青铜晋级章', enName: 'Rank Up Bronze', series: 'exam', tier: 'rare', icon: 'chevron', metric: 'promoCount', threshold: 1, cond: '点击“确认升级”正式晋升 1 次', lore: '新一级位到手！这枚青铜晋级章记录着你迈上新台阶的脚步。' },
  { id: 'promo-3', name: '连升新星', enName: 'Rising Constellation', series: 'exam', tier: 'epic', icon: 'knight', metric: 'promoCount', threshold: 3, cond: '累计确认升级 3 次', lore: '三次跨越级位台阶，夜空因连续上升的新星而格外明亮。' },
  { id: 'promo-5', name: '魔法部钦点棋手', enName: 'Ministry Recognized', series: 'exam', tier: 'legendary', icon: 'crown', metric: 'promoCount', threshold: 5, cond: '累计确认升级 5 次', lore: '五次晋升绝非偶然，你的名字已刻进学院的最高荣誉墙。' },
  { id: 'streak-3', name: '三连胜魔焰', enName: 'Triple Flame', series: 'exam', tier: 'rare', icon: 'flame', metric: 'bestStreak', threshold: 3, cond: '在考级模拟中取得连续 3 场胜利', lore: '连胜的火苗已经点燃，保持冷静，别让火焰烧乱了判断。' },
  { id: 'streak-5', name: '五连胜风暴', enName: 'Pentagram Storm', series: 'exam', tier: 'epic', icon: 'bolt', metric: 'bestStreak', threshold: 5, cond: '在考级模拟中取得连续 5 场胜利', lore: '五连胜如魔法风暴横扫赛场，这是节奏、专注与实力的共振。' },

  // 学院传说（1 枚隐藏终极徽章）
  { id: 'master-all', name: '霍格沃茨特级大师', enName: 'Grandmaster of Magic', series: 'master', tier: 'legendary', icon: 'crown', metric: 'allOthers', threshold: 28, hidden: true, cond: '集齐其余全部 28 枚徽章后自动点亮', lore: '特级大师证书颁予博览群谱、百炼成钢、集齐全部徽章的你！' },
];

export const GRIT_MIN_FULL_MOVES = 10;

export function defaultGrowth() {
  return {
    wins: 0,
    draws: 0,
    losses: 0,
    gritLosses: 0,
    currentStreak: 0,
    bestStreak: 0,
    countedGames: [],
    solvedIds: [],
    cleanIds: [],
    studiedIds: [],
  };
}

export function mergeGrowth(saved) {
  const base = defaultGrowth();
  if (!saved || typeof saved !== 'object') return base;
  const uniq = (arr) => (Array.isArray(arr) ? [...new Set(arr.filter((x) => typeof x === 'string'))] : []);
  const num = (v) => (Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  return {
    wins: num(saved.wins),
    draws: num(saved.draws),
    losses: num(saved.losses),
    gritLosses: num(saved.gritLosses),
    currentStreak: num(saved.currentStreak),
    bestStreak: num(saved.bestStreak),
    countedGames: uniq(saved.countedGames).slice(-2000),
    solvedIds: uniq(saved.solvedIds),
    cleanIds: uniq(saved.cleanIds).filter((id) => uniq(saved.solvedIds).includes(id)),
    studiedIds: uniq(saved.studiedIds),
  };
}

// 按“场次 + 轮次”唯一键去重累计胜/和/负，防止刷新或重渲染重复计数
export function applyExamHistory(growth, session) {
  if (!session || !session.id || !Array.isArray(session.history)) return growth;
  const seen = new Set(growth.countedGames);
  const fresh = session.history
    .filter((item) => item && !seen.has(`${session.id}:${item.round}`))
    .sort((a, b) => a.round - b.round);
  if (!fresh.length) return growth;

  const next = { ...growth, countedGames: [...growth.countedGames] };
  for (const item of fresh) {
    next.countedGames.push(`${session.id}:${item.round}`);
    if (item.score === 1) {
      next.wins += 1;
      next.currentStreak += 1;
      next.bestStreak = Math.max(next.bestStreak, next.currentStreak);
    } else if (item.score === 0.5) {
      next.draws += 1;
      next.currentStreak = 0;
    } else {
      next.losses += 1;
      next.currentStreak = 0;
      const fullMoves = item.moveCount || Math.floor((item.moves?.length || 0) / 2);
      if (fullMoves >= GRIT_MIN_FULL_MOVES) next.gritLosses += 1;
    }
  }
  next.countedGames = next.countedGames.slice(-2000);
  return next;
}

export function applyPuzzleSolved(growth, puzzleId, quality) {
  if (!puzzleId) return growth;
  const inSolved = growth.solvedIds.includes(puzzleId);
  const isClean = quality === 'clean';
  const inClean = growth.cleanIds.includes(puzzleId);
  if (inSolved && (!isClean || inClean)) return growth;
  return {
    ...growth,
    solvedIds: inSolved ? growth.solvedIds : [...growth.solvedIds, puzzleId],
    cleanIds: isClean && !inClean ? [...growth.cleanIds, puzzleId] : growth.cleanIds,
  };
}

export function applyStudyProgress(growth, gameId) {
  if (!gameId || growth.studiedIds.includes(gameId)) return growth;
  return { ...growth, studiedIds: [...growth.studiedIds, gameId] };
}

export function computeMetrics(growth, examRecords = [], promotions = []) {
  return {
    wins: growth.wins,
    draws: growth.draws,
    losses: growth.losses,
    gritLosses: growth.gritLosses,
    bestStreak: growth.bestStreak,
    solved: growth.solvedIds.length,
    clean: growth.cleanIds.length,
    studied: growth.studiedIds.length,
    examCount: examRecords.length,
    examPass: examRecords.filter((r) => r.passed).length,
    promoCount: promotions.length,
  };
}

export function isBadgeUnlocked(badge, metrics, unlockedIds) {
  if (badge.id === 'master-all') return BADGES.filter((b) => b.id !== 'master-all').every((b) => unlockedIds.includes(b.id));
  return (metrics[badge.metric] || 0) >= badge.threshold;
}

export function getUnlockedBadgeIds(metrics) {
  const unlocked = BADGES.filter((b) => b.id !== 'master-all' && (metrics[b.metric] || 0) >= b.threshold).map((b) => b.id);
  if (unlocked.length === BADGES.length - 1) unlocked.push('master-all');
  return unlocked;
}

export function getBadgeProgress(badge, metrics, unlockedIds) {
  if (badge.id === 'master-all') {
    const done = unlockedIds.filter((id) => id !== 'master-all').length;
    return { current: done, target: BADGES.length - 1, percent: Math.round((done / (BADGES.length - 1)) * 100) };
  }
  const current = Math.min(badge.threshold, metrics[badge.metric] || 0);
  return { current, target: badge.threshold, percent: Math.round((current / badge.threshold) * 100) };
}

export function findNextBadge(metrics, unlockedIds) {
  const candidates = BADGES.filter((b) => !b.hidden && !unlockedIds.includes(b.id));
  if (!candidates.length) return null;
  candidates.sort((a, b) => {
    const pa = (metrics[a.metric] || 0) / a.threshold;
    const pb = (metrics[b.metric] || 0) / b.threshold;
    return pb - pa || a.threshold - b.threshold;
  });
  return candidates[0];
}

export function pickFeaturedBadge(unlockedIds, preferredId) {
  if (preferredId && unlockedIds.includes(preferredId)) return preferredId;
  let bestId = null;
  let bestRank = 0;
  for (const id of unlockedIds) {
    const b = BADGES.find((item) => item.id === id);
    if (b) {
      const rank = TIER_META[b.tier].rank * 1000 + (b.threshold || 0);
      if (rank > bestRank) {
        bestRank = rank;
        bestId = id;
      }
    }
  }
  return bestId;
}
