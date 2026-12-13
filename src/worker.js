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
// referral), anything else -> a QR page. It writes nothing to
// attribution_events, which only holds affiliate codes.
//
// Falls through to static asset serving (env.ASSETS) for every other path.

import { qrSvg } from './qr-svg.js';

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

function webAppLink(campaign) {
  const q = new URLSearchParams({ utm_source: 'tatulogue.com', utm_medium: 'qr_page', utm_campaign: campaign });
  return `${WEB_APP_URL}/?${q.toString()}`;
}

// Desktop page for /get/:code and /app: scan the QR code with a phone, or use
// a store link, or join on the web. Brand dark theme, no external scripts,
// no web fonts: it has to load fast for someone who just clicked a link.
function desktopPage({ title, intro, qrLink, webHref, referralCode }) {
  const referral = referralCode
    ? `<p class="ref">Signing up on the web? Enter referral code <strong>${escapeHtml(referralCode)}</strong> under &ldquo;Referred by&rdquo;.</p>`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${escapeHtml(title)}</title>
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

// /app?src=<where the link was shown>, e.g. home_header, blog, app_bar, hoodie.
function smartLink(url, userAgent) {
  const rawSrc = url.searchParams.get('src') || '';
  const src = /^[A-Za-z0-9_-]{1,48}$/.test(rawSrc) ? rawSrc : 'direct';
  const platform = detectPlatform(userAgent);

  if (platform === 'android') {
    const referrer = encodeURIComponent(
      `utm_source=tatulogue.com&utm_medium=smart_link&utm_campaign=${src}`,
    );
    return redirect(`${PLAY_STORE_URL}&referrer=${referrer}`);
  }
  if (platform === 'ios') return redirect(APP_STORE_URL);

  return htmlResponse(
    desktopPage({
      title: 'Get Tatulogue on your phone',
      intro: 'Scan the code with your phone to get the free app, made for tattooers and tattoo culture. Or join right here on the web.',
      qrLink: `${url.origin}/app?src=${src}`,
      webHref: webAppLink(`smart_link_${src}`),
    }),
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/app' || url.pathname === '/app/') {
      return smartLink(url, request.headers.get('user-agent') || '');
    }

    const match = url.pathname.match(/^\/get\/([A-Za-z0-9_-]+)\/?$/);

    if (match) {
      const code = match[1];
      const userAgent = request.headers.get('user-agent') || '';
      const platform = detectPlatform(userAgent);

      const via = url.searchParams.get('via') === 'qr' ? 'qr' : undefined;
      await logClick(code, platform, userAgent, via);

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
