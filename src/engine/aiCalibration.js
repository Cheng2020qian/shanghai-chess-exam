// AI 对手强度标定模块（纯函数，浏览器与离线自对弈脚本共用）
// 标定方法：使用本地 stockfish-19-lite-single（Hash 16、Skill Level 20、MultiPV 10），
// 由人类失误混合模型 pickHumanLikeMove 选出着法，与 UCI_LimitStrength=true 的时间制锚点（UCI_Elo 1320 锚定为 1320 分）
// 做多轮自对弈并按 Bradley-Terry / Elo MM 算法拟合等效强度（拟合最大残差 < 0.2 盘）。
// 注意：此处“参考棋力”是本地引擎自对弈标定的练习参考值，不等同于 FIDE 或上海棋协官方等级分。

export const CALIBRATION_META = {
  engine: 'stockfish-19-lite-single',
  hashMb: 16,
  skillLevel: 20,
  multiPv: 10,
  anchorNote: '锚点：Stockfish UCI_LimitStrength=true, UCI_Elo=1320, movetime=250ms 记为 1320 标定分',
  calibratedAt: '2026-12-29',
};

// 实测锚点：全部来自同一统一自对弈 MM 模型（636 盘拟合，最大残差 0.00，UCI_Elo=1320 时间制锚点固定为 1320 标定分），
// 每个 elo 字段即该参数组合的真实自对弈拟合分（取整），确保插值标尺严格自洽、不混用跨批次分数。
export const CALIBRATED_ANCHORS = [
  { elo: 869, depth: 3, slipRate: 0.68, minLossCp: 80, maxLossCp: 750, moveTimeMs: 120 },
  { elo: 936, depth: 3, slipRate: 0.62, minLossCp: 80, maxLossCp: 740, moveTimeMs: 120 },
  { elo: 1031, depth: 3, slipRate: 0.55, minLossCp: 80, maxLossCp: 700, moveTimeMs: 120 },
  { elo: 1090, depth: 3, slipRate: 0.5, minLossCp: 80, maxLossCp: 700, moveTimeMs: 120 },
  { elo: 1132, depth: 3, slipRate: 0.46, minLossCp: 80, maxLossCp: 680, moveTimeMs: 120 },
  { elo: 1234, depth: 3, slipRate: 0.39, minLossCp: 80, maxLossCp: 650, moveTimeMs: 120 },
  { elo: 1271, depth: 3, slipRate: 0.33, minLossCp: 80, maxLossCp: 620, moveTimeMs: 120 },
  { elo: 1341, depth: 3, slipRate: 0.305, minLossCp: 80, maxLossCp: 600, moveTimeMs: 120 },
  { elo: 1447, depth: 3, slipRate: 0.285, minLossCp: 80, maxLossCp: 600, moveTimeMs: 120 },
  { elo: 1540, depth: 4, slipRate: 0.22, minLossCp: 80, maxLossCp: 520, moveTimeMs: 160 },
  { elo: 1623, depth: 4, slipRate: 0.15, minLossCp: 80, maxLossCp: 520, moveTimeMs: 160 },
  { elo: 1716, depth: 4, slipRate: 0.115, minLossCp: 80, maxLossCp: 520, moveTimeMs: 160 },
  { elo: 1788, depth: 4, slipRate: 0.09, minLossCp: 80, maxLossCp: 520, moveTimeMs: 160 },
  { elo: 1828, depth: 5, slipRate: 0.05, minLossCp: 80, maxLossCp: 520, moveTimeMs: 220 },
  { elo: 1921, depth: 5, slipRate: 0.03, minLossCp: 80, maxLossCp: 520, moveTimeMs: 220 },
];

export const TARGET_ELO_MIN = 900;
export const TARGET_ELO_MAX = 1900;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function anchorToProfile(anchor, elo) {
  return {
    targetElo: elo,
    limitStrength: false,
    skill: 20,
    depth: anchor.depth,
    multiPv: 10,
    slipRate: Number(anchor.slipRate.toFixed(4)),
    minLossCp: anchor.minLossCp,
    maxLossCp: anchor.maxLossCp,
    moveTimeMs: anchor.moveTimeMs,
  };
}

// 根据目标标定棋力分，生成传给 Stockfish 的搜索参数与人类失误模型参数
export function buildCalibratedProfile(targetElo) {
  const elo = clamp(Math.round(targetElo), TARGET_ELO_MIN, TARGET_ELO_MAX);
  const anchors = CALIBRATED_ANCHORS;
  if (elo <= anchors[0].elo) return anchorToProfile(anchors[0], elo);
  if (elo >= anchors[anchors.length - 1].elo) return anchorToProfile(anchors[anchors.length - 1], elo);

  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (elo < a.elo || elo > b.elo) continue;
    if (a.depth !== b.depth) {
      // 搜索深度切换点取较近的锚点，避免跨深度插值（保持不同深度参数各自可解释）
      return anchorToProfile(elo - a.elo < b.elo - elo ? a : b, elo);
    }
    const t = (elo - a.elo) / (b.elo - a.elo);
    return anchorToProfile({
      depth: a.depth,
      slipRate: a.slipRate + (b.slipRate - a.slipRate) * t,
      minLossCp: Math.round(a.minLossCp + (b.minLossCp - a.minLossCp) * t),
      maxLossCp: Math.round(a.maxLossCp + (b.maxLossCp - a.maxLossCp) * t),
      moveTimeMs: Math.round(a.moveTimeMs + (b.moveTimeMs - a.moveTimeMs) * t),
    }, elo);
  }
  return anchorToProfile(anchors[0], elo);
}

export function getProfileForOpponent(level, opponentRating) {
  const rating = Number.isFinite(opponentRating) ? opponentRating : level.opponentRating;
  // 开局多样性由失误模型自然抽样提供，不外加固定开局库覆盖以免人为拔高开局强度，保持与离线标定条件一致
  return { ...buildCalibratedProfile(rating), bookChance: 0 };
}
