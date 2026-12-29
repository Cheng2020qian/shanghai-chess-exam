import { defaultGrowth, mergeGrowth } from '../domain/badges.js';

const SESSION_KEY = 'chase-me:session-user';
const INDEX_KEY = 'chase-me:student-index';
const LEGACY_KEY = 'sh-chess-exam:v3';
export const ADMIN_PASSWORD = 'chase2026';

export function studentStorageKey(name) {
  return `chase-me:student:${encodeURIComponent(name)}`;
}

export function defaultStudentProfile() {
  return {
    currentGradeId: 'none',
    boardTheme: 'gryffindor',
    pieceSet: 'wizard',
    soundEnabled: true,
    promotions: [],
    activeExam: null,
    examRecords: [],
    growth: defaultGrowth(),
    unlockedBadges: [],
    seenBadges: [],
    featuredBadgeId: null,
  };
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeIndex(list) {
  localStorage.setItem(INDEX_KEY, JSON.stringify(list));
}

function upsertIndex(name, profile) {
  const list = readJson(INDEX_KEY, []);
  const arr = Array.isArray(list) ? list.filter((item) => item && item.name !== name) : [];
  arr.push({ name, lastLoginAt: Date.now(), currentGradeId: profile.currentGradeId });
  writeIndex(arr);
}

export function getSessionUser() {
  try {
    return sessionStorage.getItem(SESSION_KEY) || null;
  } catch {
    return null;
  }
}

export function getStudentProfile(name) {
  const base = defaultStudentProfile();
  const saved = readJson(studentStorageKey(name), null);
  if (saved && typeof saved === 'object') {
    const growth = mergeGrowth(saved.growth);
    if (!saved.growth) {
      const legacySolved = readJson('chase-me:solved-puzzles:v1', {});
      if (legacySolved && typeof legacySolved === 'object') {
        growth.solvedIds = Object.keys(legacySolved);
        growth.cleanIds = Object.keys(legacySolved).filter((k) => legacySolved[k] === 'clean');
      }
    }
    return {
      ...base,
      ...saved,
      examRecords: Array.isArray(saved.examRecords) ? saved.examRecords : [],
      promotions: Array.isArray(saved.promotions) ? saved.promotions : [],
      growth,
      unlockedBadges: Array.isArray(saved.unlockedBadges) ? saved.unlockedBadges : [],
      seenBadges: Array.isArray(saved.seenBadges) ? saved.seenBadges : [],
      featuredBadgeId: saved.featuredBadgeId || null,
    };
  }
  // 首次为该姓名建档时沿用本机外观/音效偏好
  const legacy = readJson(LEGACY_KEY, null);
  if (legacy) {
    base.boardTheme = legacy.boardTheme || base.boardTheme;
    base.pieceSet = legacy.pieceSet || base.pieceSet;
    base.soundEnabled = legacy.soundEnabled !== false;
  }
  return base;
}

export function saveStudentProfile(name, profile) {
  if (!name) return;
  try {
    localStorage.setItem(studentStorageKey(name), JSON.stringify(profile));
    upsertIndex(name, profile);
  } catch {
    // 存储空间不足时保持内存状态可用
  }
}

export function loginStudent(rawName) {
  const name = String(rawName || '').trim().slice(0, 20);
  if (!name) throw new Error('请输入选手姓名');
  const profile = getStudentProfile(name);
  saveStudentProfile(name, profile);
  sessionStorage.setItem(SESSION_KEY, name);
  return { name, profile };
}

export function logoutStudent() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}

export function listStudents() {
  const index = readJson(INDEX_KEY, []);
  const arr = Array.isArray(index) ? index : [];
  return arr
    .filter((item) => item && item.name)
    .map((item) => ({
      ...getStudentProfile(item.name),
      name: item.name,
      lastLoginAt: item.lastLoginAt || 0,
    }))
    .sort((a, b) => b.lastLoginAt - a.lastLoginAt);
}

export function updateStudentProfile(name, updater) {
  const next = updater(getStudentProfile(name));
  saveStudentProfile(name, next);
  return next;
}

export function deleteStudent(name) {
  localStorage.removeItem(studentStorageKey(name));
  const index = readJson(INDEX_KEY, []);
  if (Array.isArray(index)) writeIndex(index.filter((item) => item?.name !== name));
  if (getSessionUser() === name) logoutStudent();
}
