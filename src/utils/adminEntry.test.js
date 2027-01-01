import { describe, expect, it } from 'vitest';
import { ADMIN_HASH, isAdminEntry } from './adminEntry.js';

describe('独立后台入口', () => {
  it('仅 hash 精确等于 #admin 时进入后台', () => {
    expect(isAdminEntry(ADMIN_HASH)).toBe(true);
    expect(isAdminEntry('')).toBe(false);
    expect(isAdminEntry('#admin/extra')).toBe(false);
    expect(isAdminEntry('#exam')).toBe(false);
  });
});
