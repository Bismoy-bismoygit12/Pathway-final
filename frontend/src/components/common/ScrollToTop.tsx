'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation } from '@/lib/router';

/**
 * Every navigation opens the new page from the top. If the link has a #hash,
 * scroll to that section instead. Back/Forward keeps the browser's own scroll
 * position.
 */
export const ScrollToTop: React.FC = () => {
  const { pathname, search } = useLocation();
  const wasPop = useRef(false);

  useEffect(() => {
    const onPop = () => {
      wasPop.current = true;
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useLayoutEffect(() => {
    if (wasPop.current) {
      wasPop.current = false;
      return;
    }
    const hash = window.location.hash;
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      let tries = 0;
      const tryScroll = () => {
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ block: 'start' });
        else if (tries++ < 20) window.setTimeout(tryScroll, 50);
        else window.scrollTo(0, 0);
      };
      tryScroll();
      return;
    }
    window.scrollTo(0, 0);
  }, [pathname, search]);

  return null;
};
