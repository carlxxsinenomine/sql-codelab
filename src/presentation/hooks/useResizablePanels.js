import { useCallback, useRef, useState } from 'react';

function useSidebarResize(initialWidth = 210) {
  const [sidebarWidth, setSidebarWidth] = useState(initialWidth);
  const sidebarDrag = useRef(null);

  const startSidebarDrag = useCallback((e) => {
    e.preventDefault();
    sidebarDrag.current = { startX: e.clientX, startW: sidebarWidth };
    const onMove = (ev) => {
      const delta = ev.clientX - sidebarDrag.current.startX;
      setSidebarWidth(Math.max(140, Math.min(400, sidebarDrag.current.startW + delta)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [sidebarWidth]);

  return { sidebarWidth, startSidebarDrag };
}

function useResultsResize(initialHeight = 42) {
  const [resultsHeight, setResultsHeight] = useState(initialHeight);
  const resultsDrag = useRef(null);

  const startResultsDrag = useCallback((e) => {
    e.preventDefault();
    const container = e.currentTarget.closest('[data-editor-container]');
    if (!container) return;
    const totalH = container.getBoundingClientRect().height;
    resultsDrag.current = { startY: e.clientY, startPct: resultsHeight, totalH };
    const onMove = (ev) => {
      const delta = ev.clientY - resultsDrag.current.startY;
      const deltaPct = (delta / resultsDrag.current.totalH) * 100;
      setResultsHeight(Math.max(15, Math.min(75, resultsDrag.current.startPct - deltaPct)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [resultsHeight]);

  return { resultsHeight, startResultsDrag };
}

export { useSidebarResize, useResultsResize };
