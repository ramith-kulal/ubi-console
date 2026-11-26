'use client';

/**
 * Shell — topbar + sidebar wrapper present on every authenticated screen.
 *
 * The environment badge is deliberately not conditional and not collapsible.
 * "Which box am I on" is the question that precedes the worst mistakes, and a
 * permanently visible answer is the cheapest possible defence.
 */

import Link from 'next/link';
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
  { href: '/uat-operations', label: 'UAT Operations', icon: '◆', section: 'UAT' },
];

export default function Shell({ username, children }) {
  const pathname = usePathname();
  const router = useRouter();

  // Trades the refresh token for a new pair on a timer, so a long sitting never
  // lands on the login page mid-task.
  useSessionRefresh();

  async function logout() {
    await fetch('/api/logout', { method: 'POST' });
    // The server has already dropped the AES key for this login; throwing away
    // the browser's copy too means the next login negotiates a fresh one rather
    // than quoting a session id the server has forgotten.
    resetSecureSession();
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="shell">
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

        <main className="main">{children}</main>
      </div>
    </div>
  );
}
