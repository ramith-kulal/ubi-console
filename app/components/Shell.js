'use client';

/**
 * Shell — topbar + sidebar wrapper present on every authenticated screen.
 *
 * The environment badge is deliberately not conditional and not collapsible.
 * "Which box am I on" is the question that precedes the worst mistakes, and a
 * permanently visible answer is the cheapest possible defence.
 */

import Link from 'next/link';
import { useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import PokeBall from './PokeBall';
import PokeToggle from './PokeToggle';
import PokeStrip from './PokeStrip';
import useSessionRefresh from './useSessionRefresh';
import { resetSecureSession } from './secureFetch';
import Pokemon from './Pokemon';

const NAV = [
  { href: '/', label: 'Operations', icon: '▸' },
  { href: '/terminal', label: 'Terminal', icon: '▸' },
  { href: '/bypass', label: 'Bypass flags', icon: '▸' },
  { href: '/deploy', label: 'Deploy', icon: '▸' },
  { href: '/releases', label: 'Releases', icon: '▸' },
  { href: '/saved', label: 'Saved', icon: '▸' },
];

export default function Shell({ username, children }) {
  const pathname = usePathname();
  const router = useRouter();

  // Trades the refresh token for a new pair on a timer, so a long sitting never
  // lands on the login page mid-task.
  useSessionRefresh();

  const [logoutError, setLogoutError] = useState(null);

  /**
   * Log out, and only claim to have done so if the server agreed.
   *
   * Navigating to /login regardless was a real bug: a refused logout left the
   * session fully alive on the server while the operator saw a login page and
   * reasonably concluded they were out. On a shared machine that is the whole
   * failure.
   */
  async function logout() {
    setLogoutError(null);
    try {
      const res = await fetch('/api/logout', { method: 'POST' });
      if (!res.ok) {
        setLogoutError('Logout failed — your session is still active. Try again.');
        return;
      }
    } catch {
      setLogoutError('Logout could not reach the server — your session is still active.');
      return;
    }

    // The server has already dropped the AES key for this login; throwing away
    // the browser's copy too means the next login negotiates a fresh one rather
    // than quoting a session id the server has forgotten.
    resetSecureSession();
    // `signedout` tells the login page not to silently trade the refresh token
    // for a new session and send us straight back in.
    router.push('/login?signedout=1');
    router.refresh();
  }

  return (
    <div className="shell">
      {/*
        First focusable thing on the page, and invisible until it is focused.
        Without it a keyboard user tabs through the whole sidebar before
        reaching the content, on every single navigation (WCAG 2.4.1).
      */}
      <a className="skip-link" href="#main">
        Skip to content
      </a>

      <header className="topbar">
        <span className="brand">
          <PokeBall size={15} className="brand-ball" />
          UBI Ops
        </span>

        <span className="pk-mascot pk-zap" title="Hello">
          <Pokemon name="pikachu" size={23} idle />
          <span className="pk-sparks" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
        </span>

        <span className="env-badge" title="Non-production environment.">
          <span className="env-dot" />
          UAT
        </span>

        <span className="topbar-spacer" />

        <span className="topbar-user">{username}</span>
        <PokeToggle />
        {logoutError ? (
          <span className="tag tag-danger" title={logoutError}>
            still signed in
          </span>
        ) : null}
        <button type="button" className="btn btn-ghost btn-sm" onClick={logout}>
          Logout
        </button>
      </header>

      <div className="shell-body">
        <nav className="sidebar">
          {NAV.map((item, idx) => {
            const active =
              item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);

            // Render a section divider if this item starts a new section
            const sectionLabel =
              item.section && (idx === 0 || NAV[idx - 1].section !== item.section)
                ? item.section
                : null;

            if (item.soon) {
              return (
                <span
                  key={item.href}
                  className="nav-item disabled"
                  title="Query Console — not built yet"
                >
                  <span>{item.icon}</span>
                  {item.label}
                  <span className="nav-label-soon">SOON</span>
                </span>
              );
            }

            return (
              <span key={item.href}>
                {sectionLabel ? (
                  <div className="nav-section">{sectionLabel}</div>
                ) : null}
                <Link
                  href={item.href}
                  className={`nav-item${active ? ' active' : ''}`}
                  /* The third cue for "you are here", after the tint and the
                     bar: this one is the only one a screen reader gets. */
                  aria-current={active ? 'page' : undefined}
                >
                  {/* The ball marks where you are. With Poke mode off it is a
                      plain dot, so the marker never disappears with the skin. */}
                  {active ? <PokeBall size={11} /> : <span>{item.icon}</span>}
                  {item.label}
                </Link>
              </span>
            );
          })}

          {/* Pinned to the bottom of the column by its own auto top margin. */}
          <PokeStrip />
        </nav>

        {/*
          tabIndex -1 so the skip link can actually move focus here. Without
          it the browser scrolls to the anchor but leaves focus in the link,
          and the next Tab goes back into the sidebar -- the exact thing the
          skip link exists to avoid.
        */}
        <main className="main" id="main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
