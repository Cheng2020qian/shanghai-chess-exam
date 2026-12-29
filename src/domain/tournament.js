import { getLevel, SIMULATED_NAMES } from './levels.js';

export const STUDENT_ID = 'student';

function scoreOf(player) {
  return player.score;
}

function buildPairings(players, round, rng) {
  const byId = new Map(players.map((player) => [player.id, { ...player }]));
  const ordered = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return rng() - 0.5;
  });
  const used = new Set();
  const pairings = [];

  for (const player of ordered) {
    if (used.has(player.id)) continue;
    const candidates = ordered.filter((candidate) => {
      if (candidate.id === player.id || used.has(candidate.id)) return false;
      return !player.opponents.includes(candidate.id);
    });
    const pool = candidates.length > 0
      ? candidates
      : ordered.filter((candidate) => candidate.id !== player.id && !used.has(candidate.id));
    const topScore = pool.length ? scoreOf(byId.get(pool[0].id)) : 0;
    const close = pool.filter((candidate) => Math.abs(candidate.score - topScore) <= 1);
    const opponent = (close.length ? close : pool)[Math.floor(rng() * Math.min(close.length || pool.length, 4))] || null;
    if (!opponent) continue;

    used.add(player.id);
    used.add(opponent.id);

    let whiteId;
    let blackId;
    if (player.id === STUDENT_ID || opponent.id === STUDENT_ID) {
      const student = player.id === STUDENT_ID ? player : opponent;
      const other = student === player ? opponent : player;
      whiteId = student.whiteCount <= student.blackCount
        ? STUDENT_ID
        : other.whiteCount <= other.blackCount ? other.id : STUDENT_ID;
      blackId = whiteId === player.id ? opponent.id : player.id;
    } else if (player.whiteCount < opponent.whiteCount) {
      whiteId = player.id;
      blackId = opponent.id;
    } else if (opponent.whiteCount < player.whiteCount) {
      whiteId = opponent.id;
      blackId = player.id;
    } else {
      whiteId = rng() < 0.5 ? player.id : opponent.id;
      blackId = whiteId === player.id ? opponent.id : player.id;
    }

    pairings.push({ whiteId, blackId, round });
  }

  return pairings;
}

export function createTournament(levelId, rng = Math.random) {
  const level = getLevel(levelId);
  const players = [
    {
      id: STUDENT_ID,
      name: '我',
      rating: level.opponentRating,
      score: 0,
      opponents: [],
      whiteCount: 0,
      blackCount: 0,
      isStudent: true,
    },
    ...SIMULATED_NAMES.map((name, index) => ({
      id: `p-${index + 1}`,
      name,
      rating: Math.round(level.opponentRating + (rng() - 0.5) * 2 * level.opponentSpread + (index % 5) * 12 - 24),
      score: 0,
      opponents: [],
      whiteCount: 0,
      blackCount: 0,
      isStudent: false,
    })),
  ];
  return {
    size: players.length,
    currentRound: 1,
    players,
    pairings: buildPairings(players, 1, rng),
    results: [],
  };
}

export function getStudentPairing(tournament) {
  return tournament.pairings.find(
    (pairing) => pairing.whiteId === STUDENT_ID || pairing.blackId === STUDENT_ID,
  ) || null;
}

export function getPlayerMap(tournament) {
  return new Map(tournament.players.map((player) => [player.id, player]));
}

function simulatedGameScore(white, black, rng) {
  const drawChance = 0.26;
  const expectedWhite = 1 / (1 + 10 ** ((black.rating - white.rating) / 400));
  const roll = rng();
  if (roll < drawChance) return 0.5;
  const decisiveRoll = (roll - drawChance) / (1 - drawChance);
  return decisiveRoll < expectedWhite ? 1 : 0;
}

export function completeCurrentRound(tournament, studentScore, levelId, rng = Math.random) {
  const level = getLevel(levelId);
  const currentRound = tournament.currentRound;
  const playerMap = getPlayerMap(tournament);
  const updatedPlayers = new Map(
    tournament.players.map((player) => [player.id, { ...player, opponents: [...player.opponents] }]),
  );
  const roundRecords = [];

  for (const pairing of tournament.pairings) {
    const white = playerMap.get(pairing.whiteId);
    const black = playerMap.get(pairing.blackId);
    let whiteScore;
    if (pairing.whiteId === STUDENT_ID) {
      whiteScore = studentScore;
    } else if (pairing.blackId === STUDENT_ID) {
      whiteScore = 1 - studentScore;
    } else {
      whiteScore = simulatedGameScore(white, black, rng);
    }
    const blackScore = 1 - whiteScore;
    const nextWhite = updatedPlayers.get(pairing.whiteId);
    const nextBlack = updatedPlayers.get(pairing.blackId);
    nextWhite.score += whiteScore;
    nextBlack.score += blackScore;
    nextWhite.opponents.push(black.id);
    nextBlack.opponents.push(white.id);
    nextWhite.whiteCount += 1;
    nextBlack.blackCount += 1;
    roundRecords.push({
      round: currentRound,
      whiteId: white.id,
      blackId: black.id,
      whiteScore,
      blackScore,
    });
  }

  const isLastRound = currentRound >= level.rounds;
  const nextPlayers = [...updatedPlayers.values()];
  const nextRound = isLastRound ? currentRound : currentRound + 1;

  return {
    ...tournament,
    currentRound: nextRound,
    players: nextPlayers,
    pairings: isLastRound ? [] : buildPairings(nextPlayers, nextRound, rng),
    results: [...tournament.results, ...roundRecords],
  };
}

export function getStandings(tournament) {
  const players = tournament.players.map((player) => ({ ...player }));
  const scoreMap = new Map(players.map((player) => [player.id, player.score]));
  for (const player of players) {
    player.buchholz = player.opponents.reduce((sum, id) => sum + (scoreMap.get(id) || 0), 0);
  }
  return players
    .sort((a, b) => b.score - a.score || b.buchholz - a.buchholz || b.rating - a.rating)
    .map((player, index) => ({ ...player, rank: index + 1 }));
}
