'use client';

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { supabase } from '../../lib/supabase';
import {
  buildCaption,
  downloadFindMeBlob,
  fetchInstagramHandle,
  fetchTattooChoices,
  saveFindMeImage,
  setInstagramSent,
} from '../../lib/admin/findMe';
import { renderFindMeImage } from '../../lib/admin/findMeImage';
import type { AdminUser, FindMeRow } from '../../lib/admin/types';

interface FindMeModalProps {
  user: AdminUser;
  row: FindMeRow;
  onChange: (row: FindMeRow) => void;
  onClose: () => void;
}

const PRIMARY =
  'rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-500 disabled:opacity-50';
const SECONDARY =
  'rounded-xl border border-white/15 px-4 py-2 text-sm text-white/70 transition-colors hover:border-white/30 hover:text-white disabled:opacity-50';

function FilePick({ label, onPick }: { label: string; onPick: (url: string) => void }) {
  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) onPick(URL.createObjectURL(file));
    e.target.value = '';
  }
  return (
    <label className="inline-block cursor-pointer text-xs text-violet-300 underline decoration-violet-300/30 focus-within:outline focus-within:outline-violet-400 hover:text-violet-200">
      {label}
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleChange} className="sr-only" />
    </label>
  );
}

function PositionSlider({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex items-center gap-3 text-xs text-white/60">
      <span className="w-28 shrink-0">{label}</span>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-violet-500"
      />
    </label>
  );
}

export default function FindMeModal({ user, row, onChange, onClose }: FindMeModalProps) {
  const username = user.username ?? '';
  const [editing, setEditing] = useState(!row.image_url);
  const [tattoos, setTattoos] = useState<string[] | null>(null);
  const [tattoo, setTattoo] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(row.needs_photo ? null : user.avatar);
  const [tattooPosition, setTattooPosition] = useState(0.5);
  const [photoPosition, setPhotoPosition] = useState(0.5);
  const [preview, setPreview] = useState<{ blob: Blob; url: string } | null>(null);
  const [saved, setSaved] = useState<Blob | null>(null);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const drawing = useRef(0);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  useEffect(() => {
    let active = true;
    fetchTattooChoices(supabase, user.id)
      .then((urls) => {
        if (!active) return;
        setTattoos(urls);
        setTattoo((current) => current ?? urls[0] ?? null);
      })
      .catch(() => active && setError('Their posts could not be loaded.'));
    fetchInstagramHandle(supabase, user.id).then(
      (handle) => active && setCaption(buildCaption(username, handle))
    );
    return () => {
      active = false;
    };
  }, [user.id, username]);

  // Redraw whenever a picture or position changes; only the latest one counts.
  useEffect(() => {
    if (!editing || !tattoo || !photo) return;
    const turn = ++drawing.current;
    setPreview(null);
    renderFindMeImage({ username, tattoo, photo, tattooPosition, photoPosition })
      .then((blob) => {
        if (turn !== drawing.current) return;
        setError(null);
        setPreview({ blob, url: URL.createObjectURL(blob) });
      })
      .catch((err: Error) => turn === drawing.current && setError(err.message));
  }, [editing, username, tattoo, photo, tattooPosition, photoPosition]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  // Fetched ahead of time: phones only open the share sheet straight from a tap.
  useEffect(() => {
    if (!row.image_url) return;
    let active = true;
    setSaved(null);
    fetch(row.image_url)
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error())))
      .then((blob) => active && setSaved(blob))
      .catch(() => active && setError('The saved image could not be loaded.'));
    return () => {
      active = false;
    };
  }, [row.image_url]);

  const handleSave = useCallback(async () => {
    if (!preview) return;
    if (row.instagram_sent_at && !window.confirm('This one is marked as sent. Replace it and mark it as not sent?')) return;
    setBusy(true);
    setError(null);
    const result = await saveFindMeImage(supabase, user.id, preview.blob);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onChange(result.row);
    setEditing(false);
  }, [preview, row.instagram_sent_at, user.id, onChange]);

  async function handlePost() {
    if (!saved) return;
    setError(null);
    const file = new File([saved], `find-me-${username}.jpg`, { type: 'image/jpeg' });
    const copied = navigator.clipboard?.writeText(caption).then(() => true, () => false) ?? Promise.resolve(false);
    const onPhone = window.matchMedia('(pointer: coarse)').matches;

    if (onPhone && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        setNote(`If you chose Instagram, finish the post there.${(await copied) ? ' The caption is copied, so paste it in.' : ''}`);
      } catch {
        setNote(null); // closed without sharing
      }
      return;
    }

    window.open('https://www.instagram.com/', '_blank', 'noopener');
    downloadFindMeBlob(saved, username);
    setNote(
      `The image is in your downloads${(await copied) ? ' and the caption is copied' : ''}. In Instagram, press Create, choose the image and paste the caption.`
    );
  }

  async function handleSent(sent: boolean) {
    setBusy(true);
    setError(null);
    const result = await setInstagramSent(supabase, user.id, sent);
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setNote(null);
    onChange({ ...row, instagram_sent_at: result.instagram_sent_at });
  }

  const missing = !photo
    ? 'TATULOGUE has no photo of this artist. Add one to make the image.'
    : tattoos !== null && !tattoo
      ? 'This artist has not posted a tattoo picture. Add one to make the image.'
      : null;
  const shown = editing ? preview?.url : row.image_url;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Find me image for @${username}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="my-4 w-full max-w-4xl rounded-2xl border border-white/8 bg-[#0c0c14] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-base font-semibold text-white">Find me on TATULOGUE: @{username}</h2>
          <button type="button" onClick={onClose} className="text-sm text-white/60 hover:text-white">
            Close
          </button>
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <div className="flex aspect-[4/5] w-full items-center justify-center overflow-hidden rounded-xl border border-white/8 bg-white/[0.03] text-center text-sm text-white/60">
            {shown ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={shown} alt={`Find me on TATULOGUE image for @${username}`} className="h-full w-full object-contain" />
            ) : (
              <span className="px-6">{missing ?? 'Making the image…'}</span>
            )}
          </div>

          {editing ? (
            <div className="space-y-5">
              <div>
                <p className="mb-2 text-sm font-medium text-white">Tattoo</p>
                <div className="grid max-h-56 grid-cols-5 gap-2 overflow-y-auto p-0.5 sm:grid-cols-6">
                  {(tattoos ?? []).map((url, i) => (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setTattoo(url)}
                      aria-pressed={tattoo === url}
                      aria-label={`Use tattoo ${i + 1}`}
                      className={`aspect-square overflow-hidden rounded-lg border-2 ${
                        tattoo === url ? 'border-violet-400' : 'border-transparent hover:border-white/30'
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
                <div className="mt-2">
                  <FilePick label="Use a tattoo picture from this device" onPick={setTattoo} />
                </div>
              </div>
              <div>
                <p className="mb-2 text-sm font-medium text-white">Photo of the artist</p>
                {photo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo} alt="" className="mb-2 h-16 w-16 rounded-lg object-cover" />
                )}
                <FilePick label="Use a photo from this device" onPick={setPhoto} />
              </div>
              <div className="space-y-2">
                <PositionSlider label="Move the tattoo" value={tattooPosition} onChange={setTattooPosition} />
                <PositionSlider label="Move the photo" value={photoPosition} onChange={setPhotoPosition} />
              </div>
              <div className="flex flex-wrap gap-3">
                <button type="button" disabled={!preview || busy} onClick={handleSave} className={PRIMARY}>
                  {busy ? 'Saving…' : 'Save image'}
                </button>
                {row.image_url && (
                  <button type="button" disabled={busy} onClick={() => setEditing(false)} className={SECONDARY}>
                    Cancel
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <p className={`text-sm font-medium ${row.instagram_sent_at ? 'text-emerald-400' : 'text-amber-300'}`}>
                {row.instagram_sent_at
                  ? `Sent to Instagram ${new Date(row.instagram_sent_at).toLocaleDateString()}`
                  : 'Not sent to Instagram yet'}
              </p>
              <label className="block text-sm text-white/60">
                Caption
                <textarea
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  rows={6}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
                />
              </label>
              <div className="flex flex-wrap gap-3">
                <button type="button" disabled={!saved || busy} onClick={handlePost} className={PRIMARY}>
                  Post to Instagram
                </button>
                <button
                  type="button"
                  disabled={!saved}
                  onClick={() => saved && downloadFindMeBlob(saved, username)}
                  className={SECONDARY}
                >
                  Download
                </button>
                <button type="button" disabled={busy} onClick={() => handleSent(!row.instagram_sent_at)} className={SECONDARY}>
                  {row.instagram_sent_at ? 'Mark as not sent' : 'Mark as sent'}
                </button>
                <button type="button" disabled={busy} onClick={() => setEditing(true)} className={SECONDARY}>
                  Change image
                </button>
              </div>
              {note && (
                <p role="status" className="text-sm text-white/70">
                  {note} Then press Mark as sent.
                </p>
              )}
            </div>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-4 text-sm text-red-400">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
