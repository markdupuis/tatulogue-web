// The admin page's line on what the app link counts leave out
// (components/admin/AppLinkVisits.tsx). Plain JS so `npm test` can check it.
//
// Rows from app_link_visit_people_counts carry sweep_visits (a number, 0 or
// more). When that view can't be read, fetchAppLinkVisits falls back to
// app_link_visit_counts, whose rows have no sweep_visits and still count
// crawler sweeps, so the page must not say they are left out.

/** True when the counts have crawler sweeps taken out. */
export function sweepsLeftOut(rows) {
  return rows.length === 0 || rows.some((row) => typeof row.sweep_visits === 'number');
}

/** The sentence under the heading, true for either view. */
export function filterNote(leftOut) {
  return leftOut
    ? 'Bots, link previews and crawler sweeps are left out.'
    : 'Bots and link previews are left out. Crawler sweeps could not be separated just now, so these counts include them.';
}
