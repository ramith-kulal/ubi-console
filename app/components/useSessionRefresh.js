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
 * A NETWORK failure is silent — offline, or the server mid-restart — because
 * the next trigger will simply try again. A REFUSAL is not: SESSION_REVOKED,
 * REFRESH_REUSED, SESSION_AGED_OUT and ACCOUNT_GONE all mean the session is
 * deliberately over, and swallowing those left the operator clicking into
 * repeated 401s with nothing explaining why. Those send them to the login page.
 */

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const REFRESH_EVERY_MS = 30 * 60 * 1000;

/** Don't stack refreshes when the timer and the visibility handler coincide. */
const MIN_GAP_MS = 5 * 60 * 1000;

export default function useSessionRefresh() {
  const router = useRouter();

  useEffect(() => {
    let stopped = false;
    let inFlight = null;
    let lastOk = 0;

    async function refresh(force = false) {
      if (stopped || inFlight) return;
      if (!force && Date.now() - lastOk < MIN_GAP_MS) return;

      inFlight = (async () => {
        try {
          const res = await fetch('/api/auth/refresh', { method: 'POST' });

          if (res.ok) {
            lastOk = Date.now();
            return;
          }

          /*
           * A refused refresh is not the same as a flaky one. These three mean
           * the session is deliberately over — logged out elsewhere, replayed,
           * or past its maximum age — and leaving the operator clicking into
           * repeated 401s with no explanation is the failure worth avoiding.
           */
          const { code } = await res.json().catch(() => ({}));
          if (['SESSION_REVOKED', 'REFRESH_REUSED', 'SESSION_AGED_OUT', 'ACCOUNT_GONE'].includes(code)) {
            router.replace('/login?signedout=1');
          }
        } catch {
          /* offline or mid-restart; the next trigger will try again */
        } finally {
          inFlight = null;
        }
      })();

      await inFlight;
    }

    refresh(true);
    const timer = setInterval(() => refresh(true), REFRESH_EVERY_MS);

    function onVisibility() {
      if (document.visibilityState === 'visible') refresh();
    }
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [router]);
}
