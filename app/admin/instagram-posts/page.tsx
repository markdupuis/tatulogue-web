'use client';

// The Instagram post plan: the team's dated posts with their captions,
// hashtags, Story links, pictures and reel clips, a Posted tick shared by every
// admin, and a form where admins ask the team for a new post.
//
// Admins and web admins only. AdminShell shows this page only to a signed-in
// admin, and the database enforces the same on its own: row security on
// instagram_post_plan and instagram_post_requests, and a private storage bucket
// whose files only admins can sign
// (supabase/migrations/20261216090000_instagram_post_plan.sql). Pictures load
// through signed addresses that last an hour. Nothing here deletes or uploads.
//
// Brand (owner's rules, 15 Dec 2026; values as in brand/colors.md):
// logo and name white only; black #11100E (app backgroundDark) and white;
// warm = orange #F48D17 to red #F12711 (fans; black text on it, as the admin
// buttons); cool = blue #2B5876 (app artistGradientStart) to black #000000
// (artists; white text). No flat red, violet or amber.

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import AdminShell from '../../../components/admin/AdminShell';
import { supabase } from '../../../lib/supabase';
import {
  AUDIENCES,
  FORMATS,
  KEEP_DAYS,
  LANGUAGES,
  REQUEST_STATUS,
  createRequest,
  fetchPostPlan,
  fetchRequests,
  fileName,
  formatDay,
  fullCaption,
  hasClip,
  livePosts,
  localDay,
  mediaPath,
  mediaPaths,
  nextUp,
  postState,
  progress,
  recordRows,
  setPosted,
  signMedia,
  type PlanPost,
  type PostItem,
  type PostRequest,
  type RequestForm,
} from '../../../lib/admin/instagramPostPlan';

const WARM = 'bg-[linear-gradient(135deg,#F48D17,#F12711)] text-black';
const COOL = 'bg-[linear-gradient(135deg,#2B5876,#000000)] text-white';
const BTN = 'inline-flex items-center justify-center gap-1 rounded-xl border border-white/15 px-3 py-1.5 text-sm text-white hover:border-white/40 disabled:opacity-50';
const BTN_GO = `inline-flex items-center justify-center gap-1 rounded-xl px-3 py-1.5 text-sm font-semibold ${WARM} disabled:opacity-60`;
const PANEL = 'rounded-xl border border-white/10 bg-white/[0.03]';
const FIELD =
  'w-full rounded-lg border border-white/15 bg-black px-2 py-1.5 text-sm text-white placeholder:text-white/30 focus:border-white/50 focus:outline-none';

const STATE_BADGE: Record<string, string> = {
  done: 'bg-white text-black',
  need: WARM,
  ready: COOL,
};

type Shots = Record<string, { blob: Blob; url: string }>;

/** Signed addresses last an hour; reload them after 45 minutes. */
const REFRESH_MS = 45 * 60 * 1000;
const dayOf = (ts: string) => localDay(new Date(ts));

export default function InstagramPostsPage() {
  return (
    <AdminShell active="instagram-posts" title="Instagram Posts">
      <PostPlan />
    </AdminShell>
  );
}

function PostPlan() {
  const [posts, setPosts] = useState<PlanPost[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [requests, setRequests] = useState<PostRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mediaNote, setMediaNote] = useState('');
  const [toast, setToast] = useState('');
  const [shots, setShots] = useState<Shots>({});
  const [asking, setAsking] = useState(false);
  const [today, setToday] = useState(() => localDay());
  const signedAt = useRef(0);
  const urlsRef = useRef<Record<string, string>>({});

  const say = useCallback((m: string) => {
    setToast(m);
    window.setTimeout(() => setToast((t) => (t === m ? '' : t)), 2400);
  }, []);

  // Reads the posts and requests, and signs their pictures (signed addresses
  // last an hour). Runs on load, and again when the tab comes back into view
  // after a while, so other admins' ticks and new posts show and no address
  // has run out.
  const load = useCallback(async () => {
    try {
      const day = localDay();
      const [plan, reqs] = await Promise.all([fetchPostPlan(supabase), fetchRequests(supabase)]);
      setToday(day);
      setPosts(plan.posts);
      setRequests(reqs.requests);
      setError(plan.error || reqs.error || '');
      const signed = await signMedia(supabase, mediaPaths(livePosts(plan.posts, day)));
      signedAt.current = Date.now();
      urlsRef.current = signed.urls;
      setUrls(signed.urls);
      setMediaNote(signed.error ?? '');
    } catch {
      setError('The post plan could not be loaded. Reload the page to try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - signedAt.current > REFRESH_MS) load();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);

  // Before a save, make sure the addresses have not run out; returns the current ones.
  const fresh = useCallback(async () => {
    if (Date.now() - signedAt.current > REFRESH_MS) await load();
    return urlsRef.current;
  }, [load]);

  const live = useMemo(() => livePosts(posts, today), [posts, today]);
  const cleared = posts.length - live.length;
  const prog = progress(posts);
  const next = nextUp(live, today);

  async function tick(p: PlanPost, posted: boolean) {
    const res = await setPosted(supabase, p.n, posted);
    if (res.error || !res.post) {
      say(res.error ?? 'The tick could not be saved.');
      return;
    }
    setPosts((all) => all.map((x) => (x.n === p.n ? res.post! : x)));
    say(posted ? 'Ticked as posted' : 'Tick removed');
  }

  if (loading) return <p className="text-white/40">Loading…</p>;

  return (
    <div className="space-y-8">
      {error && <p className="rounded-xl border border-white/20 p-3 text-sm">{error}</p>}

      <section className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="space-y-2">
          <p className="text-sm text-white/60">
            Every planned Instagram post, by date: its pictures, caption, hashtags and Story link. Ticks are shared by every
            admin. Posts clear from this page {KEEP_DAYS} days after their date
            {cleared ? ` (${cleared} cleared so far)` : ''}.
          </p>
          <p className="text-sm text-white/60">
            Set the profile&apos;s bio link once: <code className="rounded bg-white/10 px-1">https://tatulogue.com/app?src=instagram_bio</code>{' '}
            <CopyButton text="https://tatulogue.com/app?src=instagram_bio" label="Copy bio link" say={say} />
          </p>
        </div>
        <div className={`${PANEL} space-y-3 p-4`}>
          <div className="text-3xl font-black">
            {prog.posted} of {prog.total}
          </div>
          <div className="text-sm text-white/50">posted</div>
          <div className="h-2 overflow-hidden rounded bg-white/10">
            <div className={`h-full ${WARM}`} style={{ width: `${prog.percent}%` }} />
          </div>
          {next ? (
            <a href={`#post-${next.n}`} className="block text-sm text-white hover:underline">
              Next up: {formatDay(next.date)} · {next.title}
            </a>
          ) : (
            <p className="text-sm text-white/50">{posts.length ? 'All posted.' : 'No posts yet.'}</p>
          )}
          <button type="button" className={BTN_GO} onClick={() => setAsking((a) => !a)}>
            {asking ? 'Close the request form' : 'Request a post'}
          </button>
        </div>
      </section>

      {asking && (
        <RequestFormPanel
          today={today}
          onDone={(r) => {
            setRequests((all) => [r, ...all]);
            setAsking(false);
            say('Request sent to the team');
          }}
        />
      )}

      <RequestList requests={requests} posts={posts} />

      {mediaNote && <p className="text-sm text-white/60">{mediaNote}</p>}

      <RecordList live={live} />

      {live.length > 0 && (
        <nav aria-label="Posts by date" className="flex gap-2 overflow-x-auto pb-2">
          {live.map((p) => {
            const [k, label] = postState(p);
            return (
              <a
                key={p.n}
                href={`#post-${p.n}`}
                className={`${PANEL} flex w-36 shrink-0 flex-col gap-1 p-3 ${p.date === today ? 'border-white' : ''}`}
              >
                <span className="font-black uppercase">{formatDay(p.date, { weekday: 'short', day: 'numeric' })}</span>
                <span className="truncate text-xs text-white/50">{p.title}</span>
                <span className={`self-start rounded px-1.5 text-xs font-semibold ${STATE_BADGE[k]}`}>{label}</span>
              </a>
            );
          })}
        </nav>
      )}

      {live.length === 0 && posts.length > 0 && (
        <p className="text-center text-white/50">Every post here is more than {KEEP_DAYS} days old, so the page has cleared them.</p>
      )}

      <div className="space-y-6">
        {live.map((p) => (
          <PostCard
            key={p.n}
            post={p}
            today={today}
            urls={urls}
            shots={shots}
            setShots={setShots}
            onTick={tick}
            fresh={fresh}
            say={say}
          />
        ))}
      </div>

      {toast && (
        <div role="status" className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-black">
          {toast}
        </div>
      )}
    </div>
  );
}

function CopyButton({ text, label, say, go }: { text: string; label: string; say: (m: string) => void; go?: boolean }) {
  return (
    <button
      type="button"
      className={go ? BTN_GO : BTN}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          say('Copied');
        } catch {
          say('Could not copy. Select the text and copy it.');
        }
      }}
    >
      {label}
    </button>
  );
}

// --- Requests -------------------------------------------------------------------

function RequestFormPanel({ today, onDone }: { today: string; onDone: (r: PostRequest) => void }) {
  const [form, setForm] = useState<RequestForm>({ audience: 'both', format: 'any', language: 'English' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const set = (k: keyof RequestForm) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    const res = await createRequest(supabase, form, today);
    setSaving(false);
    if (res.error || !res.request) {
      setError(res.error ?? 'The request could not be saved.');
      return;
    }
    onDone(res.request);
  }

  return (
    <form onSubmit={submit} className={`${PANEL} grid gap-4 p-4 md:grid-cols-2`} aria-label="Request a post">
      <div className="md:col-span-2">
        <h2 className="text-lg font-semibold">Request a post</h2>
        <p className="text-sm text-white/50">
          The team reads new requests on a schedule, makes the post, and adds it to this page with its pictures. Only admins see
          requests.
        </p>
      </div>
      <label className="space-y-1 md:col-span-2">
        <span className="text-sm font-semibold">What should the post do? (required)</span>
        <textarea
          className={`${FIELD} min-h-[80px]`}
          value={form.direction ?? ''}
          onChange={set('direction')}
          placeholder="Get artists in Utah to sign up for walk-ins; show how the style filters work…"
          required
          maxLength={2000}
        />
      </label>
      <label className="space-y-1">
        <span className="text-sm font-semibold">Who is it for?</span>
        <select className={FIELD} value={form.audience} onChange={set('audience')}>
          {AUDIENCES.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1">
        <span className="text-sm font-semibold">Topic</span>
        <input className={FIELD} value={form.topic ?? ''} onChange={set('topic')} placeholder="Walk-ins, healing, a convention…" maxLength={200} />
      </label>
      <label className="space-y-1">
        <span className="text-sm font-semibold">Format</span>
        <select className={FIELD} value={form.format} onChange={set('format')}>
          {FORMATS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1">
        <span className="text-sm font-semibold">Wanted on</span>
        <input type="date" className={FIELD} value={form.wanted_date ?? ''} min={today} onChange={set('wanted_date')} />
      </label>
      <label className="space-y-1">
        <span className="text-sm font-semibold">Language</span>
        <select className={FIELD} value={form.language} onChange={set('language')}>
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <label className="space-y-1 md:col-span-2">
        <span className="text-sm font-semibold">Must include</span>
        <textarea className={FIELD} value={form.must_include ?? ''} onChange={set('must_include')} placeholder="Points, words or a feature the post has to show" maxLength={2000} />
      </label>
      <label className="space-y-1">
        <span className="text-sm font-semibold">Links (https://, one per line)</span>
        <textarea className={FIELD} value={form.links ?? ''} onChange={set('links')} maxLength={2000} />
      </label>
      <label className="space-y-1">
        <span className="text-sm font-semibold">Notes</span>
        <textarea className={FIELD} value={form.notes ?? ''} onChange={set('notes')} placeholder="Anything else the team should know" maxLength={2000} />
      </label>
      <div className="flex flex-wrap items-center gap-3 md:col-span-2">
        <button type="submit" className={BTN_GO} disabled={saving}>
          {saving ? 'Sending…' : 'Send request'}
        </button>
        {error && <span className="text-sm text-[#F48D17]">{error}</span>}
      </div>
    </form>
  );
}

function RequestList({ requests, posts }: { requests: PostRequest[]; posts: PlanPost[] }) {
  if (!requests.length) return null;
  const label = (v: string, list: Array<[string, string]>) => list.find(([k]) => k === v)?.[1] ?? v;
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-white/50">Requests</h2>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="text-white/40">
            <tr>
              <th className="px-3 py-2 font-semibold">Asked</th>
              <th className="px-3 py-2 font-semibold">What the post should do</th>
              <th className="px-3 py-2 font-semibold">For · format</th>
              <th className="px-3 py-2 font-semibold">Wanted on</th>
              <th className="px-3 py-2 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r) => {
              const post = r.post_n ? posts.find((p) => p.n === r.post_n) : null;
              return (
                <tr key={r.id} className="border-t border-white/10 align-top">
                  <td className="whitespace-nowrap px-3 py-2 text-white/60">{formatDay(dayOf(r.requested_at))}</td>
                  <td className="px-3 py-2">
                    <div className="whitespace-pre-wrap">{r.direction}</div>
                    {r.topic && <div className="text-white/50">Topic: {r.topic}</div>}
                    {r.must_include && <div className="whitespace-pre-wrap text-white/50">Must include: {r.must_include}</div>}
                    {r.links && <div className="break-all text-white/50">Links: {r.links}</div>}
                    {r.notes && <div className="whitespace-pre-wrap text-white/50">Notes: {r.notes}</div>}
                    {r.team_note && <div className="text-white/50">Team: {r.team_note}</div>}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-white/60">
                    {label(r.audience, AUDIENCES)} · {label(r.format, FORMATS)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-2 text-white/60">{r.wanted_date ? formatDay(r.wanted_date) : 'Any day'}</td>
                  <td className="whitespace-nowrap px-3 py-2">
                    <span className={`rounded px-1.5 text-xs font-semibold ${r.status === 'done' ? 'bg-white text-black' : r.status === 'new' ? WARM : COOL}`}>
                      {REQUEST_STATUS[r.status] ?? r.status}
                    </span>
                    {post && (
                      <a href={`#post-${post.n}`} className="ml-2 text-white underline">
                        Post {post.n}
                      </a>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// --- What to record ----------------------------------------------------------

function RecordList({ live }: { live: PlanPost[] }) {
  const rows = recordRows(live);
  const ready = live.filter((p) => !p.record.some((r) => !r.optional)).map((p) => Number(p.n));
  return (
    <section className="space-y-2">
      <h2 className="text-sm font-semibold text-white/50">What you record</h2>
      {ready.length > 0 && (
        <p className="text-sm text-white/60">
          Posts {ready.join(', ').replace(/, (\d+)$/, ' and $1')} need nothing from you: every picture is ready.
        </p>
      )}
      <div className={`${PANEL} divide-y divide-white/10`}>
        {rows.length === 0 && <p className="p-3 text-sm text-white/50">Nothing left to record.</p>}
        {rows.map(({ post, rec }, i) => (
          <div key={`${post.n}-${i}`} className="grid gap-2 p-3 sm:grid-cols-[110px_1fr_auto]">
            <div className="font-black uppercase">
              {formatDay(post.date, { day: 'numeric', month: 'short' })}
              <div className="text-xs font-normal normal-case text-white/50">
                Post {post.n} · {post.format}
              </div>
            </div>
            <div className="text-sm">
              <span className={`mr-2 rounded px-1.5 text-xs font-semibold ${rec.optional ? 'border border-white/25' : WARM}`}>
                {rec.optional ? 'Optional' : 'You record'}
              </span>
              <b>{rec.what}</b>
              <div className="text-white/50">
                {rec.len} · {rec.way}
              </div>
              <div>{rec.steps.join(' · ')}</div>
              {rec.note && <div className="text-white/50">{rec.note}</div>}
            </div>
            <a href={`#post-${post.n}`} className={`${BTN} self-start`}>
              Go to post
            </a>
          </div>
        ))}
      </div>
    </section>
  );
}

// --- One post ------------------------------------------------------------------

interface CardProps {
  post: PlanPost;
  today: string;
  urls: Record<string, string>;
  shots: Shots;
  setShots: (fn: (s: Shots) => Shots) => void;
  onTick: (p: PlanPost, posted: boolean) => void;
  fresh: () => Promise<Record<string, string>>;
  say: (m: string) => void;
}

function PostCard({ post, today, urls, shots, setShots, onTick, fresh, say }: CardProps) {
  const [k, label] = postState(post);
  const [ticking, setTicking] = useState(false);
  return (
    <article id={`post-${post.n}`} className={`${PANEL} scroll-mt-4 space-y-4 p-4 md:p-6 ${post.date === today ? 'border-white' : ''}`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="text-2xl font-black uppercase md:text-3xl">
            {formatDay(post.date)}
            {post.date === today ? ' · today' : ''}
          </div>
          <div className="text-sm text-white/50">Post {post.n}</div>
          <h2 className="mt-1 text-lg font-semibold md:text-xl">{post.title}</h2>
        </div>
        <div className="flex flex-col items-start gap-2">
          <span className={`rounded px-2 text-xs font-semibold ${STATE_BADGE[k]}`}>{label}</span>
          <div className="flex flex-wrap gap-1 text-xs text-white/50">
            {[post.format, post.aud, post.lang].filter(Boolean).map((m) => (
              <span key={m} className="rounded-full border border-white/15 px-2">
                {m}
              </span>
            ))}
          </div>
        </div>
      </div>
      {post.why && <p className="text-sm text-white/50">{post.why}</p>}

      <Kit post={post} src={post} items={post.items} urls={urls} shots={shots} setShots={setShots} fresh={fresh} say={say} />

      {post.reelPlan.length > 0 && (
        <div className="space-y-1">
          <div className="text-sm font-semibold">Reel plan, vertical</div>
          <div className="divide-y divide-white/10 rounded-xl border border-white/10 text-sm">
            {post.reelPlan.map(([t, who, , what], i) => (
              <div key={i} className="grid grid-cols-[70px_80px_1fr] gap-2 px-3 py-2">
                <span className="text-white/50">{t}</span>
                <span className={`self-start rounded px-1.5 text-xs font-semibold ${who === 'card' ? COOL : WARM}`}>
                  {who === 'card' ? 'Card here' : 'You film'}
                </span>
                <span>{what}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {post.record.length > 0 && (
        <div className="rounded-xl border border-white/20 p-3 text-sm">
          <div className="mb-1 font-semibold uppercase">You record for this post</div>
          <ul className="list-disc space-y-1 pl-5">
            {post.record.map((r, i) => (
              <li key={i}>
                <b>{r.what}</b>, {r.len}, {r.way}
                {r.optional ? ' (optional)' : ''}: {r.steps.join('; ')}.{r.note ? ` ${r.note}` : ''}
              </li>
            ))}
          </ul>
        </div>
      )}

      {post.notes.map((n, i) => (
        <p key={i} className="border-l-2 border-[#F48D17] pl-3 text-sm">
          {n}
        </p>
      ))}

      {post.alt && (
        <details className="rounded-xl border border-dashed border-white/15 p-3">
          <summary className="cursor-pointer text-sm font-semibold">
            Other version: {post.alt.title} ({post.alt.format})
          </summary>
          <p className="my-2 text-sm text-white/60">{post.alt.when} Until then, post the version above.</p>
          <Kit post={post} src={post.alt} items={post.altItems} urls={urls} shots={shots} setShots={setShots} fresh={fresh} say={say} />
        </details>
      )}

      <label className="flex min-h-[44px] cursor-pointer items-center gap-3 font-semibold">
        <input
          type="checkbox"
          className="h-5 w-5 accent-white"
          checked={Boolean(post.postedAt)}
          disabled={ticking}
          onChange={async (e) => {
            setTicking(true);
            await onTick(post, e.target.checked);
            setTicking(false);
          }}
        />
        {post.postedAt ? `Posted ${formatDay(dayOf(post.postedAt))}` : 'Posted'}
        <span className="text-sm font-normal text-white/40">Every admin sees this tick.</span>
      </label>
    </article>
  );
}

interface KitProps {
  post: PlanPost;
  src: { caption: string; tags: string; link: string; format?: string };
  items: PostItem[];
  urls: Record<string, string>;
  shots: Shots;
  setShots: (fn: (s: Shots) => Shots) => void;
  fresh: () => Promise<Record<string, string>>;
  say: (m: string) => void;
}

async function blobOf(url: string): Promise<Blob> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.blob();
}

function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

// Puts the admin's own screenshot into the phone frame on a screenshot slide,
// in this browser only (nothing is uploaded).
async function composite(base: Blob, item: PostItem, file: File): Promise<Blob> {
  const r = item.rect!;
  const [b, shot] = await Promise.all([createImageBitmap(base), createImageBitmap(file)]);
  try {
    const c = document.createElement('canvas');
    c.width = item.w;
    c.height = item.h;
    const x = c.getContext('2d')!;
    // Rounded rectangle by hand: older iPhones have no roundRect.
    const rounded = (rx: number, ry: number, w: number, h: number, rad: number) => {
      x.beginPath();
      x.moveTo(rx + rad, ry);
      x.arcTo(rx + w, ry, rx + w, ry + h, rad);
      x.arcTo(rx + w, ry + h, rx, ry + h, rad);
      x.arcTo(rx, ry + h, rx, ry, rad);
      x.arcTo(rx, ry, rx + w, ry, rad);
      x.closePath();
    };
    x.drawImage(b, 0, 0);
    x.save();
    rounded(r.x, r.y, r.w, r.h, r.r);
    x.clip();
    x.fillStyle = '#000000';
    x.fillRect(r.x, r.y, r.w, r.h);
    const scale = Math.max(r.w / shot.width, r.h / shot.height);
    x.drawImage(shot, r.x + (r.w - shot.width * scale) / 2, r.y, shot.width * scale, shot.height * scale);
    x.restore();
    // The phone's camera pill over the screenshot, as on the deck.
    x.fillStyle = '#000000';
    rounded(r.x + r.w / 2 - 56, r.y + 11, 112, 32, 16);
    x.fill();
    return await new Promise((res, rej) => c.toBlob((bl) => (bl ? res(bl) : rej(new Error('canvas'))), 'image/jpeg', 0.92));
  } finally {
    b.close();
    shot.close();
  }
}

function Kit({ post, src, items, urls, shots, setShots, fresh, say }: KitProps) {
  const [busy, setBusy] = useState('');
  const [ready, setReady] = useState<File[] | null>(null);
  const isReel = /Reel/.test(src.format ?? post.format);

  const jobs = (urls: Record<string, string>) => {
    const out: Array<{ name: string; get: () => Promise<Blob>; label: string }> = [];
    const skipped: string[] = [];
    const missing: string[] = [];
    for (const it of items) {
      const img = mediaPath(post, it, 'img');
      const shot = shots[it.file];
      if (it.kind === 'shot' && !shot) {
        skipped.push(it.label);
        continue;
      }
      if (shot) out.push({ name: fileName(post, it), label: it.label, get: async () => shot.blob });
      else if (img && urls[img]) out.push({ name: fileName(post, it), label: it.label, get: () => blobOf(urls[img]) });
      else missing.push(it.label);
      const vid = hasClip(it) ? mediaPath(post, it, 'vid') : null;
      if (vid && urls[vid]) out.push({ name: fileName(post, it, 'mp4'), label: `${it.label} clip`, get: () => blobOf(urls[vid]) });
      else if (vid) missing.push(`${it.label} clip`);
    }
    return { out, skipped, missing };
  };

  // Phones (touch screens that can share files) save through the share sheet,
  // which must open straight from a tap: the files are fetched first, then a
  // second button opens it. Computers download the files one by one.
  const sharesFiles = () =>
    typeof navigator.canShare === 'function' && typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;

  async function saveAll() {
    const { out, skipped, missing } = jobs(await fresh());
    const left = [
      skipped.length ? `Add your screenshot first: ${skipped.join(', ')}.` : '',
      missing.length ? `Not in storage yet: ${missing.join(', ')}.` : '',
    ].filter(Boolean).join(' ');
    if (!out.length) {
      say(left || 'Nothing to save yet');
      return;
    }
    setBusy('Getting the files…');
    try {
      const blobs = await Promise.all(out.map((j) => j.get()));
      const files = blobs.map((b, i) => new File([b], out[i].name, { type: b.type }));
      if (sharesFiles() && navigator.canShare({ files })) {
        setReady(files);
        say(left || `${files.length} files ready: press Save to Photos`);
      } else {
        for (let i = 0; i < files.length; i++) {
          setBusy(`Saving ${i + 1} of ${files.length}`);
          download(files[i], files[i].name);
          await new Promise((r) => setTimeout(r, 350));
        }
        say(left ? `Saved ${files.length}. ${left}` : `Saved all ${files.length} files`);
      }
    } catch {
      say('Could not get every file. Reload the page and try again.');
    } finally {
      setBusy('');
    }
  }

  async function shareReady() {
    if (!ready) return;
    try {
      await navigator.share({ files: ready });
      say(`Shared ${ready.length} files`);
      setReady(null);
    } catch {
      say('Share closed. Press Save to Photos to try again.');
    }
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold">
            {items.length} pictures{items.some(hasClip) ? ' and clips' : ''}
          </span>
          <span className="flex flex-wrap gap-1">
            {ready && (
              <button type="button" className={BTN_GO} onClick={shareReady}>
                Save to Photos ({ready.length})
              </button>
            )}
            <button type="button" className={BTN} onClick={saveAll} disabled={Boolean(busy)}>
              {busy || 'Save all'}
            </button>
          </span>
        </div>
        <div className="flex snap-x gap-3 overflow-x-auto pb-2">
          {items.map((it) => (
            <Figure key={it.file} post={post} item={it} urls={urls} shot={shots[it.file]} setShots={setShots} fresh={fresh} say={say} />
          ))}
        </div>
        <p className="text-xs text-white/40">Feed pictures are 1080×1350 (4:5). Story and reel pictures are 1080×1920 (9:16).</p>
      </div>
      <div className="space-y-4 text-sm">
        <ol className="list-decimal space-y-1 pl-5 text-white/80">
          {isReel ? (
            <>
              <li>Record your clips (listed below) and save the cards here.</li>
              <li>In Instagram, tap + then Reel, and add the clips and cards in the order of the plan.</li>
              <li>Set the cover from your camera roll: the &quot;Reel cover&quot; picture.</li>
              <li>Paste the caption. Share, then post the Story with a Link sticker.</li>
            </>
          ) : (
            <>
              <li>Save the pictures{items.length > 2 ? ', in order' : ''}.</li>
              <li>In Instagram, tap + then Post, and pick them in order. They are already 4:5: keep the full size.</li>
              <li>Paste the caption. Share, then post the Story picture with a Link sticker.</li>
            </>
          )}
        </ol>
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold">Caption with hashtags</span>
            <CopyButton text={fullCaption(src)} label="Copy caption" say={say} go />
          </div>
          <textarea readOnly className={`${FIELD} min-h-[180px]`} value={fullCaption(src)} aria-label={`Caption for post ${post.n}`} />
        </div>
        {src.tags && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">Hashtags</span>
            <code className="rounded bg-white/10 px-1">{src.tags}</code>
            <CopyButton text={src.tags} label="Copy" say={say} />
          </div>
        )}
        {src.link && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">Story link sticker</span>
            <code className="break-all rounded bg-white/10 px-1">{src.link}</code>
            <CopyButton text={src.link} label="Copy link" say={say} />
          </div>
        )}
      </div>
    </div>
  );
}

function Figure({
  post,
  item,
  urls,
  shot,
  setShots,
  fresh,
  say,
}: {
  post: PlanPost;
  item: PostItem;
  urls: Record<string, string>;
  shot?: { blob: Blob; url: string };
  setShots: (fn: (s: Shots) => Shots) => void;
  fresh: () => Promise<Record<string, string>>;
  say: (m: string) => void;
}) {
  const img = mediaPath(post, item, 'img');
  const vid = hasClip(item) ? mediaPath(post, item, 'vid') : null;
  const src = shot?.url ?? (img ? urls[img] : undefined);
  const tall = item.h > item.w;
  const isShot = item.kind === 'shot' && Boolean(item.rect);

  async function save(kind: 'img' | 'vid') {
    try {
      const u = await fresh();
      if (kind === 'img') {
        if (shot) download(shot.blob, fileName(post, item));
        else if (img && u[img]) download(await blobOf(u[img]), fileName(post, item));
        else throw new Error('missing');
      } else if (vid && u[vid]) download(await blobOf(u[vid]), fileName(post, item, 'mp4'));
      else throw new Error('missing');
      say('Saved');
    } catch {
      say('Could not save. Reload the page and try again.');
    }
  }

  return (
    <figure className={`m-0 flex shrink-0 snap-start flex-col gap-2 ${tall ? 'w-[170px]' : 'w-[230px]'}`}>
      <div className="relative overflow-hidden rounded-lg border border-white/10 bg-white/[0.04]" style={{ aspectRatio: `${item.w} / ${item.h}` }}>
        {isShot && (
          <span className={`absolute left-2 top-2 rounded px-1.5 text-xs font-semibold ${shot ? COOL : WARM}`}>
            {shot ? 'Your screenshot in' : 'Needs your screenshot'}
          </span>
        )}
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={item.label} width={item.w} height={item.h} loading="lazy" className="block h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center p-2 text-center text-xs text-white/40">Picture not in storage yet</div>
        )}
      </div>
      <figcaption className="text-sm font-semibold">{item.label}</figcaption>
      <div className="flex flex-wrap gap-1">
        {isShot && (
          <label className={`${BTN} relative cursor-pointer focus-within:ring-2 focus-within:ring-white`}>
            {shot ? 'Replace screenshot' : 'Add screenshot'}
            <input
              type="file"
              accept="image/*"
              className="absolute inset-0 cursor-pointer opacity-0"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                try {
                  const u = await fresh();
                  if (!img || !u[img]) throw new Error('missing');
                  const blob = await composite(await blobOf(u[img]), item, file);
                  if (shot) URL.revokeObjectURL(shot.url);
                  const url = URL.createObjectURL(blob);
                  setShots((s) => ({ ...s, [item.file]: { blob, url } }));
                  say('Screenshot added. Save the slide.');
                } catch {
                  say('That screenshot could not be added. Reload the page, or try a PNG or JPEG.');
                }
              }}
            />
          </label>
        )}
        <button
          type="button"
          className={BTN}
          onClick={() => save('img')}
          disabled={!src || (isShot && !shot)}
          title={isShot && !shot ? 'Add your screenshot first' : undefined}
        >
          Save
        </button>
        {vid && (
          <button type="button" className={BTN} onClick={() => save('vid')} disabled={!urls[vid]}>
            Save {item.secs ? `${item.secs} s ` : ''}clip
          </button>
        )}
      </div>
    </figure>
  );
}
