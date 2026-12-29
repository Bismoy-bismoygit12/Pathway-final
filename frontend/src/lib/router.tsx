'use client';

/**
 * Small navigation layer on top of the Next.js App Router.
 * Screens import Link, NavLink, useNavigate and friends from here, so every
 * screen navigates the same way and Next.js handles prefetching and history.
 */
import React, { useCallback, useEffect, useMemo } from 'react';
import NextLink from 'next/link';
import {
  useParams as useNextParams,
  usePathname,
  useRouter,
  useSearchParams as useNextSearchParams,
} from 'next/navigation';

export interface AppLocation {
  pathname: string;
  search: string;
  hash: string;
  state: unknown;
}

interface NavigateOptions {
  replace?: boolean;
  state?: unknown;
}

// One-shot state handed to the next screen (e.g. "where to return after login").
let pendingState: { path: string; state: unknown } | null = null;

function pathOf(to: string): string {
  return to.split(/[?#]/)[0] || '/';
}

export function useNavigate() {
  const router = useRouter();
  return useCallback(
    (to: string | number, options: NavigateOptions = {}) => {
      if (typeof to === 'number') {
        if (to < 0) router.back();
        else router.forward();
        return;
      }
      pendingState = options.state !== undefined ? { path: pathOf(to), state: options.state } : null;
      if (options.replace) router.replace(to);
      else router.push(to);
    },
    [router]
  );
}

export function useLocation(): AppLocation {
  const pathname = usePathname() || '/';
  const params = useNextSearchParams();
  const query = params?.toString() || '';
  return useMemo(
    () => ({
      pathname,
      search: query ? `?${query}` : '',
      hash: typeof window !== 'undefined' ? window.location.hash : '',
      state: pendingState && pendingState.path === pathname ? pendingState.state : null,
    }),
    [pathname, query]
  );
}

export function useParams<T extends Record<string, string | undefined> = Record<string, string | undefined>>(): T {
  const params = useNextParams() as Record<string, string | string[]> | null;
  const pathname = usePathname() || '';
  return useMemo(() => {
    const out: Record<string, string | undefined> = {};
    // Static (cPanel) build: every id is served by one placeholder page, so the
    // route says "_" and the real value is the last part of the address.
    if (process.env.NEXT_PUBLIC_STATIC_EXPORT === '1') {
      // The router's own path is right during in-app navigation (the address bar
      // updates a moment later); on a fresh load it can still say "_".
      let last = pathname.split('/').filter(Boolean).pop() || '';
      if ((!last || last === '_') && typeof window !== 'undefined') {
        last = window.location.pathname.split('/').filter(Boolean).pop() || '';
      }
      Object.keys(params || {}).forEach((key) => {
        try {
          out[key] = decodeURIComponent(last);
        } catch {
          out[key] = last;
        }
      });
      return out as T;
    }
    Object.entries(params || {}).forEach(([key, value]) => {
      const raw = Array.isArray(value) ? value.join('/') : value;
      try {
        out[key] = decodeURIComponent(raw);
      } catch {
        out[key] = raw;
      }
    });
    return out as T;
  }, [params, pathname]);
}

type SearchParamsInit = URLSearchParams | Record<string, string> | string;

export function useSearchParams(): [
  URLSearchParams,
  (next: SearchParamsInit | ((prev: URLSearchParams) => SearchParamsInit), options?: { replace?: boolean }) => void
] {
  const router = useRouter();
  const pathname = usePathname() || '/';
  const params = useNextSearchParams();
  const query = params?.toString() || '';
  const current = useMemo(() => new URLSearchParams(query), [query]);

  const setSearchParams = useCallback(
    (next: SearchParamsInit | ((prev: URLSearchParams) => SearchParamsInit), options: { replace?: boolean } = {}) => {
      const resolved = typeof next === 'function' ? next(new URLSearchParams(window.location.search)) : next;
      const qs = new URLSearchParams(resolved as any).toString();
      const url = qs ? `${pathname}?${qs}` : pathname;
      if (options.replace) router.replace(url, { scroll: false });
      else router.push(url, { scroll: false });
    },
    [pathname, router]
  );

  return [current, setSearchParams];
}

type AnchorProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'>;

export interface LinkProps extends AnchorProps {
  to: string;
  replace?: boolean;
  state?: unknown;
}

export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { to, replace, state, onClick, ...rest },
  ref
) {
  return (
    <NextLink
      ref={ref}
      href={to}
      replace={replace}
      onClick={(event) => {
        pendingState = state !== undefined ? { path: pathOf(to), state } : null;
        onClick?.(event);
      }}
      {...rest}
    />
  );
});

export interface NavLinkProps extends Omit<LinkProps, 'className' | 'children'> {
  end?: boolean;
  className?: string | ((args: { isActive: boolean }) => string);
  children?: React.ReactNode | ((args: { isActive: boolean }) => React.ReactNode);
}

export function NavLink({ to, end, className, children, ...rest }: NavLinkProps) {
  const pathname = usePathname() || '/';
  const target = pathOf(to);
  const isActive = end || target === '/' ? pathname === target : pathname === target || pathname.startsWith(`${target}/`);
  return (
    <Link
      to={to}
      aria-current={isActive ? 'page' : undefined}
      className={typeof className === 'function' ? className({ isActive }) : className}
      {...rest}
    >
      {typeof children === 'function' ? children({ isActive }) : children}
    </Link>
  );
}

export function Navigate({ to, replace, state }: { to: string; replace?: boolean; state?: unknown }) {
  const navigate = useNavigate();
  useEffect(() => {
    navigate(to, { replace, state });
  }, [navigate, to, replace, state]);
  return null;
}
