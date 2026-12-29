'use client';

// Every major release people can see, with its own lines and an image to post
// on Instagram and in the app. Table: public.release_posts.

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import AdminShell from '../../../components/admin/AdminShell';
import PatchNotesModal from '../../../components/admin/PatchNotesModal';
import { supabase } from '../../../lib/supabase';
import {
  addRelease,
  downloadBlob,
  fetchReleases,
  noteLines,
  patchNotesFileName,
  sortReleases,
  suggestPhoto,
  type Release,
} from '../../../lib/admin/patchNotes';

const FIELD =
  'rounded-xl border border-white/15 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-violet-400 focus:outline-none';
const PRIMARY =
  'rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-500 disabled:opacity-50';
const SECONDARY =
  'rounded-xl border border-white/15 px-4 py-2 text-sm text-white/70 transition-colors hover:border-white/30 hover:text-white disabled:opacity-50';

/** A date column has no time zone, so it is read as local noon to keep the day. */
function dayLabel(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
}

function Status({ label, at }: { label: string; at: string | null }) {
  return (
    <span className={at ? 'text-emerald-400' : 'text-white/50'}>
      {label}: {at ? `sent ${new Date(at).toLocaleDateString()}` : 'not sent'}
    </span>
  );
}

function NewReleaseForm({ releases, onAdded }: { releases: Release[]; onAdded: (release: Release) => void }) {
  const [version, setVersion] = useState('');
  const [releasedOn, setReleasedOn] = useState('');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const result = await addRelease(supabase, { version, released_on: releasedOn, notes, photo: suggestPhoto(releases) });
    setBusy(false);
    setError(result.error);
    if (result.release) onAdded(result.release);
  }

  return (
    <form onSubmit={handleSubmit} className="mb-8 max-w-2xl space-y-4 rounded-2xl border border-white/8 bg-white/[0.02] p-5">
      <div className="flex flex-wrap gap-4">
        <label className="text-sm text-white/60">
          Version
          <input
            required
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            pattern="\s*\d+\.\d+\.\d+\s*"
            title="Three numbers, such as 1.0.20"
            placeholder="1.0.20"
            className={`${FIELD} mt-1 block w-32`}
          />
        </label>
        <label className="text-sm text-white/60">
          Live since (leave empty if still in review)
          <input
            type="date"
            value={releasedOn}
            onChange={(e) => setReleasedOn(e.target.value)}
            className={`${FIELD} mt-1 block [color-scheme:dark]`}
          />
        </label>
      </div>
      <label className="block text-sm text-white/60">
        What changed, one line each
        <textarea required rows={5} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${FIELD} mt-1 w-full`} />
      </label>
      <button type="submit" disabled={busy || noteLines(notes).length === 0} className={PRIMARY}>
        {busy ? 'Adding…' : 'Add release'}
      </button>
      {error && (
        <p role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}

export default function PatchNotesPage() {
  const [releases, setReleases] = useState<Release[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchReleases(supabase).then((result) => {
      if (!active) return;
      setReleases(result.releases);
      setError(result.error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleChange = useCallback((release: Release) => {
    setReleases((current) => sortReleases([...current.filter((r) => r.id !== release.id), release]));
  }, []);
  const handleClose = useCallback(() => setOpenId(null), []);

  async function handleDownload(release: Release) {
    if (!release.image_url) return;
    try {
      const res = await fetch(release.image_url);
      if (!res.ok) throw new Error();
      downloadBlob(await res.blob(), patchNotesFileName(release.version));
    } catch {
      setError('The image could not be downloaded.');
    }
  }

  const open = releases.find((r) => r.id === openId);

  return (
    <AdminShell active="patch-notes" title="Releases and Patch Notes">
      {loading ? (
        <p className="text-white/40">Loading…</p>
      ) : (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <p className="max-w-2xl text-sm text-white/50">
              Every major release, with an image and text ready for Instagram and the app. Nothing is posted until you press
              the button.
            </p>
            <button type="button" onClick={() => setAdding(!adding)} className={SECONDARY}>
              {adding ? 'Cancel' : 'New release'}
            </button>
          </div>

          {error && (
            <p role="alert" className="mb-6 rounded-xl border border-white/30 px-4 py-3 text-sm text-white">
              ⚠ {error}
            </p>
          )}

          {adding && (
            <NewReleaseForm
              releases={releases}
              onAdded={(release) => {
                handleChange(release);
                setAdding(false);
                setOpenId(release.id);
              }}
            />
          )}

          <ul className="space-y-4">
            {releases.map((r) => (
              <li key={r.id} className="flex flex-col gap-5 rounded-2xl border border-white/8 bg-white/[0.02] p-5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setOpenId(r.id)}
                  aria-label={`Open the image for ${r.version}`}
                  className="flex aspect-square w-full shrink-0 items-center justify-center self-start overflow-hidden rounded-xl border border-white/8 bg-white/[0.03] text-sm text-white/50 hover:border-white/30 sm:w-44"
                >
                  {r.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.image_url} alt={`Patch notes image for ${r.version}`} loading="lazy" className="h-full w-full object-cover" />
                  ) : (
                    'No image yet'
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <h2 className="text-base font-semibold text-white">TATULOGUE {r.version}</h2>
                  <p className={`text-sm ${r.released_on ? 'text-white/50' : 'text-amber-300'}`}>
                    {r.released_on ? dayLabel(r.released_on) : 'Not live on both stores yet'}
                  </p>
                  <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-white/80">
                    {noteLines(r.notes).map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                    <Status label="Instagram" at={r.instagram_sent_at} />
                    <Status label="App" at={r.app_posted_at} />
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button type="button" onClick={() => setOpenId(r.id)} className={PRIMARY}>
                      {r.image_url ? 'Post' : 'Make image'}
                    </button>
                    {r.image_url && (
                      <button type="button" onClick={() => handleDownload(r)} className={SECONDARY}>
                        Download
                      </button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {releases.length === 0 && !error && <p className="py-20 text-center text-sm text-white/40">No releases yet.</p>}

          {open && <PatchNotesModal key={open.id} release={open} onChange={handleChange} onClose={handleClose} />}
        </>
      )}
    </AdminShell>
  );
}
