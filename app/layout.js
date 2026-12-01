import './globals.css';
// Loaded after globals.css and only ever add to it — see the headers there.
import './poke-theme.css';
import './poke-sprites.css';
import { getSession } from '@/lib/session-server';
import Shell from './components/Shell';
import PokeWild from './components/PokeWild';

export const metadata = {
  title: 'UBI Ops',
  description: 'Internal ops console — UAT',
};

// The environment banner must never be a stale cached render.
export const dynamic = 'force-dynamic';

/**
 * Applies the saved Poké mode choice before the first paint.
 *
 * The server cannot know the choice — it lives in localStorage — so the
 * attribute is written here instead of rendered into the markup. It runs as a
 * blocking inline script at the top of <body>, which is after <head> and before
 * any content exists to paint: the difference between "the console is plain"
 * and "the console flashes blue and then goes plain" on every navigation.
 *
 * React must not own this attribute, or hydration would put the default back
 * for anyone who turned the theme off — hence suppressHydrationWarning on
 * <html> and the default ("on") living in the script rather than in the JSX.
 */
const THEME_SCRIPT =
  "try{var v=localStorage.getItem('ubi-ops-poke');" +
  "document.documentElement.setAttribute('data-poke',v==='off'?'off':'on')}" +
  "catch(e){document.documentElement.setAttribute('data-poke','on')}";

export default async function RootLayout({ children }) {
  const session = await getSession();

  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />

        {/* The map behind everything. Fixed, inert, and purely decorative: the
            panels above it are what carry any meaning. */}
        <div id="poke-bg" aria-hidden="true">
          <span className="poke-bg-ball poke-bg-ball-a" />
          <span className="poke-bg-ball poke-bg-ball-b" />
        </div>

        <div id="app-root">
          {session ? <Shell username={session.username}>{children}</Shell> : children}
        </div>

        {/* The creatures crossing the window. Fixed, inert and above the
            panels, so it is the one layer that must never take a click — see
            the header in PokeWild.js. */}
        <PokeWild />
      </body>
    </html>
  );
}
