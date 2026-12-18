import { useCallback } from 'react';
import { useAppStore } from '../state/appStoreContext.js';

function useSidebarResize() {
  const sidebarWidth = useAppStore(state => state.sidebarWidth);
  const setSidebarWidth = useAppStore(state => state.setSidebarWidth);

  const startSidebarDrag = useCallback((e) => {
    e.preventDefault();
    const drag = { startX: e.clientX, startW: sidebarWidth };
    const onMove = (ev) => {
      const delta = ev.clientX - drag.startX;
      setSidebarWidth(Math.max(140, Math.min(400, drag.startW + delta)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [sidebarWidth, setSidebarWidth]);

  return { sidebarWidth, startSidebarDrag };
}

function useResultsResize() {
  const resultsHeight = useAppStore(state => state.resultsHeight);
  const setResultsHeight = useAppStore(state => state.setResultsHeight);

  const startResultsDrag = useCallback((e) => {
    e.preventDefault();
    const container = e.currentTarget.closest('[data-editor-container]');
    if (!container) return;
    const totalH = container.getBoundingClientRect().height;
    const drag = { startY: e.clientY, startPct: resultsHeight, totalH };
    const onMove = (ev) => {
      const delta = ev.clientY - drag.startY;
      const deltaPct = (delta / drag.totalH) * 100;
      setResultsHeight(Math.max(15, Math.min(75, drag.startPct - deltaPct)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [resultsHeight, setResultsHeight]);

  return { resultsHeight, startResultsDrag };
}

export { useSidebarResize, useResultsResize };
