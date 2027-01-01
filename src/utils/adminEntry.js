export const ADMIN_HASH = '#admin';

// 独立后台入口：通过 URL hash 判定，静态站点无需额外的服务器路由配置
export function isAdminEntry(hash = typeof window === 'undefined' ? '' : window.location.hash) {
  return hash === ADMIN_HASH;
}

// 退出后台时清掉 hash，避免刷新后再次进入后台
export function clearAdminHash() {
  if (typeof window !== 'undefined' && window.location.hash === ADMIN_HASH) {
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }
}
