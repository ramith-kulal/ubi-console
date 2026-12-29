/**
 * run.js — entry point: `npm test`.
 *
 * Test files are imported for their side effects (describe/it registration),
 * then the harness runs everything it collected.
 */

import { run } from './harness.js';

await import('./confirm-token.test.js');
await import('./zip-inspect.test.js');
await import('./auth.test.js');
await import('./ecdh.test.js');
await import('./query-guard.test.js');
await import('./ops-actions.test.js');
await import('./bypass.test.js');
await import('./deploy.integration.test.js');
await import('./contrast.test.js');
await import('./result-export.test.js');
await import('./query-history.test.js');
await import('./login-throttle.test.js');

const ok = await run();
if (!ok) process.exitCode = 1;
