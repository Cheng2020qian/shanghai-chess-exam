export const SOURCE_META = {
  title: '2027年1月上海市国际象棋升级赛规程（试行）',
  organizer: '上海市象棋协会',
  date: '2027年1月16日、17日（周六、周日）',
  registration: '2026年12月31日 — 2027年1月11日17:00截止',
  venues: {
    venue1: '赛场一 · 北外滩金茂时尚生活中心（虹口区公平路36号地下一层）',
    venue2: '赛场二 · 上海交通大学附属小学西校区（徐汇区番禺路1138号，近南丹路）',
  },
};

const FULL_DAY_TIMES = ['8:30', '9:30', '10:30', '12:30', '13:30', '14:30', '15:30'];

const LEVEL_DEFINITIONS = [
  {
    id: 'none',
    grade: '无级',
    nextGradeId: '10',
    group: '无级组',
    venueKey: 'venue2',
    dateLabel: '1月16日',
    startLabel: '15:30开始',
    roundTimes: ['15:30'],
    rounds: 5,
    targetScore: 2,
    clockMinutes: 25,
    defaultClockMinutes: 15,
    band: 0,
    opponentRating: 1000,
    opponentSpread: 60,
    openingFocus: '王兵开局与基本子力走法、王的保护、一步杀与避免白送棋子',
  },
  {
    id: '10',
    grade: '10级',
    nextGradeId: '9',
    group: '10级',
    venueKey: 'venue1',
    dateLabel: '1月17日',
    startLabel: '10:30开始',
    roundTimes: ['10:30'],
    rounds: 5,
    targetScore: 2,
    clockMinutes: 25,
    defaultClockMinutes: 15,
    band: 1,
    opponentRating: 1080,
    opponentSpread: 60,
    openingFocus: '中心控制、出子顺序、王车易位与简单战术（击双、牵制）',
  },
  {
    id: '9',
    grade: '9级',
    nextGradeId: '8',
    group: '8级、9级组',
    venueKey: 'venue1',
    dateLabel: '1月16日',
    startLabel: '14:00开始',
    roundTimes: ['14:00'],
    rounds: 5,
    targetScore: 2,
    clockMinutes: 25,
    defaultClockMinutes: 15,
    band: 2,
    opponentRating: 1150,
    opponentSpread: 65,
    openingFocus: '常见开局结构、子力协调、简单杀王组合与残局基础',
  },
  {
    id: '8',
    grade: '8级',
    nextGradeId: '7',
    group: '8级、9级组',
    venueKey: 'venue1',
    dateLabel: '1月16日',
    startLabel: '14:00开始',
    roundTimes: ['14:00'],
    rounds: 5,
    targetScore: 2.5,
    clockMinutes: 25,
    defaultClockMinutes: 15,
    band: 3,
    opponentRating: 1220,
    opponentSpread: 70,
    openingFocus: '意大利、西班牙等开放布局，战术组合与中局子力兑换',
  },
  {
    id: '7',
    grade: '7级',
    nextGradeId: '6',
    group: '7级组',
    venueKey: 'venue1',
    dateLabel: '1月17日',
    startLabel: '9:00开始',
    roundTimes: ['9:00'],
    rounds: 5,
    targetScore: 2.5,
    clockMinutes: 25,
    defaultClockMinutes: 15,
    band: 4,
    opponentRating: 1290,
    opponentSpread: 70,
    openingFocus: '开局基本阵型、兵型结构、叠兵弱点与战术连续性',
  },
  {
    id: '6',
    grade: '6级',
    nextGradeId: '5',
    group: '6级组',
    venueKey: 'venue1',
    dateLabel: '1月17日',
    startLabel: '8:30开始',
    roundTimes: ['8:30'],
    rounds: 5,
    targetScore: 2.5,
    clockMinutes: 25,
    defaultClockMinutes: 15,
    band: 5,
    opponentRating: 1370,
    opponentSpread: 75,
    openingFocus: '后兵开局体系、空间争夺、弃子战术计算与王兵残局',
  },
  {
    id: '5',
    grade: '5级',
    nextGradeId: '4',
    group: '4级、5级组',
    venueKey: 'venue1',
    dateLabel: '1月16日',
    startLabel: '8:30起 · 共7轮',
    roundTimes: FULL_DAY_TIMES,
    rounds: 7,
    targetScore: 4,
    clockMinutes: 25,
    defaultClockMinutes: 25,
    band: 6,
    opponentRating: 1470,
    opponentSpread: 85,
    openingFocus: '主变分支理解、子力位置优劣、引离/闪击组合与优势残局转化',
  },
  {
    id: '4',
    grade: '4级',
    nextGradeId: '3',
    group: '4级、5级组',
    venueKey: 'venue1',
    dateLabel: '1月16日',
    startLabel: '8:30起 · 共7轮',
    roundTimes: FULL_DAY_TIMES,
    rounds: 7,
    targetScore: 4,
    clockMinutes: 25,
    defaultClockMinutes: 25,
    band: 7,
    opponentRating: 1570,
    opponentSpread: 90,
    openingFocus: '体系化开局、局面性弃子判断、子力穿透与多步战术防守',
  },
  {
    id: '3',
    grade: '3级',
    nextGradeId: '2',
    group: '2级、3级组',
    venueKey: 'venue2',
    dateLabel: '1月16日',
    startLabel: '8:30起 · 共7轮',
    roundTimes: FULL_DAY_TIMES,
    rounds: 7,
    targetScore: 4.5,
    clockMinutes: 25,
    defaultClockMinutes: 25,
    band: 8,
    opponentRating: 1670,
    opponentSpread: 90,
    openingFocus: '尖锐主变、动态兵型、精确计算与复杂中局转换',
  },
  {
    id: '2',
    grade: '2级',
    nextGradeId: '1',
    group: '2级、3级组',
    venueKey: 'venue2',
    dateLabel: '1月16日',
    startLabel: '8:30起 · 共7轮',
    roundTimes: FULL_DAY_TIMES,
    rounds: 7,
    targetScore: 4.5,
    clockMinutes: 25,
    defaultClockMinutes: 25,
    band: 9,
    opponentRating: 1750,
    opponentSpread: 85,
    openingFocus: '完整开局准备、深度战术计算、战略弱点施压与技术性残局',
  },
];

export const GRADE_LABELS = Object.fromEntries([
  ...LEVEL_DEFINITIONS.map((item) => [item.id, item.grade]),
  ['1', '1级'],
]);

export const LEVELS = LEVEL_DEFINITIONS.map((item) => {
  // 与 tournament.js 实际对手分生成范围严格一致：base ± spread ± 24（i%5 偏移）
  const lo = item.opponentRating - item.opponentSpread - 24;
  const hi = item.opponentRating + item.opponentSpread + 24;
  return {
    ...item,
    nextGrade: GRADE_LABELS[item.nextGradeId],
    venue: SOURCE_META.venues[item.venueKey],
    aiRangeLabel: `${lo}–${hi}`,
  };
});

export const LEVEL_MAP = Object.fromEntries(LEVELS.map((level) => [level.id, level]));

export function getLevel(levelId) {
  return LEVEL_MAP[levelId] || LEVELS[0];
}

export const BOARD_THEMES = [
  { id: 'gryffindor', name: '狮院红金', light: '#efe3c8', dark: '#9b2d30', frame: '#3a1c1e', accent: '#f2c14e', note: '格兰芬多勇气 · 古堡石砖' },
  { id: 'slytherin', name: '蛇院绿银', light: '#e4ede8', dark: '#1e5c4c', frame: '#162c28', accent: '#c9d6d2', note: '斯莱特林谋略 · 古堡石砖' },
  { id: 'ravenclaw', name: '鹰院蓝铜', light: '#e6edf8', dark: '#2f5389', frame: '#1b253b', accent: '#d69a52', note: '拉文克劳智慧 · 古堡石砖' },
  { id: 'hufflepuff', name: '獾院暖金', light: '#f7eecd', dark: '#b88724', frame: '#2e2818', accent: '#f5d76e', note: '赫奇帕奇坚定 · 古堡石砖' },
];

export const HOUSE_META = {
  gryffindor: {
    id: 'gryffindor', shortName: '狮院', name: '格兰芬多', enName: 'Gryffindor',
    crest: 'HOUSE GRYFFINDOR',
    motto: 'Their daring, nerve and chivalry set Gryffindors apart.',
    subline: 'CHASE ME · WIZARD CHESS',
    image: 'images/house-gryffindor.svg',
  },
  slytherin: {
    id: 'slytherin', shortName: '蛇院', name: '斯莱特林', enName: 'Slytherin',
    crest: 'HOUSE SLYTHERIN',
    motto: 'Slytherin will help you on your way to greatness.',
    subline: 'CHASE ME · WIZARD CHESS',
    image: 'images/house-slytherin.svg',
  },
  ravenclaw: {
    id: 'ravenclaw', shortName: '鹰院', name: '拉文克劳', enName: 'Ravenclaw',
    crest: 'HOUSE RAVENCLAW',
    motto: "Wit beyond measure is man's greatest treasure.",
    subline: 'CHASE ME · WIZARD CHESS',
    image: 'images/house-ravenclaw.svg',
  },
  hufflepuff: {
    id: 'hufflepuff', shortName: '獾院', name: '赫奇帕奇', enName: 'Hufflepuff',
    crest: 'HOUSE HUFFLEPUFF',
    motto: 'Those patient Hufflepuffs are true and unafraid of toil.',
    subline: 'CHASE ME · WIZARD CHESS',
    image: 'images/house-hufflepuff.svg',
  },
};

export const PIECE_SETS = [
  { id: 'wizard', name: '魔法石像棋', note: '巫师棋 · 城堡石雕风' },
  { id: 'cburnett', name: '经典标准', note: '考级实战通用轮廓' },
  { id: 'staunty', name: '比赛立体', note: '斯汤顿立体风格' },
  { id: 'merida', name: '典雅线描', note: '轻盈利落的线条' },
  { id: 'leipzig', name: '学院派', note: '复古教学棋具风' },
];

export const SIMULATED_NAMES = [
  '林知远', '周棋安', '陈星野', '许清和', '沈亦辰', '顾明轩', '苏念安', '陆景行', '叶书航', '唐以宁',
  '江承宇', '方知夏', '韩沐阳', '秦朗', '孟繁星', '罗一诺', '梁述白', '宋雨桐', '郑好', '谢云舟',
  '冯嘉树', '于思齐', '董浩然', '萧然', '程可欣', '曹俊熙', '袁满', '邓凯文', '许诺', '傅诗涵',
  '曾子墨', '吕佳琪', '蔡天佑', '蒋安然', '余墨白', '杜若飞', '魏晨曦', '薛亦凡', '贺兰青',
];

export const CHINESE_PIECE_NAMES = {
  p: '兵', n: '马', b: '象', r: '车', q: '后', k: '王',
};

export const PROMOTION_NAMES = { q: '后', r: '车', b: '象', n: '马' };
