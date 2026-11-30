"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useTransition,
  type ComponentProps,
  type ReactNode,
  type TransitionStartFunction,
} from "react";

type Shared = { isPending: boolean; startTransition: TransitionStartFunction };

const QueryNavigationContext = createContext<Shared | null>(null);

// Search, filter and page changes share one transition: the page stays on
// screen while the new data loads, and tables dim their rows meanwhile. Pages
// must not key their Suspense on those params, or it remounts and the search
// box goes with it.
export function QueryNavigationProvider({ children }: { children: ReactNode }) {
  const [isPending, startTransition] = useTransition();
  const value = useMemo(() => ({ isPending, startTransition }), [isPending]);
  return <QueryNavigationContext.Provider value={value}>{children}</QueryNavigationContext.Provider>;
}

export function useQueryNavigation() {
  const router = useRouter();
  const shared = useContext(QueryNavigationContext);
  const [localPending, localStart] = useTransition();
  const start = shared?.startTransition ?? localStart;

  const replaceQuery = useCallback(
    (params: URLSearchParams | string, pathname = "") =>
      start(() => router.replace(`${pathname}?${params.toString()}`, { scroll: false })),
    [router, start],
  );

  return { isPending: shared ? shared.isPending : localPending, replaceQuery };
}

// A link that only changes the query string ("?status=open"), loading the way
// the table's own controls do. Modified clicks still open a new tab.
export function QueryLink({
  href,
  onClick,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> & { href: `?${string}` }) {
  const { replaceQuery } = useQueryNavigation();
  return (
    <Link
      href={href}
      {...props}
      onClick={(e) => {
        onClick?.(e);
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        replaceQuery(href.slice(1));
      }}
    />
  );
}
