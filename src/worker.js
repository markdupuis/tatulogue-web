// Affiliate attribution landing route: /get/:code
//
// Android: log a click, then a real 302 redirect to Play Store with the
// referrer param embedded -- Google's Install Referrer API guarantees that
// string survives through install, so the app can read it back on first
// launch with no further work here.
//
// iOS: there is no install-referrer equivalent, so the fallback is a
// clipboard token the app reads on first launch. Clipboard writes require
// a user gesture in Safari, so this can't be a silent redirect -- it must
// render an interstitial with a real button tap.
//
// Everything else (desktop, unknown UA): a page with a QR code to scan with
// a phone, both store links and the web app. The QR code opens this same
// /get/:code link with ?via=qr, so the scan runs the phone flow above and the
// referral survives; the click it logs carries via: "qr" in raw_payload.
//
// /app is the site's own smart link (header buttons on phones, QR codes on the
// site, merch, stickers): iPhone -> App Store, Android -> Google Play with a
// utm-only referrer (no affiliate_code, so the app never treats it as a
// referral), anything else -> a QR page. /app?src=<page>&store=ios is the
// site's App Store badge: the App Store on every device. It writes nothing to
// attribution_events, which only holds affiliate codes.
//
// Shared links from the app: tatulogue.com/post/<id> (the share sheet's "Copy
// link" and "More apps") and tatulogue.com/@<username> (the caption of an
// Instagram share). The site has no public post or profile pages (posts can
// only be read when signed in), so these work exactly like the /app smart link
// with a source of their own: src=share_post or src=share_profile. Phones go to
// their store, desktops get the QR page with its own wording. The post id and
// username are not stored (app_link_visits keeps a code only for /get links).
//
// Link previews: when a shared link is pasted into iMessage, WhatsApp,
// Instagram or Facebook messages, X, Slack or Telegram, their crawler reads
// Open Graph and Twitter card tags from this first HTML response (no script
// runs), so the share page carries them. Crawlers always get that page, even
// with a phone in their user agent, never a store redirect. A profile link
// shows the person's avatar, name and bio, read with the public key from the
// users_public view, which anyone may read. A post link makes no lookup: posts
// can only be read when signed in, so it always shows the branded card
// /images/share/share-card.jpg with general wording. So does a profile link
// whose lookup fails, is slow or finds nothing. Only image addresses on
// media.tatulogue.com (public, unsigned) are ever used.
//
// Visit counts: every visit to /app, a shared link and /get/:code also writes one row to
// app_link_visits (which link, its src or code, iPhone/Android/desktop, whether
// it came from one of our QR pages, country, a bot flag, and the store the
// response sends the visitor to: 'ios' for the App Store, 'android' for Google
// Play, null for a page such as the QR page or the iPhone invite page). No user agent,
// IP address or anything else about the person is stored. The write runs in
// ctx.waitUntil after the response has gone, so the redirect never waits on
// it, and a failed write (table missing, Supabase down) changes nothing for
// the visitor. Read the counts on /admin/analytics or from the
// app_link_visit_people_counts view, which also leaves out crawler sweeps that
// pass the user-agent check (supabase/migrations/20261214000001_app_link_visit_sweeps.sql;
// app_link_visit_counts from 20261213000001_app_link_visits.sql still counts them).
// The store column comes from 20261214210000_app_link_visit_store.sql; until it
// is applied, a write that names it is refused and logVisit writes the row
// again without it, so the Worker may ship before or after that migration.
//
// Falls through to static asset serving (env.ASSETS) for every other path.

import { qrSvg } from './qr-svg.js';
import { srcTag } from '../lib/appStoreLink.js';

const SUPABASE_URL = 'https://wvndcypeecniuzrnwnmx.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind2bmRjeXBlZWNuaXV6cm53bm14Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM2MDQ5NjcsImV4cCI6MjA3OTE4MDk2N30.ssbErAc6AMBL5UcZtd3q8YKRkFdS0qdfNmm7bcoHrUo';

const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.tatulogue.app';
const APP_STORE_URL = 'https://apps.apple.com/us/app/tatulogue/id6794140876';
const WEB_APP_URL = 'https://app.tatulogue.com';

function detectPlatform(userAgent) {
  const ua = (userAgent || '').toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  return 'web';
}

// Crawlers and link-preview fetchers (iMessage, WhatsApp, Slack, ...) open
// links too. Their visits are stored with is_bot = true and left out of the
// counts view, so a shared link doesn't look like a scan.
//
// AI assistants fetch a page when someone pastes a link into a chat. Their
// crawlers mostly end in "bot" (ClaudeBot, Claude-SearchBot, GPTBot,
// OAI-SearchBot, PerplexityBot, Applebot, Amazonbot, DuckAssistBot, CCBot) or
// "spider" (Bytespider); the user-triggered fetchers don't, so they are named
// here, from each vendor's published list: Claude-User and Claude-Agent
// (Anthropic), ChatGPT-User (OpenAI), Perplexity-User, meta-externalagent and
// meta-externalfetcher (Meta), MistralAI-User, cohere-ai.
const BOT_UA =
  /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|slack|embedly|skype|bitly|curl|wget|python|go-http|okhttp|java\/|axios|node-fetch|headless|lighthouse|pingdom|uptime|monitor|claude-|anthropic|chatgpt|openai|perplexity|meta-external|mistralai|cohere-ai/i;

export function isBot(userAgent) {
  return !userAgent || BOT_UA.test(userAgent);
}

const SAFE_TOKEN = /^[A-Za-z0-9_-]{1,48}$/;

function srcParam(url) {
  const raw = url.searchParams.get('src') || '';
  return SAFE_TOKEN.test(raw) ? raw : 'direct';
}

// One row per visit to /app or /get/:code. Called through ctx.waitUntil, so it
// must never throw.
//
// store ('ios', 'android' or null) is the newest column. If the database
// doesn't have it yet (PostgREST answers PGRST204, "column not found") or the
// public key may not insert it yet (42501, "permission denied"), the row is
// written once more without it, so a visit is never lost to the ship order.
const MISSING_COLUMN_CODES = new Set(['PGRST204', '42501']);

async function insertVisit(row) {
  return fetch(`${SUPABASE_URL}/rest/v1/app_link_visits`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    },
    body: JSON.stringify(row),
  });
}

async function refusedForMissingColumn(res) {
  if (res.status < 400 || res.status >= 500) return false;
  try {
    const body = await res.json();
    return MISSING_COLUMN_CODES.has(body?.code);
  } catch {
    return false;
  }
}

async function logVisit({ link, code, src, platform, via, country, bot, store }) {
  try {
    const row = {
      link,
      code: code ?? null,
      src,
      platform: platform === 'web' ? 'desktop' : platform,
      via: via ?? null,
      country: typeof country === 'string' && /^[A-Z0-9]{2}$/.test(country) ? country : null,
      is_bot: bot,
      store: store === 'ios' || store === 'android' ? store : null,
    };
    let res = await insertVisit(row);
    if (!res.ok && (await refusedForMissingColumn(res))) {
      const { store: _store, ...withoutStore } = row;
      res = await insertVisit(withoutStore);
    }
    if (!res.ok) console.error('app link visit log failed', res.status);
  } catch (e) {
    console.error('app link visit log failed', e);
  }
}

// Run background work after the response when the runtime allows it
// (Cloudflare passes ctx); otherwise (tests, other runtimes) just wait for it.
async function inBackground(ctx, promise) {
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(promise);
  else await promise;
}

async function logClick(code, platform, userAgent, via) {
  try {
    await fetch(`${SUPABASE_URL}/rest/v1/attribution_events`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        affiliate_code: code,
        event_type: 'click',
        platform,
        raw_payload: via ? { user_agent: userAgent, via } : { user_agent: userAgent },
      }),
    });
  } catch (e) {
    // Never let a logging failure break the redirect -- the user still
    // needs to land on the store. An unknown/invalid code also lands here
    // (the DB has a foreign key from affiliate_code to affiliates.code),
    // which is fine: we just won't have a click row for it.
    console.error('attribution click log failed', e);
  }
}

function iosInterstitial(code) {
  const token = `TATU_REF:${code}:${Math.floor(Date.now() / 1000)}`;
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Continue to Tatulogue</title>
<style>
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
    background:#07070d; color:#fff; font-family:-apple-system,system-ui,sans-serif; }
  .card { text-align:center; padding:32px; }
  button { margin-top:20px; padding:14px 28px; font-size:17px; font-weight:600; color:#fff;
    background:linear-gradient(135deg,#F12711,#F5AF19); border:none; border-radius:999px; }
</style>
</head>
<body>
  <div class="card">
    <h1>Tatulogue</h1>
    <p>Tap below to continue to the App Store.</p>
    <button id="go">Continue to App Store</button>
  </div>
  <script>
    document.getElementById('go').addEventListener('click', async function () {
      try {
        await navigator.clipboard.writeText(${JSON.stringify(token)});
      } catch (e) {
        console.error('clipboard write failed', e);
      }
      window.location.href = ${JSON.stringify(APP_STORE_URL)};
    });
  </script>
</body>
</html>`;
}

const escapeHtml = (v) =>
  String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The page for computers' "Join free on the web" link. Its src (the campaign,
// e.g. smart_link_hoodie or referral_desktop) lets the web app credit a new
// account to it (lib/appStoreLink.js).
function webAppLink(campaign) {
  const q = new URLSearchParams({
    utm_source: 'tatulogue.com',
    utm_medium: 'qr_page',
    utm_campaign: campaign,
    src: srcTag(campaign),
  });
  return `${WEB_APP_URL}/?${q.toString()}`;
}

// Desktop page for /get/:code and /app: scan the QR code with a phone, or use
// a store link, or join on the web. Brand dark theme, no external scripts,
// no web fonts: it has to load fast for someone who just clicked a link.
function desktopPage({ title, intro, qrLink, webHref, referralCode, docTitle = title, head = '' }) {
  const referral = referralCode
    ? `<p class="ref">Signing up on the web? Enter referral code <strong>${escapeHtml(referralCode)}</strong> under &ldquo;Referred by&rdquo;.</p>`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(docTitle)}</title>${head ? `\n${head}` : ''}
<style>
  * { box-sizing: border-box; }
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
    background: radial-gradient(60rem 40rem at 85% -10%, rgba(241,39,17,.16), transparent 60%),
      radial-gradient(50rem 40rem at -10% 110%, rgba(43,88,118,.35), transparent 60%), #07070d;
    color:#fff; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif; }
  .card { width:min(92vw, 820px); display:grid; grid-template-columns: 1fr auto; gap:40px; align-items:center;
    padding:44px; border-radius:28px; background:rgba(255,255,255,.03); border:1px solid rgba(255,255,255,.09); }
  .brand { font-weight:900; letter-spacing:-.04em; font-size:22px; margin:0 0 28px; }
  h1 { margin:0; font-size:40px; line-height:1.05; letter-spacing:-.03em; font-weight:900; }
  p { color:rgba(255,255,255,.62); line-height:1.55; margin:14px 0 0; font-size:16px; }
  .stores { display:flex; flex-wrap:wrap; gap:12px; margin-top:26px; }
  .stores a { display:inline-block; padding:12px 18px; border-radius:12px; color:#fff; text-decoration:none; font-weight:600;
    font-size:15px; border:1px solid rgba(255,255,255,.16); background:rgba(255,255,255,.04); }
  .stores a:hover { border-color:rgba(255,255,255,.4); }
  .web { display:inline-block; margin-top:22px; padding:14px 26px; border-radius:999px; color:#fff; font-weight:700;
    text-decoration:none; background:linear-gradient(135deg,#F12711,#F5AF19); box-shadow:0 0 40px -8px rgba(241,39,17,.8); }
  .ref { font-size:14px; margin-top:16px; }
  .ref strong { color:#F5AF19; }
  .qr { text-align:center; }
  .qr .code { width:220px; height:220px; padding:6px; background:#fff; border-radius:20px; overflow:hidden;
    box-shadow:0 0 60px -14px rgba(245,175,25,.5); }
  .qr p { font-size:13px; margin-top:12px; }
  @media (max-width: 720px) {
    .card { grid-template-columns:1fr; padding:28px; gap:28px; }
    h1 { font-size:32px; }
    .qr { order:-1; }
  }
</style>
</head>
<body>
  <main class="card">
    <div>
      <p class="brand">TATULOGUE</p>
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(intro)}</p>
      <div class="stores">
        <a href="${APP_STORE_URL}">App Store</a>
        <a href="${PLAY_STORE_URL}">Google Play</a>
      </div>
      <a class="web" href="${escapeHtml(webHref)}">Join free on the web &rarr;</a>
      ${referral}
    </div>
    <div class="qr">
      <div class="code">${qrSvg(qrLink, 'QR code: scan with your phone to get the Tatulogue app')}</div>
      <p>Point your phone&rsquo;s camera here</p>
    </div>
  </main>
</body>
</html>`;
}

function htmlResponse(html) {
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      // The answer depends on the device, so no shared caching.
      'cache-control': 'private, no-store',
      vary: 'User-Agent',
    },
  });
}

function redirect(location) {
  return new Response(null, {
    status: 302,
    headers: { location, 'cache-control': 'private, no-store', vary: 'User-Agent' },
  });
}

// The App Store page, in the country a link asks for with ?cc=mx (two
// letters), else the US page. Posts that link a country's store keep it (the
// Spanish aftercare post links the Mexican one).
function appStoreUrlFor(url) {
  const cc = (url.searchParams.get('cc') || '').toLowerCase();
  return /^[a-z]{2}$/.test(cc) ? APP_STORE_URL.replace('/us/', `/${cc}/`) : APP_STORE_URL;
}

// /app?src=<where the link was shown>, e.g. home_header, blog, app_bar, hoodie.
// With &store=ios (the site's App Store badges, lib/appStoreLink.js) it goes
// to the App Store on every device, the way the badge says, after the visit
// has been counted under its src. &store=android does the same for Google
// Play, with the smart link's utm-only referrer.
const APP_PAGE = {
  title: 'Get Tatulogue on your phone',
  intro: 'Scan the code with your phone to get the free app, made for tattooers and tattoo culture. Or join right here on the web.',
};

// --- Link previews for shared links ------------------------------------------

// The only images a preview may show: files on the app's public media host,
// with no query string (so never a signed or expiring link).
const MEDIA_ORIGIN = 'https://media.tatulogue.com';
const IMAGE_FILE = /\.(?:jpe?g|png|webp|gif)$/i;

export function publicImage(value) {
  if (typeof value !== 'string' || value.length > 500) return null;
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return null;
  }
  if (parsed.origin !== MEDIA_ORIGIN || parsed.search || parsed.hash || parsed.username || parsed.password) return null;
  if (!parsed.pathname.startsWith('/uploads/') || !IMAGE_FILE.test(parsed.pathname)) return null;
  return parsed.href;
}

// The branded card used when there is no photo to show (1200 x 630, in public/).
const SHARE_CARD = {
  path: '/images/share/share-card.jpg',
  width: 1200,
  height: 630,
  alt: 'Tatulogue, the free app made for tattooers and tattoo culture',
};

const APP_LINE = 'the free app made for tattooers and tattoo culture';

// One line of plain text, cut at a word near max characters.
function oneLine(value, max) {
  const text = typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:!?-]+$/, '')}\u2026`;
}

// A lookup must never hold up the page for long: crawlers give up after a few
// seconds, and a slow answer just means the branded card.
const LOOKUP_TIMEOUT_MS = 1500;

async function supabaseRead(path, init = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LOOKUP_TIMEOUT_MS);
  try {
    const res = await fetch(`${SUPABASE_URL}${path}`, {
      ...init,
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const USERNAME = /^[a-z0-9._]{1,30}$/;
const handleOf = (username) => (typeof username === 'string' && USERNAME.test(username) ? `@${username}` : null);

// /@<username>: the public profile fields anyone may read (users_public).
async function profilePreview(username) {
  const query = new URLSearchParams({
    select: 'username,display_name,bio,avatar,user_type',
    username: `eq.${username.toLowerCase()}`,
    limit: '1',
  });
  const rows = await supabaseRead(`/rest/v1/users_public?${query}`);
  const user = Array.isArray(rows) ? rows[0] : null;
  const handle = handleOf(user?.username);
  if (!handle) return null;
  const name = oneLine(user.display_name, 60);
  const fallbackDescription =
    user.user_type === 'artist'
      ? `Tattoo artist on Tatulogue. See their work in ${APP_LINE}.`
      : `On Tatulogue, ${APP_LINE}.`;
  return {
    title: name && name !== handle ? `${name} (${handle}) on Tatulogue` : `${handle} on Tatulogue`,
    description: oneLine(user.bio, 160) || fallbackDescription,
    image: publicImage(user.avatar),
    imageAlt: `${name || handle} on Tatulogue`,
    // An avatar is a small square: a thumbnail card suits it better.
    card: 'summary',
  };
}

// The tags crawlers read. Every value is escaped; the image is either a
// checked media.tatulogue.com file or the site's own card. There is no og:url:
// crawlers use the address they fetched, and the page never repeats it.
export function previewTags(preview, url) {
  const image = preview.image
    ? { url: preview.image, alt: preview.imageAlt || preview.title }
    : { url: `${url.origin}${SHARE_CARD.path}`, alt: SHARE_CARD.alt, width: SHARE_CARD.width, height: SHARE_CARD.height };
  const card = preview.image ? preview.card || 'summary_large_image' : 'summary_large_image';
  const tags = [
    ['name', 'description', preview.description],
    ['property', 'og:type', 'website'],
    ['property', 'og:site_name', 'Tatulogue'],
    ['property', 'og:title', preview.title],
    ['property', 'og:description', preview.description],
    ['property', 'og:image', image.url],
    ['property', 'og:image:alt', image.alt],
    ...(image.width ? [['property', 'og:image:width', String(image.width)], ['property', 'og:image:height', String(image.height)]] : []),
    ['name', 'twitter:card', card],
    ['name', 'twitter:title', preview.title],
    ['name', 'twitter:description', preview.description],
    ['name', 'twitter:image', image.url],
    ['name', 'twitter:image:alt', image.alt],
  ];
  return tags.map(([attr, key, value]) => `<meta ${attr}="${key}" content="${escapeHtml(value)}">`).join('\n');
}

// Shared links: the path, the src they count under, their desktop page, the
// preview used when nothing is found, and the lookup for a better one.
// The page body never repeats the id or username from the address; the
// preview names a person only when the lookup found them.
const SHARED_LINKS = [
  {
    path: /^\/post\/[A-Za-z0-9_-]{1,64}\/?$/,
    src: 'share_post',
    page: {
      title: 'Someone shared a post with you',
      intro: 'It\u2019s on Tatulogue, the free app made for tattooers and tattoo culture. Scan the code with your phone to get the app, or join right here on the web.',
    },
    fallback: {
      title: 'A post shared with you on Tatulogue',
      description: `See it on Tatulogue, ${APP_LINE}. Get the app free, or join on the web.`,
    },
    // No lookup: posts can't be read without signing in, so a post link always
    // gets the branded card and this wording.
    lookup: null,
  },
  {
    // Some apps send the @ as %40.
    path: /^\/(?:@|%40)[A-Za-z0-9._]{1,30}\/?$/i,
    src: 'share_profile',
    page: {
      title: 'Someone shared a profile with you',
      intro: 'It\u2019s on Tatulogue, the free app made for tattooers and tattoo culture. Scan the code with your phone to get the app, or join right here on the web.',
    },
    fallback: {
      title: 'A profile shared with you on Tatulogue',
      description: `See it on Tatulogue, ${APP_LINE}. Get the app free, or join on the web.`,
    },
    lookup: (pathname) => profilePreview(pathname.replace(/^\/(?:@|%40)/i, '').replace(/\/$/, '')),
  },
];

async function sharePreview(shared, url) {
  return (shared.lookup && (await shared.lookup(url.pathname))) || shared.fallback;
}

// Where smartLink sends a visitor: 'ios' (the App Store), 'android' (Google
// Play), or null for a page (the QR page, or a shared link's page). The visit
// log records the same answer, so the two can't drift apart.
export function smartLinkStore(url, userAgent, shared = null) {
  const asked = url.searchParams.get('store');
  if (asked === 'ios' || asked === 'android') return asked;
  // A link preview crawler gets the page with its tags, whatever device its
  // user agent names; a store redirect would show the store's preview instead.
  if (shared && isBot(userAgent)) return null;
  const platform = detectPlatform(userAgent);
  return platform === 'web' ? null : platform;
}

async function smartLink(url, userAgent, src, page = APP_PAGE, shared = null) {
  const store = smartLinkStore(url, userAgent, shared);

  if (store === 'ios') return redirect(appStoreUrlFor(url));
  if (store === 'android') {
    const referrer = encodeURIComponent(
      `utm_source=tatulogue.com&utm_medium=smart_link&utm_campaign=${src}`,
    );
    return redirect(`${PLAY_STORE_URL}&referrer=${referrer}`);
  }

  if (shared) return sharePage(url, src, page, await sharePreview(shared, url));

  return htmlResponse(
    desktopPage({
      title: page.title,
      intro: page.intro,
      // via=qr marks the phone visit as a scan of this page, so it isn't
      // counted twice as a fresh visit from wherever the link was shown.
      qrLink: `${url.origin}/app?src=${src}&via=qr`,
      webHref: webAppLink(`smart_link_${src}`),
    }),
  );
}

function sharePage(url, src, page, preview) {
  return htmlResponse(
    desktopPage({
      title: page.title,
      intro: page.intro,
      docTitle: preview.title,
      head: previewTags(preview, url),
      qrLink: `${url.origin}/app?src=${src}&via=qr`,
      webHref: webAppLink(`smart_link_${src}`),
    }),
  );
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const via = url.searchParams.get('via') === 'qr' ? 'qr' : undefined;
    const country = request.cf?.country;

    if (url.pathname === '/app' || url.pathname === '/app/') {
      const userAgent = request.headers.get('user-agent') || '';
      const src = srcParam(url);
      if (request.method === 'GET') {
        await inBackground(
          ctx,
          logVisit({
            link: 'app',
            src,
            platform: detectPlatform(userAgent),
            via,
            country,
            bot: isBot(userAgent),
            store: smartLinkStore(url, userAgent),
          }),
        );
      }
      return smartLink(url, userAgent, src);
    }

    const shared = SHARED_LINKS.find((l) => l.path.test(url.pathname));
    if (shared) {
      const userAgent = request.headers.get('user-agent') || '';
      if (request.method === 'GET') {
        await inBackground(
          ctx,
          logVisit({
            link: 'app',
            src: shared.src,
            platform: detectPlatform(userAgent),
            via,
            country,
            bot: isBot(userAgent),
            store: smartLinkStore(url, userAgent, shared),
          }),
        );
      }
      return smartLink(url, userAgent, shared.src, shared.page, shared);
    }

    const match = url.pathname.match(/^\/get\/([A-Za-z0-9_-]+)\/?$/);

    if (match) {
      const code = match[1];
      const userAgent = request.headers.get('user-agent') || '';
      const platform = detectPlatform(userAgent);

      // attribution_events only takes codes that exist in affiliates (a
      // foreign key), so a code like "wear" that isn't one yet is lost there;
      // app_link_visits counts every code.
      const logs = [logClick(code, platform, userAgent, via)];
      if (request.method === 'GET') {
        // Android goes straight to Google Play; iPhone gets the invite page
        // (its button opens the App Store) and computers the QR page: no store.
        const store = platform === 'android' ? 'android' : null;
        logs.push(logVisit({ link: 'get', code, src: srcParam(url), platform, via, country, bot: isBot(userAgent), store }));
      }
      await inBackground(ctx, Promise.all(logs));

      if (platform === 'android') {
        const ts = Math.floor(Date.now() / 1000);
        const referrer = encodeURIComponent(`affiliate_code=${code}&ts=${ts}`);
        return Response.redirect(`${PLAY_STORE_URL}&referrer=${referrer}`, 302);
      }

      if (platform === 'ios') {
        return new Response(iosInterstitial(code), {
          headers: { 'content-type': 'text/html; charset=utf-8' },
        });
      }

      return htmlResponse(
        desktopPage({
          title: 'You’re invited to Tatulogue',
          intro: 'Scan the code with your phone to get the free app, made for tattooers and tattoo culture. Your invite comes with you.',
          qrLink: `${url.origin}/get/${code}?via=qr`,
          webHref: webAppLink('referral_desktop'),
          referralCode: code,
        }),
      );
    }

    return env.ASSETS.fetch(request);
  },
};
