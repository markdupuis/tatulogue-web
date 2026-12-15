// Loaded before every test file (npm test runs node with --import this file).
//
// Tests must never reach the live site's database. src/worker.js writes a row
// to app_link_visits on Supabase for every /app, shared-link and /get visit,
// and a test that calls worker.fetch without replacing globalThis.fetch first
// used to send that row for real: from 15 December 2026, each `npm test` run
// added 20 Android visits (one per artist page link checked in
// tests/artistDirectory.test.mjs) to the live counts, with no country, since
// only Cloudflare sets request.cf.country.
//
// So the real fetch is swapped out here, before any test file loads. A test
// that wants a network answer replaces globalThis.fetch itself, as most do.
// Any call that still reaches this stand-in is not sent anywhere: it gets a
// 503 answer, is listed on stderr, and fails the test file when it exits
// (the worker swallows a failed write, so the test itself would not notice).

const blocked = [];

globalThis.fetch = async function fetchBlockedInTests(input) {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input?.url;
  blocked.push(String(url));
  return new Response('network calls are blocked in tests', { status: 503 });
};

export function blockedCalls() {
  return [...blocked];
}

process.on('exit', () => {
  if (blocked.length === 0) return;
  process.stderr.write(
    `\n${blocked.length} network call(s) reached the real fetch during this test file and were blocked:\n` +
      [...new Set(blocked)].map((u) => `  ${u}`).join('\n') +
      '\nReplace globalThis.fetch in the test that makes them (see tests/support/noLiveNetwork.mjs).\n',
  );
  process.exitCode = 1;
});
