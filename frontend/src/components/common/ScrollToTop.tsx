import { useLayoutEffect } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

/**
 * Every navigation (footer links, header links, buttons) opens the new page
 * from the top. If the link has a #hash, scroll to that section instead.
 * Back/Forward keeps the browser's own scroll position.
 * `key` changes on every navigation, so clicking a link to the page you are
 * already on also brings you back to the top.
 */
export const ScrollToTop: React.FC = () => {
  const { pathname, search, hash, key } = useLocation();
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    // Browser Back/Forward: leave the browser's own scroll restore alone.
    if (navigationType === 'POP') return;
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      // Lazy pages may render a moment later, so retry briefly.
      let tries = 0;
      const tryScroll = () => {
        const el = document.getElementById(id);
        if (el) {
          el.scrollIntoView({ block: 'start' });
        } else if (tries++ < 20) {
          window.setTimeout(tryScroll, 50);
        } else {
          window.scrollTo(0, 0);
        }
      };
      tryScroll();
      return;
    }
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname, search, hash, key, navigationType]);

  return null;
};
