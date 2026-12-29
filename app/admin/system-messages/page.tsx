'use client';

// Important pop-ups for every user of the app, and the log of what was sent,
// when and by whom. Each person sees one until they press OK, and never again
// after that. Not direct messages.

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import AdminShell from '../../../components/admin/AdminShell';
import {
  BODY_MAX,
  TITLE_MAX,
  countAccounts,
  endSystemMessage,
  fetchSystemMessages,
  sendSystemMessage,
  type SystemMessage,
} from '../../../lib/admin/systemMessages';
import { supabase } from '../../../lib/supabase';

const FIELD =
  'mt-1 w-full rounded-lg border border-white/15 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-violet-400 focus:outline-none';
const PRIMARY =
  'rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-500 disabled:opacity-50';
const SECONDARY =
  'rounded-xl border border-white/15 px-4 py-2 text-sm text-white/60 transition-colors hover:border-white/30 hover:text-white disabled:opacity-50';

function when(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  });
}

export default function SystemMessagesPage() {
  return (
    <AdminShell active="system-messages" title="System Messages">
      <SystemMessages />
    </AdminShell>
  );
}

// Its own component, so nothing loads before the admin is signed in.
function SystemMessages() {
  const [messages, setMessages] = useState<SystemMessage[]>([]);
  const [accounts, setAccounts] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [stopping, setStopping] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [list, count] = await Promise.all([fetchSystemMessages(supabase), countAccounts(supabase)]);
    // A failed refresh keeps the list that is already on screen.
    if (!list.error) setMessages(list.messages);
    setLoadError(list.error);
    setAccounts(count);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const everyone = accounts === null ? 'every user' : `all ${accounts.toLocaleString()} users`;
  const ready = Boolean(title.trim() && body.trim());

  async function run(action: () => Promise<{ ok: boolean; error?: string }>, done: string): Promise<boolean> {
    setBusy(true);
    setError(null);
    setNotice(null);
    let ok = false;
    try {
      const result = await action();
      ok = result.ok;
      if (ok) setNotice(done);
      else setError(result.error ?? 'That did not work. Please try again.');
    } catch {
      setError('Could not confirm it went through. Check the log below before trying again.');
    }
    await load();
    setBusy(false);
    return ok;
  }

  function review(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (ready) setConfirming(true);
  }

  async function send() {
    const ok = await run(() => sendSystemMessage(supabase, title, body), 'Sent. People see it the next time they open the app.');
    setConfirming(false);
    if (ok) {
      setTitle('');
      setBody('');
    }
  }

  async function stop(message: SystemMessage) {
    await run(() => endSystemMessage(supabase, message.id), `“${message.title}” is stopped.`);
    setStopping(null);
  }

  if (loading) return <p className="text-white/40">Loading…</p>;

  return (
    <div className="max-w-5xl">
      <p className="mb-6 text-sm text-white/50">
        Send an important message to everyone. It opens as a pop-up in the app, not as a private message, and only OK
        closes it. Until someone presses
        OK it comes back each time they open the app; after that they never see it again. People need the app version
        that has System Messages, or the web app.
      </p>

      {loadError && (
        <p role="alert" className="mb-6 rounded-xl border border-white/30 px-4 py-3 text-sm text-white">
          ⚠ {loadError}
        </p>
      )}

      <div className="mb-4 grid gap-6 md:grid-cols-2">
        <form onSubmit={review} className="space-y-4">
          <label className="block text-xs text-white/50">
            Title
            <input
              value={title}
              maxLength={TITLE_MAX}
              disabled={confirming}
              onChange={(e) => setTitle(e.target.value)}
              className={FIELD}
            />
          </label>
          <label className="block text-xs text-white/50">
            Message
            <textarea
              value={body}
              maxLength={BODY_MAX}
              rows={8}
              disabled={confirming}
              onChange={(e) => setBody(e.target.value)}
              className={FIELD}
            />
            <span className="mt-1 block text-right text-white/30">
              {body.length} / {BODY_MAX}
            </span>
          </label>

          {confirming ? (
            <div role="group" aria-label="Confirm" className="rounded-xl border border-violet-600/30 bg-violet-600/10 p-4">
              <p className="mb-3 text-sm text-white">Send this to {everyone}? It can&apos;t be edited after it is sent.</p>
              <div className="flex flex-wrap gap-3">
                <button type="button" onClick={send} disabled={busy} className={PRIMARY}>
                  {busy ? 'Sending…' : `Send to ${everyone}`}
                </button>
                <button type="button" onClick={() => setConfirming(false)} disabled={busy} className={SECONDARY}>
                  Keep editing
                </button>
              </div>
            </div>
          ) : (
            <button type="submit" disabled={!ready || busy} className={PRIMARY}>
              Review and send
            </button>
          )}
        </form>

        <div>
          <p className="text-xs text-white/50">How it looks in the app</p>
          <div className="mt-1 flex min-h-[18rem] items-center justify-center rounded-xl border border-white/10 bg-black/60 p-6">
            <div className="w-full max-w-xs rounded-3xl bg-[#1A1A1A] p-6 shadow-2xl">
              <p className="break-words text-xl text-white">{title.trim() || 'Title'}</p>
              <p className="mt-4 max-h-60 overflow-y-auto whitespace-pre-wrap break-words text-sm leading-relaxed text-white">
                {body.trim() || 'Message'}
              </p>
              <p className="mt-5 text-right"><span className="inline-block rounded-full bg-[#4E4376] px-6 py-2 text-sm font-medium text-white">OK</span></p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 text-sm text-red-400">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mb-4 text-sm text-white/70">
          {notice}
        </p>
      )}

      <h2 className="mb-3 mt-10 text-sm font-semibold text-white">Log of messages sent</h2>
      {messages.length === 0 ? (
        <p className="text-sm text-white/40">Nothing sent yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/10">
          <table className="w-full min-w-[44rem] text-left text-sm">
            <thead className="border-b border-white/10 text-xs text-white/40">
              <tr>
                <th className="px-4 py-3 font-medium">Date and time</th>
                <th className="px-4 py-3 font-medium">Sent by</th>
                <th className="px-4 py-3 font-medium">Message</th>
                <th className="px-4 py-3 font-medium">Pressed OK</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {messages.map((m) => (
                <tr key={m.id} className="border-b border-white/10 align-top last:border-0">
                  <td className="whitespace-nowrap px-4 py-3 text-white/70">{when(m.created_at)}</td>
                  <td className="px-4 py-3 text-white/70">{m.sent_by_name}</td>
                  <td className="px-4 py-3">
                    <p className="break-words font-medium text-white">{m.title}</p>
                    <p className="mt-1 max-w-md whitespace-pre-wrap break-words text-white/60">{m.body}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-white/70">
                    {m.ok_count.toLocaleString()} of {m.audience_count.toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    {m.ended_at ? (
                      <span className="text-xs text-white/40">Stopped {when(m.ended_at)}</span>
                    ) : stopping === m.id ? (
                      <div className="space-y-2">
                        <p className="text-xs text-white/60">Stop showing it to everyone who hasn&apos;t pressed OK?</p>
                        <button type="button" onClick={() => stop(m)} disabled={busy} className={PRIMARY}>
                          Stop it
                        </button>
                        <button type="button" onClick={() => setStopping(null)} disabled={busy} className={SECONDARY}>
                          Keep showing
                        </button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => setStopping(m.id)} disabled={busy} className={`whitespace-nowrap ${SECONDARY}`}>
                        Stop showing
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
