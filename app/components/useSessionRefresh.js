'use client';

/**
 * useSessionRefresh — keep the access token alive while someone is working.
 *
 * The access token lives two hours; the refresh token twelve. This trades one
 * for a new pair on a timer so an operator mid-task never meets the login page.
 *
 * Three triggers, and each is there for a different failure:
 *
 *   on mount          — a tab opened from a bookmark may be carrying an access
 *                       token with minutes left on it.
 *   every 30 minutes  — the ordinary case, well inside the two-hour life.
 *   on becoming visible — the one that matters. A laptop asleep through lunch
 *                       wakes with a dead access token and a perfectly good
 *                       refresh token, and the Edge middleware would redirect
 *                       to /login on the next navigation before any timer
 *                       fired. Refreshing the moment the tab is looked at again
 *                       closes that window.
 *
 * Failures are deliberately silent. If the refresh is refused — logged out
 * elsewhere, session revoked, token reused — the next real request gets a 401
 * and the console surfaces it there, where the operator is actually looking. A
 * toast fired by a background timer would be noise in the common case (brief
 * network blip) and duplicated in the real one.
 */

import { useEffect } from 'react';

const REFRESH_EVERY_MS = 30 * 60 * 1000;

export default function useSessionRefresh() {
  useEffect(() => {
    let stopped = false;

    async function refresh() {
      if (stopped) return;
      try {
        await fetch('/api/auth/refresh', { method: 'POST' });
      } catch {
        /* offline or mid-restart; the next trigger will try again */
      }
    }

    refresh();
    const timer = setInterval(refresh, REFRESH_EVERY_MS);

    function onVisibility() {
      if (document.visibilityState === 'visible') refresh();
    }
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);
}
