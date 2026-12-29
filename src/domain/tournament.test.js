import { describe, expect, it } from 'vitest';
import { completeCurrentRound, createTournament, getStandings, getStudentPairing, STUDENT_ID } from './tournament.js';
import { getLevel } from './levels.js';

describe('40人模拟瑞士制编排', () => {
  for (const levelId of ['none', '5', '2']) {
    it(`${levelId} 级打满规定轮次且学生不重复对手`, () => {
      const level = getLevel(levelId);
      let t = createTournament(levelId, () => 0.42);
      const studentOpponents = [];
      for (let r = 1; r <= level.rounds; r += 1) {
        expect(t.currentRound).toBe(r);
        expect(t.pairings.length).toBe(20);
        const pairing = getStudentPairing(t);
        expect(pairing).toBeTruthy();
        const opponent = pairing.whiteId === STUDENT_ID ? pairing.blackId : pairing.whiteId;
        expect(studentOpponents).not.toContain(opponent);
        studentOpponents.push(opponent);

        const playerMap = new Map(t.players.map((p) => [p.id, p]));
        expect(playerMap.get(pairing.whiteId)).toBeTruthy();
        t = completeCurrentRound(t, 0.5, levelId, () => 0.3);
      }
      expect(t.results).toHaveLength(level.rounds * 20);
      expect(t.currentRound).toBe(level.rounds);
      expect(t.pairings).toHaveLength(0);
      const standings = getStandings(t);
      expect(standings).toHaveLength(40);
      const student = standings.find((p) => p.id === STUDENT_ID);
      expect(student.score).toBe(level.rounds * 0.5);
      expect(student.opponents).toHaveLength(level.rounds);
    });
  }
});
