import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Chess } from 'chess.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, '../public/pgn');
fs.mkdirSync(outDir, { recursive: true });

function buildPgn({ event, eco, white, black, date, result = '*', level, notes, moves, comments = {} }) {
  const chess = new Chess();
  moves.forEach((san) => chess.move(san));
  const verbose = chess.history({ verbose: true });

  const headers = [
    `[Event "${event}"]`,
    `[Site "Chase ME 棋谱库"]`,
    `[Date "${date}"]`,
    '[Round "1"]',
    `[White "${white}"]`,
    `[Black "${black}"]`,
    `[Result "${result}"]`,
    `[ECO "${eco}"]`,
    `[Level "${level}"]`,
    `[Notes "${notes}"]`,
  ];

  const tokens = [];
  verbose.forEach((move, index) => {
    if (index % 2 === 0) tokens.push(`${Math.floor(index / 2) + 1}.`);
    else if (index === 0) tokens.push('1...');
    tokens.push(move.san);
    if (comments[index + 1]) tokens.push(`{${comments[index + 1]}}`);
  });
  tokens.push(result);

  const lines = [];
  let line = '';
  for (const token of tokens) {
    if (!line) line = token;
    else if (line.length + token.length + 1 <= 80) line += ` ${token}`;
    else { lines.push(line); line = token; }
  }
  if (line) lines.push(line);
  return `${headers.join('\n')}\n\n${lines.join('\n')}`;
}

const collections = [
  {
    id: 'classic-tactics',
    title: '经典战术名局',
    file: 'classic-tactics.pgn',
    category: '名局精讲',
    levelRange: '全级别',
    description: '歌剧院对局、不朽对局与莱加尔陷阱，训练开放线进攻和弃子直觉。',
    games: [
      {
        event: '巴黎歌剧院对局 · Opera Game', eco: 'C41', white: 'Paul Morphy', black: 'Brunswick & Isouard',
        date: '1858.11.02', result: '1-0', level: '无级–5级',
        notes: '快速出子与开放线的典范：白方每一步都服务于发展子力，最后用后排车与轻子配合完成杀王。',
        moves: ['e4', 'e5', 'Nf3', 'd6', 'd4', 'Bg4', 'dxe5', 'Bxf3', 'Qxf3', 'dxe5', 'Bc4', 'Nf6', 'Qb3', 'Qe7', 'Nc3', 'c6', 'Bg5', 'b5', 'Nxb5', 'cxb5', 'Bxb5+', 'Nbd7', 'O-O-O', 'Rd8', 'Rxd7', 'Rxd7', 'Rd1', 'Qe6', 'Bxd7+', 'Nxd7', 'Qb8+', 'Nxb8', 'Rd8#'],
        comments: {
          3: '菲利多防御：黑方巩固 e5 兵，但出子略慢。',
          7: '黑方用象换掉白马，给了白后理想的开放线路。',
          12: '黑方跳马守住 d5，却没有注意白方已经在瞄准 b7。',
          19: '经典战术弃子！Nxb5 撕开王前兵阵，迫使黑方防线崩溃。',
          23: '白方长易位，最后一辆车直接投入 d 线，出子优势转为胜势。',
          25: '弃车杀法第一步：清除挡路的黑马并引开防守子。',
          31: '弃后引离！Qb8+ 逼黑马离开防守格，为 Rd8# 铺路。',
        },
      },
      {
        event: '不朽对局 · Immortal Game', eco: 'C33', white: 'Adolf Anderssen', black: 'Lionel Kieseritzky',
        date: '1851.06.21', result: '1-0', level: '4级–2级',
        notes: '王翼弃兵历史上的巅峰名局。理解开放线、先手与双车弃子的长期补偿，而非只看子力得失。',
        moves: ['e4', 'e5', 'f4', 'exf4', 'Bc4', 'Qh4+', 'Kf1', 'b5', 'Bxb5', 'Nf6', 'Nf3', 'Qh6', 'd3', 'Nh5', 'Nh4', 'Qg5', 'Nf5', 'c6', 'g4', 'Nf6', 'Rg1', 'cxb5', 'h4', 'Qg6', 'h5', 'Qg5', 'Qf3', 'Ng8', 'Bxf4', 'Qf6', 'Nc3', 'Bc5', 'Nd5', 'Qxb2', 'Bd6', 'Bxg1', 'e5', 'Qxa1+', 'Ke2', 'Na6', 'Nxg7+', 'Kd8', 'Qf6+', 'Nxf6', 'Be7#'],
        comments: {
          3: '王翼弃兵：白方主动制造 e 线和 f 线压力。',
          24: 'h5 驱后并不断扩大空间，黑后虽然吃掉不少子，位置却很被动。',
          33: 'Nd5 直接弃后诱敌，白方三个轻子开始围攻黑王。',
          38: '不朽对局的核心：白方已弃后、双车，甚至弃掉白马，所有子力都瞄准 e7/f7。',
          45: 'Qf6+ 弃后逼黑马回防，随后象走 e7 完成绝妙的双轻子杀王。',
        },
      },
      {
        event: '莱加尔弃后陷阱 · Legal Trap', eco: 'C50', white: 'Légal de Kermeur', black: 'Saint-Brieuc',
        date: '1750.01.01', result: '1-0', level: '无级–8级',
        notes: '初学者必知的常见陷阱：黑方象牵马看似得子，实则白方有弃后连将杀的计算。',
        moves: ['e4', 'e5', 'Nf3', 'd6', 'Bc4', 'Bg4', 'Nc3', 'g6', 'Nxe5', 'Bxd1', 'Bxf7+', 'Ke7', 'Nd5#'],
        comments: {
          6: 'Bg4 用象牵制 f3 马，是无级到 6 级最常见的局面之一。',
          9: 'Nxe5！故意弃后，引诱黑象吃掉 d1 的后。黑方必须先算清 Bxd1 的后果。',
          12: 'Bxf7+ 把黑王逼出，马后到 d5 一步杀。计算清楚比贪吃子更重要。',
        },
      },
    ],
  },
  {
    id: 'openings-e4',
    title: '王兵开局主线库',
    file: 'openings-e4.pgn',
    category: '开局主线',
    levelRange: '无级–4级',
    description: '意大利、西班牙与西西里三条主线，可替换为自己的开局备课棋谱。',
    games: [
      {
        event: '意大利开局 · 双马防御主线', eco: 'C55', white: '白方示范', black: '黑方示范',
        date: '2026.12.29', level: '无级–6级',
        notes: '双方快速出子、争夺 d4 中心点。白方 d3 稳健出子后再准备 c3-d4 中心突破。',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'c3', 'Nf6', 'd3', 'd6', 'O-O', 'O-O', 'Re1', 'a6', 'Bb3', 'Ba7', 'Nbd2', 'Be6', 'Nf1', 'Nd7', 'Ba4', 'h6', 'Ng3', 'Rfe8', 'Bd2', 'Qe7'],
        comments: { 2: 'Nf3 攻击 e5 兵并抢出子速度。', 7: 'c3 为 d4 挺兵做准备，形成意大利经典兵链。', 12: '双方短易位完成，接下来争夺中心与王翼空间。' },
      },
      {
        event: '西班牙开局（鲁伊·洛佩兹）', eco: 'C70', white: '白方示范', black: '黑方示范',
        date: '2026.12.29', level: '5级–3级',
        notes: 'Bb5 瞄准保护 e5 兵的马，长期向 a、b 翼与中心施压。',
        moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Ba4', 'Nf6', 'O-O', 'Be7', 'Re1', 'b5', 'Bb3', 'd6', 'c3', 'O-O', 'h3', 'Nb8', 'd4', 'Nbd7', 'Nbd2', 'Bb7', 'Bc2', 'Re8', 'Nf1', 'Bf8', 'Ne3', 'g6', 'a4', 'c5'],
        comments: { 5: 'a6 逼象表态，是莫菲变例的起点。', 18: 'h3 防黑象钉住 f3 马，同时为后续 Ne3-f5 腾位。', 19: 'd4 打开中心，双方子力开始围绕 d4/e4 进行交换。' },
      },
      {
        event: '西西里防御 · 纳道尔夫变例', eco: 'B90', white: '白方示范', black: '黑方示范',
        date: '2026.12.29', level: '4级–2级',
        notes: 'c5 打破对称，黑方争夺半开放 c 线；白方保持中心空间优势，反击与攻王节奏极快。',
        moves: ['e4', 'c5', 'Nf3', 'd6', 'd4', 'cxd4', 'Nxd4', 'Nf6', 'Nc3', 'a6', 'Be3', 'e5', 'Nb3', 'Be6', 'f3', 'Be7', 'Qd2', 'O-O', 'O-O-O', 'Nbd7', 'g4', 'b5', 'g5', 'Nh5', 'Kb1', 'Nb6', 'h4', 'Rc8'],
        comments: { 2: 'c5 不让白方轻松形成 e4-d4 对称中心。', 10: 'a6 控制 b5 格，准备后翼 b5 扩张。', 21: '双方异向易位，互相进攻对方王翼，计算要求很高。' },
      },
    ],
  },
  {
    id: 'openings-d4',
    title: '后兵开局主线库',
    file: 'openings-d4.pgn',
    category: '开局主线',
    levelRange: '无级–4级',
    description: '后翼弃兵拒后局、斯拉夫防御与伦敦体系三条主线，适合中高级别棋谱替换。',
    games: [
      {
        event: '后翼弃兵拒后局 · 正统主线', eco: 'D30', white: '白方示范', black: '黑方示范',
        date: '2026.12.29', level: '无级–5级',
        notes: 'd4、d5 正面对称对抗，白方用 c4 动摇 d5 兵，cxd5 后形成著名的少兵残局结构。',
        moves: ['d4', 'd5', 'c4', 'e6', 'Nc3', 'Nf6', 'Bg5', 'Be7', 'e3', 'O-O', 'Nf3', 'h6', 'Bh4', 'c5', 'cxd5', 'Nxd5', 'Bxe7', 'Qxe7', 'Nxd5', 'exd5', 'Qc2', 'Be6', 'Qd2', 'Nd7', 'O-O-O', 'Rfd8'],
        comments: { 3: 'c4 后翼弃兵：用边兵挑战黑方中心 d5 兵。', 15: 'cxd5 交换简化，注意黑方吃回后中心兵型。', 18: 'exd5 形成悬孤兵/半开放 e 线相关结构，观察双方车路。' },
      },
      {
        event: '斯拉夫防御 · 主线', eco: 'D10', white: '白方示范', black: '黑方示范',
        date: '2026.12.29', level: '6级–3级',
        notes: '用 c6 支持 d5，保留 c8 象的出路，子力协调比王翼弃兵体系更稳健。',
        moves: ['d4', 'd5', 'c4', 'c6', 'Nf3', 'Nf6', 'Nc3', 'dxc4', 'a4', 'Bf5', 'e3', 'e6', 'Bxc4', 'Bb4', 'O-O', 'O-O', 'Qe2', 'Nbd7', 'e4', 'Bg6', 'Rd1', 'Qc7', 'e5', 'Nd5', 'Bd2', 'Rad8'],
        comments: { 4: 'c6 支持 d5，同时为后翼留有 b5 的可能性。', 9: 'Bf5 抢在白方兵链封锁前把象调到棋盘外。' },
      },
      {
        event: '伦敦体系 · 稳健开局', eco: 'D02', white: '白方示范', black: '黑方示范',
        date: '2026.12.29', level: '无级–6级',
        notes: 'Bf4 在 c3 封锁兵链前出动象，结构清晰，适合建立稳定的开局体系。',
        moves: ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4', 'e6', 'e3', 'Bd6', 'Bd3', 'O-O', 'O-O', 'b6', 'Nbd2', 'Bb7', 'c3', 'Nbd7', 'Qe2', 'Ne4', 'Ne5', 'f5', 'f3', 'Ng5', 'Kh1', 'Rfe8'],
        comments: { 5: 'Bf4 先出象，是伦敦体系最鲜明的标志。', 15: 'c3 加固 d4 兵并形成稳固的金字塔兵链。' },
      },
    ],
  },
];

const manifestGames = [];
for (const collection of collections) {
  const validGames = collection.games.map(({ moves, comments, ...meta }) => buildPgn({ ...meta, moves, comments }));
  const content = validGames.join('\n\n') + '\n';
  fs.writeFileSync(path.join(outDir, collection.file), content, 'utf8');
  manifestGames.push({
    id: collection.id,
    title: collection.title,
    file: collection.file,
    category: collection.category,
    levelRange: collection.levelRange,
    description: collection.description,
  });
}

fs.writeFileSync(
  path.join(outDir, 'manifest.json'),
  `${JSON.stringify({ updatedAt: '2026-12-29', collections: manifestGames }, null, 2)}\n`,
  'utf8',
);

const helpText = `棋谱替换说明

1. 线上长期更新：
   - 直接替换本目录下的 .pgn 文件（文件名保持不变），推送 GitHub 后会自动重新部署。
   - 新增棋谱文件时，在本目录 manifest.json 的 collections 数组中增加一项：file（文件名）、title（标题）、category（分类）、levelRange（建议级别）、description（简介）。
   - 单个 .pgn 文件可以放多盘棋，每盘以 [Event "..."] 等标签头开始，盘与盘之间空一行。

2. 临时查看棋谱（无需改仓库）：
   - 在网页“棋谱研习”页点击“导入 PGN”或把 .pgn 文件拖进页面，即可本地查看与逐步播放。
   - 导入的棋谱只保存在当前浏览器内存中，刷新后恢复仓库棋谱库。

3. 格式要求：
   - 使用标准线性 PGN 与合法着法（如 e4、Nf3、O-O、e8=Q+）。当前解析器会跳过括号内的变例分支，只播放主线。
   - 支持 {中文讲解} 注释；网页“棋谱研习”页会同步显示当前步的注释。
   - 可选自定义标签：[Level "4级-2级"]（建议练习级别）、[Notes "一句话要点"]（开局/棋局要点）。
   - AI 对手在开局前 12 个半回合内会参考棋谱库中的主线（具体概率随级别变化），因此更新棋谱也能丰富模拟对手的开局变化。
`;
fs.writeFileSync(path.join(outDir, '使用说明.txt'), helpText, 'utf8');
console.log('Generated', collections.length, 'PGN collections in', outDir);
