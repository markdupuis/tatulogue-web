// "See every confirmed 2027 convention in the Tatulogue app": one compact
// call-out, server-rendered, no client JavaScript, fixed in the page flow
// (nothing loads into it later, so nothing below it moves).
//
// One link, the /app smart link with this page's src tag (lib/eventsCallout.js):
// iPhone -> App Store, Android -> Google Play, a computer -> a QR page to
// scan with a phone. The worker counts each visit in app_link_visits under
// that src. data-app-cta also reports the click to Analytics (AppBar).
//
// The copy only claims what the Events screen in the app shows: conventions
// with their dates, city and venue, and a "Tickets & info" link (app strings
// eventsTitle, eventTypeConvention, eventsVenueLabel, eventsOpenLink).

const ENERGY_GRADIENT = 'linear-gradient(135deg, #F12711, #F5AF19)';

export default function EventsCallout({ href, className = '' }: { href: string; className?: string }) {
  return (
    <aside
      aria-label="Tattoo conventions in the Tatulogue app"
      className={`not-prose rounded-2xl border border-white/[0.1] p-5 sm:p-6 ${className}`}
      style={{ background: 'linear-gradient(135deg, rgba(43,88,118,0.28), rgba(78,67,118,0.22))' }}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#9db8d4] mb-1.5">Events, in the app</p>
          <p className="font-display text-lg sm:text-xl font-bold leading-snug text-white">
            See every confirmed 2027 convention in the Tatulogue app
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-white/60">
            Dates, city and venue, with a link to tickets and info. Free on iPhone and Android.
          </p>
        </div>
        <a
          href={href}
          data-app-cta="events_callout"
          className="inline-flex shrink-0 items-center justify-center self-start rounded-full px-5 py-3 text-sm font-semibold text-white no-underline transition-[filter] hover:brightness-110 sm:self-center"
          style={{ background: ENERGY_GRADIENT, boxShadow: '0 0 32px -10px rgba(241,39,17,0.8)' }}
        >
          Get the free app &rarr;
        </a>
      </div>
    </aside>
  );
}
