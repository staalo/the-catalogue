import { useEffect, useRef } from 'react';

const VIEWS_KEY = 'catalogueViews';

function viewsOf<View>(state: unknown): View[] {
  if (state && typeof state === 'object' && VIEWS_KEY in state) {
    const views = (state as Record<string, unknown>)[VIEWS_KEY];
    if (Array.isArray(views)) {
      return views as View[];
    }
  }

  return [];
}

function stateWithViews<View>(views: View[]): Record<string, unknown> {
  const current: unknown = window.history.state;
  const base = current && typeof current === 'object' ? current : {};
  return { ...base, [VIEWS_KEY]: views };
}

/**
 * Keeps one browser history entry for each open full-screen view, so the browser's
 * or the remote's Back button closes the top view instead of leaving the app, and
 * Forward opens it again.
 *
 * `views` is the stack of open views, bottom first; each must be plain data that the
 * history can store. Each entry stores the views open at that point. When the user
 * moves through the history, `onRestore` gets that entry's views: show exactly those.
 * Opening a view in the app adds an entry; closing one moves the history back to match.
 *
 * The entries hold the views as they were when stored, so a restored view shows that
 * data rather than the latest from the catalogue.
 */
export function useViewHistory<View>(views: View[], onRestore: (views: View[]) => void) {
  // The depth of the current history entry: how many views it stores. After a reload
  // the page starts on an entry that may store views, with the entries below it in place.
  const historyDepth = useRef<number | null>(null);
  historyDepth.current ??= viewsOf(window.history.state).length;
  // A history.go() call of ours has not reached its entry yet. Only one is in flight at a
  // time: browsers may queue or merge several, so their entries are not predictable.
  const navigating = useRef(false);
  const onRestoreRef = useRef(onRestore);
  onRestoreRef.current = onRestore;
  const viewsRef = useRef(views);
  viewsRef.current = views;

  // Moves the history to match the open views.
  const syncRef = useRef(() => {
    if (navigating.current) {
      // Synced again when the history.go() lands.
      return;
    }

    const open = viewsRef.current;
    const current = historyDepth.current ?? 0;
    const depth = open.length;
    if (depth > current) {
      for (let next = current + 1; next <= depth; next += 1) {
        window.history.pushState(stateWithViews(open.slice(0, next)), '');
      }
      historyDepth.current = depth;
    } else if (depth < current) {
      // Also how a reload with views open returns to the library entry, so Back from
      // there leaves the app instead of reopening the views the reload dropped.
      navigating.current = true;
      window.history.go(depth - current);
    } else if (depth > 0) {
      // Same views, new contents, such as the next episode: keep the entry current.
      window.history.replaceState(stateWithViews(open), '');
    }
  });

  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      const restored = viewsOf<View>(event.state);
      historyDepth.current = restored.length;
      if (navigating.current) {
        // Our own history.go() landed: the app already shows the views it wants.
        navigating.current = false;
        syncRef.current();
        return;
      }

      onRestoreRef.current(restored);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    syncRef.current();
  }, [views]);
}
