import { beforeEach, describe, expect, it } from 'vitest';
import { HP_QUOTES, randomHeroPair } from './quotes.js';
import { createExamSession } from './exam.js';
import { buildPgnFromGame } from './game.js';
import {
  deleteStudent,
  getSessionUser,
  listStudents,
  loginStudent,
  logoutStudent,
  saveStudentProfile,
  updateStudentProfile,
} from '../utils/profiles.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  };
}

beforeEach(() => {
  globalThis.localStorage = createMemoryStorage();
  globalThis.sessionStorage = createMemoryStorage();
});

describe('哈利波特台词与选手建档', () => {
  it('台词全部为英文原文且随机换一句不与上一句重复', () => {
    expect(HP_QUOTES.length).toBeGreaterThanOrEqual(10);
    for (const q of HP_QUOTES) {
      expect(/[一-龥]/.test(q.text)).toBe(false);
      expect(q.author.length).toBeGreaterThan(0);
    }
    let pair = randomHeroPair();
    for (let i = 0; i < 20; i += 1) {
      const next = randomHeroPair(pair.index);
      expect(next.index).not.toBe(pair.index);
      expect(next.bg).toMatch(/^images\//);
      pair = next;
    }
  });

  it('考级会话与 PGN 使用登录选手姓名', () => {
    const session = createExamSession('5', { studentName: '小哈' });
    expect(session.studentName).toBe('小哈');
    expect(session.game.playerName).toBe('小哈');
    expect(buildPgnFromGame(session.game)).toMatch(/White "(小哈|[^"]+)"/);
    const whiteIsStudent = session.game.playerColor === 'w';
    const pgn = buildPgnFromGame(session.game);
    expect(pgn).toContain(whiteIsStudent ? 'White "小哈"' : 'Black "小哈"');
  });

  it('按姓名独立建档、修改级位、后台列表与删除', () => {
    const a = loginStudent(' 赫敏 ');
    expect(a.name).toBe('赫敏');
    expect(getSessionUser()).toBe('赫敏');
    loginStudent('罗恩');
    const b = getSessionUser();
    expect(b).toBe('罗恩');

    updateStudentProfile('赫敏', (p) => ({ ...p, currentGradeId: '3' }));
    saveStudentProfile('罗恩', { ...loginStudent('罗恩').profile, currentGradeId: '5' });
    const list = listStudents();
    expect(list.map((s) => s.name).sort()).toEqual(['罗恩', '赫敏']);
    expect(list.find((s) => s.name === '赫敏').currentGradeId).toBe('3');

    logoutStudent();
    expect(getSessionUser()).toBeNull();
    deleteStudent('赫敏');
    expect(listStudents().map((s) => s.name)).toEqual(['罗恩']);
  });
});
