'use client';

import { useEffect } from 'react';

// Copies each table header text onto its cells as data-label, so that
// tables with the "rtable" class can show as labelled cards on phones (see index.css).
function labelTables() {
  document.querySelectorAll<HTMLTableElement>('table.rtable').forEach((table) => {
    const headers = Array.from(table.querySelectorAll('thead th')).map((th) => (th.textContent || '').trim());
    table.querySelectorAll('tbody tr').forEach((tr) => {
      let col = 0;
      Array.from((tr as HTMLTableRowElement).cells).forEach((cell) => {
        const span = cell.colSpan || 1;
        const label = span === 1 ? headers[col] || '' : '';
        if (label) {
          if (cell.getAttribute('data-label') !== label) cell.setAttribute('data-label', label);
        } else if (cell.hasAttribute('data-label')) {
          cell.removeAttribute('data-label');
        }
        col += span;
      });
    });
  });
}

export const ResponsiveTables: React.FC = () => {
  useEffect(() => {
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        labelTables();
      });
    };
    labelTables();
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return null;
};
