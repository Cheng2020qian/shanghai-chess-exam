import { useEffect, useState } from 'react';

// 对局棋盘全屏沉浸模式：负责状态切换、Esc 退出与页面滚动锁定
export function useBoardFullscreen() {
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (!fullscreen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setFullscreen(false);
    };
    document.body.classList.add('fullscreen-lock');
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('fullscreen-lock');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [fullscreen]);

  return {
    fullscreen,
    enter: () => setFullscreen(true),
    exit: () => setFullscreen(false),
    toggle: () => setFullscreen((value) => !value),
  };
}
