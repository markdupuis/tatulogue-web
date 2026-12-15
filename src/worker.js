// Affiliate attribution landing route: /get/:code
//
// Every device gets the invite page (invitePage, below): the invite code, big,
// with a copy button and a line on where it goes at sign-up, then a button on
// to the store (phones) or a QR code, store links and the web app (computers).
// The automatic paths into the app run behind those buttons:
//
// Android: the button goes to Google Play with the referrer param embedded --
// Google's Install Referrer API guarantees that string survives through
// install, so the app can read it back on first launch.
//
// iOS: there is no install-referrer equivalent, so the fallback is a
// clipboard token the app reads on first launch. Clipboard writes require
// a user gesture in Safari, so the button's tap writes it, then goes on to
// the App Store.
//
// Computers (and link preview crawlers): the page adds a QR code to scan with
// a phone. The QR code opens this same /get/:code link with ?via=qr, so the
// scan runs the phone flow above and the referral survives; the click it logs
// carries via: "qr" in raw_payload.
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
// iPhones, web app first (IPHONE_WEB_FIRST in lib/appStoreLink.js): while
// the switch is on, an iPhone or iPad that would have been sent to the App
// Store (the /app smart link, an App Store badge, a shared link) gets a page
// instead: "Join free on the web" first, the App Store as a smaller link
// (/app?...&pick=ios, counted with store 'ios', then on to the App Store). The
// page reads in Spanish when the link asks for the Mexican store (cc=mx), as
// the Spanish pages' links do. Its visit is logged with store null, like any
// page. iPhone invite pages lead with the web app too (with the code as ref),
// and keep the App Store button, with its clipboard token, as the second
// choice. Android phones, computers and crawlers get exactly what they got
// before. Set the switch to false and all of this goes away.
//
// Falls through to static asset serving (env.ASSETS) for every other path.

import { qrSvg } from './qr-svg.js';
import { IPHONE_WEB_FIRST, srcTag } from '../lib/appStoreLink.js';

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

async function logClick(code, platform, userAgent, via, bot = false) {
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
        // bot: true marks a link preview or crawler (isBot), so counts of
        // people can leave them out; about half of all clicks are previews.
        raw_payload: { user_agent: userAgent, ...(via ? { via } : {}), ...(bot ? { bot: true } : {}) },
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

const escapeHtml = (v) =>
  String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// The page for computers' "Join free on the web" link. Its src (the campaign,
// e.g. smart_link_hoodie or referral_desktop) lets the web app credit a new
// account to it (lib/appStoreLink.js).
function webAppLink(campaign, medium = 'qr_page') {
  const q = new URLSearchParams({
    utm_source: 'tatulogue.com',
    utm_medium: medium,
    utm_campaign: campaign,
    src: srcTag(campaign),
  });
  return `${WEB_APP_URL}/?${q.toString()}`;
}

// Desktop page for /get/:code and /app: scan the QR code with a phone, or use
// a store link, or join on the web. Brand dark theme, no external scripts,
// no web fonts: it has to load fast for someone who just clicked a link.
function desktopPage({ title, intro, qrLink, webHref, docTitle = title, head = '' }) {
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
    background: radial-gradient(60rem 40rem at 85% -10%, rgba(244,141,23,.16), transparent 60%),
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
  .web { display:inline-block; margin-top:22px; padding:14px 26px; border-radius:999px; color:#000; font-weight:700;
    text-decoration:none; background:linear-gradient(135deg,#F48D17,#F12711); box-shadow:0 0 40px -8px rgba(244,141,23,.8); }
  .qr { text-align:center; }
  .qr .code { width:220px; height:220px; padding:6px; background:#fff; border-radius:20px; overflow:hidden;
    box-shadow:0 0 60px -14px rgba(244,141,23,.5); }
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

// --- iPhones, web app first (IPHONE_WEB_FIRST) ------------------------------

// True when this visit gets the iPhone page (web app first) in place of the
// App Store: the switch is on, the device is an iPhone or iPad, the visitor
// hasn't already picked the App Store on that page (pick=ios), the link isn't
// a Google Play badge, and it isn't a crawler reading a shared link's preview.
export function iphoneWebFirst(url, userAgent, shared = null, on = IPHONE_WEB_FIRST) {
  if (!on || url.searchParams.get('pick') === 'ios') return false;
  if (detectPlatform(userAgent) !== 'ios') return false;
  if (shared && isBot(userAgent)) return false;
  return url.searchParams.get('store') !== 'android';
}

// Spanish when the link asks for a Spanish-speaking App Store, as every link
// on the Spanish pages does (cc=mx).
const spanishLink = (url) => ['mx', 'es'].includes((url.searchParams.get('cc') || '').toLowerCase());

const IPHONE_TEXT = {
  en: {
    lang: 'en',
    title: 'Join Tatulogue free',
    intro: 'Made for tattooers and tattoo culture. Sign up on the web in a minute, right in your browser.',
    shared: 'It\u2019s on Tatulogue, made for tattooers and tattoo culture. Sign up free on the web in a minute, right in your browser.',
    web: 'Join free on the web',
    store: 'Or get the iPhone app on the App Store',
  },
  es: {
    lang: 'es-MX',
    title: '\u00danete gratis a Tatulogue',
    intro: 'Hecha para tatuadores y amantes del tatuaje. Reg\u00edstrate en la web en un minuto, desde tu navegador.',
    shared: 'Est\u00e1 en Tatulogue, hecha para tatuadores y amantes del tatuaje. Reg\u00edstrate gratis en la web en un minuto, desde tu navegador.',
    web: '\u00danete gratis en la web',
    store: 'O descarga la app para iPhone en el App Store',
  },
};

// The App Store link on the iPhone page: back through /app, so the tap is
// counted under the same src (with store 'ios'), keeping the country and a QR
// scan's mark.
function pickAppStoreHref(url, src) {
  const q = new URLSearchParams({ src, pick: 'ios' });
  const cc = (url.searchParams.get('cc') || '').toLowerCase();
  if (/^[a-z]{2}$/.test(cc)) q.set('cc', cc);
  if (url.searchParams.get('via') === 'qr') q.set('via', 'qr');
  return `/app?${q.toString()}`;
}

// The iPhone page: brand dark theme, one big "join on the web" button in the
// warm gradient (orange to red), the App Store as a small link under it.
function iphonePage({ url, src, title }) {
  const t = spanishLink(url) ? IPHONE_TEXT.es : IPHONE_TEXT.en;
  const webHref = webAppLink(`smart_link_${src}`, 'iphone_page');
  return `<!doctype html>
<html lang="${t.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(title || t.title)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
    background: radial-gradient(40rem 30rem at 85% -10%, rgba(244,141,23,.14), transparent 60%),
      radial-gradient(40rem 30rem at -10% 110%, rgba(43,88,118,.35), transparent 60%), #07070d;
    color:#fff; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,system-ui,sans-serif; }
  .card { width:min(94vw, 460px); padding:32px 24px; text-align:center; border-radius:28px;
    background:rgba(255,255,255,.03); border:1px solid rgba(255,255,255,.09); }
  .brand { font-weight:900; letter-spacing:.08em; font-size:15px; margin:0 0 22px; color:#fff; }
  h1 { margin:0; font-size:30px; line-height:1.08; letter-spacing:-.03em; font-weight:900; }
  p { color:rgba(255,255,255,.64); line-height:1.55; margin:12px 0 0; font-size:16px; }
  .web { display:block; margin-top:26px; padding:16px 28px; border-radius:999px; color:#000; font-weight:700; font-size:18px;
    text-decoration:none; background:linear-gradient(135deg,#F48D17,#F12711); box-shadow:0 0 40px -10px rgba(244,141,23,.7); }
  .store { display:inline-block; margin-top:18px; color:rgba(255,255,255,.6); font-size:14px; text-decoration:underline;
    text-underline-offset:3px; }
</style>
</head>
<body>
  <main class="card">
    <p class="brand">TATULOGUE</p>
    <h1>${escapeHtml(title || t.title)}</h1>
    <p>${escapeHtml(title ? t.shared : t.intro)}</p>
    <a class="web" id="web" href="${escapeHtml(webHref)}">${escapeHtml(t.web)} &rarr;</a>
    <a class="store" id="store" href="${escapeHtml(pickAppStoreHref(url, src))}">${escapeHtml(t.store)}</a>
  </main>
</body>
</html>`;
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
  let timer;
  // The abort ends the request; the race also ends the wait if a fetch
  // ignores the abort.
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => {
      controller.abort();
      resolve(null);
    }, LOOKUP_TIMEOUT_MS);
  });
  const read = (async () => {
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
    }
  })();
  try {
    return await Promise.race([read, timeout]);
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
export function smartLinkStore(url, userAgent, shared = null, webFirst = IPHONE_WEB_FIRST) {
  // The App Store link on the iPhone page (pick=ios) goes to the App Store.
  if (url.searchParams.get('pick') === 'ios') return 'ios';
  // While IPHONE_WEB_FIRST is on, an iPhone gets a page, not the App Store.
  if (iphoneWebFirst(url, userAgent, shared, webFirst)) return null;
  const asked = url.searchParams.get('store');
  if (asked === 'ios' || asked === 'android') return asked;
  // A link preview crawler gets the page with its tags, whatever device its
  // user agent names; a store redirect would show the store's preview instead.
  if (shared && isBot(userAgent)) return null;
  const platform = detectPlatform(userAgent);
  return platform === 'web' ? null : platform;
}

async function smartLink(url, userAgent, src, page = APP_PAGE, shared = null, webFirst = IPHONE_WEB_FIRST) {
  const store = smartLinkStore(url, userAgent, shared, webFirst);

  if (store === 'ios') return redirect(appStoreUrlFor(url));
  if (store === 'android') {
    const referrer = encodeURIComponent(
      `utm_source=tatulogue.com&utm_medium=smart_link&utm_campaign=${src}`,
    );
    return redirect(`${PLAY_STORE_URL}&referrer=${referrer}`);
  }

  if (iphoneWebFirst(url, userAgent, shared, webFirst)) {
    return htmlResponse(iphonePage({ url, src, title: shared ? page.title : null }));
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

// --- Invite links: /get/<code> ---------------------------------------------
//
// Every invite link answers with a page that shows the invite code, big, with
// a copy button and one line on where it goes at sign-up ("Referred by", on
// the email sign-up form), before the visitor goes on to a store or the web
// app. Before this, Android went straight to Google Play and iPhone got a bare
// "Continue to App Store" page that never showed the code, so anyone whose
// code was not filled in for them had no way to know it.
//
// The two automatic paths still run, unchanged for the app:
// - Android: the store button goes (through /get/<code>/store) to Google Play
//   with the referrer affiliate_code=<code>&ts=..., which the app reads with
//   the Play Install Referrer API on first launch (MainActivity.kt).
// - iPhone: the store button writes TATU_REF:<code>:<unix seconds> to the
//   clipboard, then goes on to the App Store; the app reads it on first launch
//   if it is under an hour old (AppDelegate.swift). The token is made on the
//   phone at the tap, with the phone's own clock, which the app checks it
//   against. The copy button copies the plain code instead, for typing or
//   pasting by hand.
//
// The code shown, and sent on, is the code as affiliates stores it (codes are
// stored in lower case; a link typed as /get/Eric shows "eric"), read with the
// public key, which may read affiliates. A code that is not in affiliates gets
// the invite page without a code: there is nothing to type that would count.
// If the lookup fails or is slow (1.5 seconds), the code from the link is
// shown in lower case.
//
// Who invited them: affiliates.name is an admin's label, not the person or
// shop the visitor knows (several shop codes carry a team member's first
// name, others say "Team outreach" or "Merch"), so it is never shown. If a
// display_name column is ever added to affiliates, the page shows it as
// "<display_name> invited you to Tatulogue"; until then the code itself is
// what tells the visitor whose invite it is.
//
// The store buttons go through /get/<code>/store?to=ios|android, which counts
// the tap in app_link_visits (link 'get', src 'store_button', store 'ios' or
// 'android') and then redirects. So the visits counts show, per code and
// phone type, how many opened the invite and how many went on to a store.
// It writes no attribution_events row: the click was logged on the page.

const INVITE_LINE = APP_LINE;

const DISPLAY_NAME_MAX = 40;

// The invite behind a code: { code, known, inviter }. known is true when the
// code is in affiliates, false when it is not, null when the lookup failed.
export async function inviteFor(rawCode) {
  const lower = rawCode.toLowerCase();
  const query = new URLSearchParams({ select: '*', limit: '2' });
  query.set('or', `(code.eq.${rawCode},code.eq.${lower})`);
  const rows = await supabaseRead(`/rest/v1/affiliates?${query}`);
  if (!Array.isArray(rows)) return { code: lower, known: null, inviter: null };
  const row = rows.find((r) => r?.code === rawCode) || rows.find((r) => r?.code === lower);
  if (!row || typeof row.code !== 'string' || !SAFE_TOKEN.test(row.code)) {
    return { code: lower, known: false, inviter: null };
  }
  const inviter = oneLine(row.display_name, DISPLAY_NAME_MAX) || null;
  return { code: row.code, known: true, inviter };
}

const inviteTitle = (invite) =>
  invite.inviter ? `${invite.inviter} invited you to Tatulogue` : 'You’re invited to Tatulogue';

function invitePreview(invite) {
  return {
    title: inviteTitle(invite),
    description:
      invite.known === false
        ? `Join Tatulogue, ${INVITE_LINE}. Get the app free, or join on the web.`
        : `Join Tatulogue, ${INVITE_LINE}, with invite code ${invite.code}. Get the app free, or join on the web.`,
  };
}

// The store button's link: counted, then on to the store.
// A visit that came from scanning a QR page (via=qr) keeps that mark on its tap.
const storeTapHref = (code, store, via) =>
  `/get/${encodeURIComponent(code)}/store?to=${store}${via === 'qr' ? '&via=qr' : ''}`;

// The web app link from an invite page. src names the code, so a web sign-up
// is credited to it in signup_sources once the web app records sources
// (SignupSourceService in the app); ref carries the code itself, for the web
// app to fill in "Referred by" once it reads it (not yet: see
// growth/invite-funnel.md in the project's files).
export function inviteWebAppLink(code, campaign = 'referral_desktop') {
  const q = new URLSearchParams({
    utm_source: 'tatulogue.com',
    utm_medium: 'invite_page',
    utm_campaign: campaign,
    src: srcTag('referral', code),
    ref: code,
  });
  return `${WEB_APP_URL}/?${q.toString()}`;
}

// Safe inside a <script>: JSON, with < escaped so no "</script>" can close it.
const scriptValue = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

// platform: 'ios', 'android' or 'web' (a computer, or a link preview crawler).
// webFirst (IPHONE_WEB_FIRST): on an iPhone, "Join free on the web" leads and
// the App Store button (still writing the clipboard token) comes second.
export function invitePage({ invite, platform, url, via, webFirst = IPHONE_WEB_FIRST }) {
  const phone = platform === 'ios' || platform === 'android';
  const iphoneWeb = platform === 'ios' && webFirst;
  const showCode = invite.known !== false;
  const code = escapeHtml(invite.code);
  const title = escapeHtml(inviteTitle(invite));

  const codeBox = showCode
    ? `<div class="codebox">
        <p class="label">Your invite code</p>
        <p class="code" id="code">${code}</p>
        <button type="button" class="copy" id="copy" data-code="${code}">Copy code</button>
        <p class="where">${
          platform === 'ios' && !iphoneWeb
            ? `If the app asks to paste, tap <strong>Allow Paste</strong>: that fills in your code. Then sign up with email (not Google or Apple), and if &ldquo;Referred by&rdquo; is empty, type <strong>${code}</strong>.`
            : phone
              ? `Sign up with email (not Google or Apple). If &ldquo;Referred by&rdquo; is empty, type <strong>${code}</strong>.`
              : `Sign up with email (not Google or Apple) in the app or on the web, and put this code under &ldquo;Referred by&rdquo;.`
        }</p>
      </div>`
    : '';

  let actions;
  if (iphoneWeb) {
    actions = `<a class="go web" href="${escapeHtml(inviteWebAppLink(invite.code, 'referral_iphone'))}">Join free on the web &rarr;</a>`;
  } else if (platform === 'ios') {
    actions = `<a class="go" id="go" href="${escapeHtml(storeTapHref(invite.code, 'ios', via))}">Continue to the App Store</a>`;
  } else if (platform === 'android') {
    actions = `<a class="go" id="go" href="${escapeHtml(storeTapHref(invite.code, 'android', via))}">Continue to Google Play</a>`;
  } else {
    actions = `<div class="stores">
        <a href="${escapeHtml(storeTapHref(invite.code, 'ios', via))}">App Store</a>
        <a href="${escapeHtml(storeTapHref(invite.code, 'android', via))}">Google Play</a>
      </div>
      <a class="go" href="${escapeHtml(inviteWebAppLink(invite.code))}">Join free on the web &rarr;</a>`;
  }

  const qr = phone
    ? ''
    : `<div class="qr">
      <div class="qrcode">${qrSvg(`${url.origin}/get/${invite.code}?via=qr`, 'QR code: scan with your phone to get the Tatulogue app')}</div>
      <p>Point your phone&rsquo;s camera here</p>
    </div>`;

  // Copy: a hidden textarea and execCommand('copy'), which in-app browsers
  // (Instagram, Facebook) still allow during a tap, and the Clipboard API
  // where the browser has it. If both fail, the code is selected so a long
  // press copies it.
  // iPhone's store button writes the app's clipboard token first.
  const script = `<script>
(function () {
  function legacyCopy(text) {
    var a, ok = false;
    try {
      a = document.createElement('textarea');
      a.value = text; a.setAttribute('readonly', '');
      a.style.position = 'fixed'; a.style.top = '0'; a.style.opacity = '0'; a.style.fontSize = '16px';
      document.body.appendChild(a); a.select(); a.setSelectionRange(0, text.length);
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    } finally {
      if (a && a.parentNode) a.parentNode.removeChild(a);
    }
    return ok;
  }
  // Both run inside the tap: execCommand at once, writeText called at once
  // (only its answer comes later). Either one is enough.
  function copyText(text) {
    var legacy = legacyCopy(text);
    if (navigator.clipboard && window.isSecureContext) {
      var api;
      try { api = navigator.clipboard.writeText(text); } catch (e) { api = Promise.reject(e); }
      return Promise.resolve(api).then(function () { return true; }, function () { return legacy; });
    }
    return Promise.resolve(legacy);
  }
  var copy = document.getElementById('copy');
  if (copy) copy.addEventListener('click', function () {
    copyText(copy.getAttribute('data-code')).then(function (ok) {
      if (ok) { copy.textContent = 'Copied \\u2713'; copy.className = 'copy done'; return; }
      var code = document.getElementById('code'), r = document.createRange();
      r.selectNodeContents(code); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      copy.textContent = 'Press and hold the code to copy it';
    });
  });
  var ios = ${scriptValue(platform === 'ios' ? invite.code : null)};
  var go = document.getElementById('go');
  if (ios && go) go.addEventListener('click', function (e) {
    e.preventDefault();
    var href = go.getAttribute('href');
    copyText('TATU_REF:' + ios + ':' + Math.floor(Date.now() / 1000)).then(function () { window.location.href = href; }, function () { window.location.href = href; });
  });
})();
</script>`;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title}</title>
${previewTags(invitePreview(invite), url)}
<style>
  * { box-sizing: border-box; }
  body { margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
    background: radial-gradient(60rem 40rem at 85% -10%, rgba(244,141,23,.16), transparent 60%),
      radial-gradient(50rem 40rem at -10% 110%, rgba(43,88,118,.35), transparent 60%), #07070d;
    color:#f1f1f9; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,system-ui,sans-serif; }
  .card { width:min(92vw, 860px); display:grid; grid-template-columns: 1fr auto; gap:40px; align-items:center;
    padding:44px; border-radius:28px; background:rgba(255,255,255,.03); border:1px solid rgba(255,255,255,.09); }
  .card.phone { grid-template-columns:1fr; width:min(94vw, 460px); padding:32px 24px; gap:0; text-align:center; }
  .brand { font-weight:900; letter-spacing:.08em; font-size:15px; margin:0 0 22px; color:#fff; }
  h1 { margin:0; color:#fff; font-size:38px; line-height:1.08; letter-spacing:-.03em; font-weight:900; }
  .phone h1 { font-size:30px; }
  p { color:rgba(241,241,249,.64); line-height:1.55; margin:12px 0 0; font-size:16px; }
  .codebox { margin-top:26px; padding:22px 22px 20px; border-radius:20px; position:relative;
    background:linear-gradient(#121118,#121118) padding-box, linear-gradient(135deg,#F48D17,#F12711) border-box;
    border:2px solid transparent; }
  .codebox .label { margin:0; font-size:12px; font-weight:700; letter-spacing:.14em; text-transform:uppercase; color:rgba(241,241,249,.6); }
  .codebox .code { margin:6px 0 0; font-size:clamp(28px, 10vw, 46px); line-height:1.1; font-weight:900; letter-spacing:.02em; color:#fff;
    user-select:all; -webkit-user-select:all; overflow-wrap:anywhere; }
  .copy { margin-top:14px; padding:11px 22px; font-size:15px; font-weight:700; color:#fff; cursor:pointer;
    background:rgba(255,255,255,.06); border:1px solid rgba(255,255,255,.22); border-radius:999px; font-family:inherit; }
  .copy.done { border-color:#fff; }
  .where { font-size:14px; margin-top:14px; }
  .where strong { color:#fff; }
  .go { display:inline-block; margin-top:24px; padding:15px 28px; border-radius:999px; color:#000; font-weight:700; font-size:17px;
    text-decoration:none; background:linear-gradient(135deg,#F48D17,#F12711); box-shadow:0 0 40px -8px rgba(244,141,23,.8); }
  .phone .go { display:block; }
  .phone .go + .codebox { margin-top:24px; }
  .go.web { background:linear-gradient(135deg,#F48D17,#F12711); box-shadow:0 0 40px -10px rgba(244,141,23,.7); }
  .web-first .codebox { background:linear-gradient(#121118,#121118) padding-box, linear-gradient(135deg,#F48D17,#F12711) border-box; }
  .later { display:inline-block; margin-top:18px; color:rgba(241,241,249,.6); font-size:14px; text-decoration:underline; text-underline-offset:3px; }
  .stores { display:flex; flex-wrap:wrap; gap:12px; margin-top:24px; }
  .stores a { display:inline-block; padding:12px 18px; border-radius:12px; color:#fff; text-decoration:none; font-weight:600;
    font-size:15px; border:1px solid rgba(255,255,255,.16); background:rgba(255,255,255,.04); }
  .stores a:hover { border-color:rgba(255,255,255,.4); }
  .qr { text-align:center; }
  .qr .qrcode { width:220px; height:220px; padding:6px; background:#fff; border-radius:20px; overflow:hidden;
    box-shadow:0 0 60px -14px rgba(244,141,23,.5); }
  .qr p { font-size:13px; margin-top:12px; }
  @media (max-width: 720px) {
    .card { grid-template-columns:1fr; padding:28px; gap:28px; }
    h1 { font-size:30px; }
    .qr { order:-1; }
  }
</style>
</head>
<body>
  <main class="card${phone ? ' phone' : ''}${iphoneWeb ? ' web-first' : ''}">
    <div>
      <p class="brand">TATULOGUE</p>
      <h1>${title}</h1>
      <p>${iphoneWeb ? 'Join free on the web, made for tattooers and tattoo culture. It takes a minute, right in your browser.' : phone ? 'Get the free app made for tattooers and tattoo culture.' : 'Scan the QR code with your phone to get the free app, made for tattooers and tattoo culture.'}</p>
      ${platform === 'ios' ? `${actions}\n      ${codeBox}` : `${codeBox}\n      ${actions}`}${iphoneWeb ? `\n      <a class="later" id="go" href="${escapeHtml(storeTapHref(invite.code, 'ios', via))}">Or get the iPhone app on the App Store</a>` : ''}
    </div>
    ${qr}
  </main>
${script}
</body>
</html>`;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const via = url.searchParams.get('via') === 'qr' ? 'qr' : undefined;
    const country = request.cf?.country;
    // The switch is IPHONE_WEB_FIRST in lib/appStoreLink.js. Only a true or
    // false set in code can stand in for it (the tests check both states); a
    // Cloudflare dashboard variable is a string, so it never does.
    const webFirst = typeof env?.IPHONE_WEB_FIRST === 'boolean' ? env.IPHONE_WEB_FIRST : IPHONE_WEB_FIRST;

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
            store: smartLinkStore(url, userAgent, null, webFirst),
          }),
        );
      }
      return smartLink(url, userAgent, src, APP_PAGE, null, webFirst);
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
            store: smartLinkStore(url, userAgent, shared, webFirst),
          }),
        );
      }
      return smartLink(url, userAgent, shared.src, shared.page, shared, webFirst);
    }

    const storeTap = url.pathname.match(/^\/get\/([A-Za-z0-9_-]+)\/store\/?$/);

    if (storeTap) {
      // An invite page's store button: count the tap, then on to the store.
      const code = storeTap[1];
      const userAgent = request.headers.get('user-agent') || '';
      const platform = detectPlatform(userAgent);
      const asked = url.searchParams.get('to');
      const store = asked === 'ios' || asked === 'android' ? asked : platform === 'web' ? null : platform;
      if (!store) return redirect(`${url.origin}/get/${code}`);
      if (request.method === 'GET') {
        await inBackground(
          ctx,
          logVisit({ link: 'get', code, src: 'store_button', platform, via, country, bot: isBot(userAgent), store }),
        );
      }
      if (store === 'ios') return redirect(appStoreUrlFor(url));
      const ts = Math.floor(Date.now() / 1000);
      const referrer = encodeURIComponent(`affiliate_code=${code}&ts=${ts}`);
      return redirect(`${PLAY_STORE_URL}&referrer=${referrer}`);
    }

    const match = url.pathname.match(/^\/get\/([A-Za-z0-9_-]+)\/?$/);

    if (match) {
      const code = match[1];
      const userAgent = request.headers.get('user-agent') || '';
      const platform = detectPlatform(userAgent);
      const bot = isBot(userAgent);

      // attribution_events only takes codes that exist in affiliates (a
      // foreign key), so a code that isn't one is lost there;
      // app_link_visits counts every code. Every device now gets a page (the
      // invite page), so the visit's store is null; a tap on its store button
      // is counted by /get/<code>/store.
      const logs = [logClick(code, platform, userAgent, via, bot)];
      if (request.method === 'GET') {
        logs.push(logVisit({ link: 'get', code, src: srcParam(url), platform, via, country, bot, store: null }));
      }
      const [invite] = await Promise.all([inviteFor(code), inBackground(ctx, Promise.all(logs))]);

      // Every version of the page carries the link preview tags, so a
      // crawler gets them whatever device its user agent names, and a phone
      // whose browser looks like a bot still gets its own page and token.
      return htmlResponse(invitePage({ invite, platform, url, via, webFirst }));
    }

    return env.ASSETS.fetch(request);
  },
};
