'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { supabase } from '../../lib/supabase';
import {
  PHOTOS,
  buildCaption,
  downloadBlob,
  findPhoto,
  noteLines,
  patchNotesFileName,
  postReleaseToApp,
  saveReleaseImage,
  updateRelease,
  type Release,
} from '../../lib/admin/patchNotes';
import { renderPatchNotesImage } from '../../lib/admin/patchNotesImage';

interface PatchNotesModalProps {
  release: Release;
  onChange: (release: Release) => void;
  onClose: () => void;
}

type View = 'post' | 'image' | 'details';

const PRIMARY =
  'rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-500 disabled:opacity-50';
const SECONDARY =
  'rounded-xl border border-white/15 px-4 py-2 text-sm text-white/70 transition-colors hover:border-white/30 hover:text-white disabled:opacity-50';
const FIELD =
  'mt-1 rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none';

export default function PatchNotesModal({ release, onChange, onClose }: PatchNotesModalProps) {
  const [view, setView] = useState<View>(release.image_url ? 'post' : 'image');
  // A photo from someone's device is an object URL and has no library id.
  const [photoId, setPhotoId] = useState<string | null>(findPhoto(release.photo)?.id ?? PHOTOS[0].id);
  const [ownPhoto, setOwnPhoto] = useState<string | null>(null);
  const [position, setPosition] = useState(0.5);
  const [preview, setPreview] = useState<{ blob: Blob; url: string } | null>(null);
  const [saved, setSaved] = useState<Blob | null>(null);
  const [caption, setCaption] = useState(() => buildCaption(release));
  const [notes, setNotes] = useState(release.notes);
  const [releasedOn, setReleasedOn] = useState(release.released_on ?? '');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const drawing = useRef(0);

  const picked = ownPhoto ? null : findPhoto(photoId);
  const source = ownPhoto ?? picked?.src ?? null;

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !busy) onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, busy]);

  // Redraw whenever the photo or its position changes; only the latest one counts.
  useEffect(() => {
    if (view !== 'image' || !source) return;
    const turn = ++drawing.current;
    setPreview(null);
    renderPatchNotesImage(source, position)
      .then((blob) => {
        if (turn !== drawing.current) return;
        setError(null);
        setPreview({ blob, url: URL.createObjectURL(blob) });
      })
      .catch((err: Error) => turn === drawing.current && setError(err.message));
  }, [view, source, position]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  // Fetched ahead of time: phones only open the share sheet straight from a tap.
  useEffect(() => {
    if (!release.image_url) return;
    let active = true;
    setSaved(null);
    fetch(release.image_url)
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error())))
      .then((blob) => active && setSaved(blob))
      .catch(() => active && setError('The saved image could not be loaded.'));
    return () => {
      active = false;
    };
  }, [release.image_url]);

  async function run(action: () => Promise<{ release: Release | null; error: string | null }>) {
    setBusy(true);
    setError(null);
    setNote(null);
    const result = await action();
    setBusy(false);
    setError(result.error);
    if (result.release) onChange(result.release);
    return result.release;
  }

  function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) setOwnPhoto(URL.createObjectURL(file));
    e.target.value = '';
  }

  async function handleSaveImage() {
    if (!preview) return;
    const updated = await run(() => saveReleaseImage(supabase, release, preview.blob, picked?.id ?? null));
    if (updated) setView('post');
  }

  async function handleSaveDetails() {
    const changes = { notes: noteLines(notes).join('\n'), released_on: releasedOn || null };
    const updated = await run(() => updateRelease(supabase, release.id, changes));
    if (!updated) return;
    setNotes(updated.notes);
    setCaption(buildCaption(updated));
    setView(updated.image_url ? 'post' : 'image');
  }

  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(caption);
      return true;
    } catch {
      return false;
    }
  }

  async function handleInstagram() {
    if (!saved) return;
    setError(null);
    const fileName = patchNotesFileName(release.version);
    const file = new File([saved], fileName, { type: 'image/jpeg' });
    const copying = copyCaption();
    const onPhone = window.matchMedia('(pointer: coarse)').matches;

    if (onPhone && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        setNote(
          `If you chose Instagram, finish the post there.${(await copying) ? ' The text is copied, so paste it in.' : ''} Then press Mark as sent.`
        );
      } catch {
        setNote(null); // closed without sharing
      }
      return;
    }

    window.open('https://www.instagram.com/', '_blank', 'noopener');
    downloadBlob(saved, fileName);
    setNote(
      `The image is in your downloads${(await copying) ? ' and the text is copied' : ''}. In Instagram, press Create, choose the image and paste the text. Then press Mark as sent.`
    );
  }

  async function handleApp() {
    const updated = await run(() => postReleaseToApp(supabase, release.id, caption));
    setConfirming(false);
    if (updated) setNote('It is live in the app, from the TATULOGUE account.');
  }

  const shown = view === 'image' ? preview?.url : release.image_url;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Patch notes for ${release.version}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="my-4 w-full max-w-4xl rounded-2xl border border-white/8 bg-[#0c0c14] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-base font-semibold text-white">Patch notes: TATULOGUE {release.version}</h2>
          <button type="button" disabled={busy} onClick={onClose} className="text-sm text-white/60 hover:text-white">
            Close
          </button>
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
          <div className="flex aspect-square w-full items-center justify-center self-start overflow-hidden rounded-xl border border-white/8 bg-white/[0.03] text-sm text-white/60">
            {shown ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shown} alt={`Patch notes image for ${release.version}`} className="h-full w-full object-cover" />
            ) : (
              <span>{view === 'image' ? 'Making the image…' : 'No image yet'}</span>
            )}
          </div>

          {view === 'image' && (
            <div className="space-y-4">
              <p className="text-sm font-medium text-white">Person on the image</p>
              <div className="grid max-h-72 grid-cols-4 gap-2 overflow-y-auto p-0.5">
                {PHOTOS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setOwnPhoto(null);
                      setPhotoId(p.id);
                      setPosition(0.5);
                    }}
                    aria-pressed={picked?.id === p.id}
                    aria-label={p.who}
                    title={p.who}
                    className={`aspect-square overflow-hidden rounded-lg border-2 ${
                      picked?.id === p.id ? 'border-violet-400' : 'border-transparent hover:border-white/30'
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.src} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
              {picked && (
                <p className="text-xs text-white/50">
                  Real photo by{' '}
                  <a href={picked.page} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">
                    {picked.photographer} on Pexels
                  </a>
                  , free for commercial use.
                </p>
              )}
              <label className="inline-block cursor-pointer text-xs text-violet-300 underline decoration-violet-300/30 focus-within:outline focus-within:outline-violet-400 hover:text-violet-200">
                Use a photo from this device
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFile} className="sr-only" />
              </label>
              {ownPhoto && (
                <label className="flex items-center gap-3 text-xs text-white/60">
                  <span className="shrink-0">Move the photo</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={position}
                    onChange={(e) => setPosition(Number(e.target.value))}
                    className="w-full accent-violet-500"
                  />
                </label>
              )}
              <div className="flex flex-wrap gap-3">
                <button type="button" disabled={!preview || busy} onClick={handleSaveImage} className={PRIMARY}>
                  {busy ? 'Saving…' : 'Save image'}
                </button>
                {release.image_url && (
                  <button type="button" disabled={busy} onClick={() => setView('post')} className={SECONDARY}>
                    Cancel
                  </button>
                )}
              </div>
            </div>
          )}

          {view === 'details' && (
            <div className="space-y-4">
              <label className="block text-sm text-white/60">
                Live since (leave empty if a store is still reviewing it)
                <input
                  type="date"
                  value={releasedOn}
                  onChange={(e) => setReleasedOn(e.target.value)}
                  className={`${FIELD} block [color-scheme:dark]`}
                />
              </label>
              <label className="block text-sm text-white/60">
                What changed, one line each
                <textarea rows={10} value={notes} onChange={(e) => setNotes(e.target.value)} className={`${FIELD} w-full`} />
              </label>
              <div className="flex flex-wrap gap-3">
                <button type="button" disabled={busy || noteLines(notes).length === 0} onClick={handleSaveDetails} className={PRIMARY}>
                  {busy ? 'Saving…' : 'Save'}
                </button>
                <button type="button" disabled={busy} onClick={() => setView(release.image_url ? 'post' : 'image')} className={SECONDARY}>
                  Cancel
                </button>
              </div>
            </div>
          )}

          {view === 'post' && (
            <div className="space-y-4">
              {!release.released_on && (
                <p className="text-sm text-amber-300">
                  This version is not live on both stores yet, so people may not be able to update. Set the date under Edit
                  notes once it is.
                </p>
              )}
              <label className="block text-sm text-white/60">
                Text
                <textarea value={caption} onChange={(e) => setCaption(e.target.value)} rows={12} className={`${FIELD} w-full`} />
              </label>

              <div>
                <p className={`mb-2 text-sm ${release.instagram_sent_at ? 'text-emerald-400' : 'text-white/60'}`}>
                  Instagram:{' '}
                  {release.instagram_sent_at ? `sent ${new Date(release.instagram_sent_at).toLocaleDateString()}` : 'not sent'}
                </p>
                <div className="flex flex-wrap gap-3">
                  <button type="button" disabled={!saved || busy} onClick={handleInstagram} className={PRIMARY}>
                    Post to Instagram
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      run(() =>
                        updateRelease(supabase, release.id, {
                          instagram_sent_at: release.instagram_sent_at ? null : new Date().toISOString(),
                        })
                      )
                    }
                    className={SECONDARY}
                  >
                    {release.instagram_sent_at ? 'Mark as not sent' : 'Mark as sent'}
                  </button>
                </div>
              </div>

              <div>
                <p className={`mb-2 text-sm ${release.app_posted_at ? 'text-emerald-400' : 'text-white/60'}`}>
                  App: {release.app_posted_at ? `sent ${new Date(release.app_posted_at).toLocaleDateString()}` : 'not sent'}
                </p>
                {confirming ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-sm text-white">Post this to everyone in the app?</span>
                    <button type="button" disabled={busy} onClick={handleApp} className={PRIMARY}>
                      {busy ? 'Posting…' : 'Yes, post it'}
                    </button>
                    <button type="button" disabled={busy} onClick={() => setConfirming(false)} className={SECONDARY}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button type="button" disabled={busy || !caption.trim()} onClick={() => setConfirming(true)} className={PRIMARY}>
                    {release.app_posted_at ? 'Post on the app again' : 'Post on the app'}
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-3 border-t border-white/8 pt-4">
                <button
                  type="button"
                  onClick={async () => setNote((await copyCaption()) ? 'The text is copied.' : 'The text could not be copied. Select it and copy it.')}
                  className={SECONDARY}
                >
                  Copy text
                </button>
                <button
                  type="button"
                  disabled={!saved}
                  onClick={() => saved && downloadBlob(saved, patchNotesFileName(release.version))}
                  className={SECONDARY}
                >
                  Download image
                </button>
                <button type="button" disabled={busy} onClick={() => setView('image')} className={SECONDARY}>
                  Change image
                </button>
                <button type="button" disabled={busy} onClick={() => setView('details')} className={SECONDARY}>
                  Edit notes
                </button>
              </div>
            </div>
          )}
        </div>
        {note && (
          <p role="status" className="mt-4 text-sm text-white/70">
            {note}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-4 text-sm text-red-400">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
