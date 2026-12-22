'use client';

// Instagram usernames that may not sign up. The database does the blocking
// (supabase/migrations/20261222030000_blocked_instagram_usernames.sql); this
// page only keeps the list.

import { useEffect, useState, type FormEvent } from 'react';
import AdminShell from '../../../components/admin/AdminShell';
import { supabase } from '../../../lib/supabase';
import {
  addBlockedInstagram,
  cleanUsername,
  fetchBlockedInstagram,
  removeBlockedInstagram,
  type BlockedInstagram,
} from '../../../lib/admin/blockedInstagram';
import { instagramLink } from '../../../lib/admin/instagramArtists';

const FIELD =
  'w-full max-w-xs rounded-xl border border-white/15 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-violet-400 focus:outline-none';
const QUIET_BUTTON = 'rounded-lg px-2 py-1 text-xs text-white/50 hover:bg-white/[0.06] hover:text-white disabled:opacity-60';

export default function BlockedInstagramPage() {
  const [rows, setRows] = useState<BlockedInstagram[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [username, setUsername] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [confirming, setConfirming] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchBlockedInstagram(supabase).then(({ rows: data, error }) => {
      if (!active) return;
      setRows(data);
      setLoadError(error);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleAdd(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const { row, error } = await addBlockedInstagram(supabase, username);
    setBusy(false);
    if (!row) {
      setMessage(error);
      return;
    }
    setRows((current) => [row, ...current]);
    setUsername('');
    setMessage(`@${row.username} is blocked.`);
  }

  async function handleRemove(row: BlockedInstagram) {
    setBusy(true);
    setMessage(null);
    const { error } = await removeBlockedInstagram(supabase, row.id);
    setBusy(false);
    setConfirming(null);
    if (error) {
      setMessage(error);
      return;
    }
    setRows((current) => current.filter((r) => r.id !== row.id));
    setMessage(`@${row.username} can sign up again.`);
  }

  const query = cleanUsername(search);
  const shown = rows.filter((r) => r.username.includes(query));

  return (
    <AdminShell active="blocked-instagram" title="Blocked Instagram">
      {loading ? (
        <p className="text-white/40">Loading…</p>
      ) : (
        <>
          <p className="mb-6 max-w-3xl text-sm text-white/50">
            Nobody can sign up with an Instagram username on this list, either as their Instagram handle or as their
            Tatulogue username. Accounts that already exist are not affected.
          </p>

          {loadError && (
            <p role="alert" className="mb-6 rounded-xl border border-white/30 px-4 py-3 text-sm text-white">
              ⚠ {loadError}
            </p>
          )}

          <form onSubmit={handleAdd} className="mb-3 flex flex-wrap items-center gap-3">
            <input
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="@username or profile link"
              aria-label="Instagram username to block"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className={FIELD}
            />
            <button
              type="submit"
              disabled={busy}
              className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-violet-500 disabled:opacity-60"
            >
              Add
            </button>
          </form>
          <p role="status" className="mb-6 min-h-[1.25rem] text-sm text-white/70">
            {message}
          </p>

          {rows.length === 0 ? (
            !loadError && <p className="py-20 text-center text-sm text-white/40">No Instagram usernames are blocked yet.</p>
          ) : (
            <>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search blocked usernames…"
                aria-label="Search blocked usernames"
                className={`${FIELD} mb-4`}
              />
              <div className="max-w-3xl overflow-x-auto rounded-xl border border-white/8">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-white/8 text-xs uppercase tracking-wider text-white/40">
                      <th className="px-4 py-3 font-semibold">Instagram username</th>
                      <th className="px-4 py-3 font-semibold">Added</th>
                      <th className="px-4 py-3">
                        <span className="sr-only">Remove</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((r) => (
                      <tr key={r.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                        <td className="px-4 py-3">
                          <a
                            href={instagramLink(r.username)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="break-all font-medium text-white underline-offset-2 hover:underline"
                          >
                            @{r.username}
                          </a>
                        </td>
                        <td className="px-4 py-3 text-white/40">{new Date(r.created_at).toLocaleDateString()}</td>
                        <td className="px-4 py-3 text-right">
                          {confirming === r.id ? (
                            <>
                              <button type="button" disabled={busy} onClick={() => handleRemove(r)} className={`${QUIET_BUTTON} text-white`}>
                                Yes, unblock
                              </button>
                              <button type="button" disabled={busy} onClick={() => setConfirming(null)} className={QUIET_BUTTON}>
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirming(r.id)}
                              aria-label={`Remove @${r.username}`}
                              className={QUIET_BUTTON}
                            >
                              Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {shown.length === 0 && <p className="py-10 text-center text-sm text-white/40">No blocked username matches.</p>}
              </div>
            </>
          )}
        </>
      )}
    </AdminShell>
  );
}
