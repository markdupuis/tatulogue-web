'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import AdminShell from '../../../components/admin/AdminShell';
import FindMeModal from '../../../components/admin/FindMeModal';
import SortableHeader from '../../../components/admin/SortableHeader';
import TableFilterButton from '../../../components/admin/TableFilterButton';
import {
  AFFILIATE_CONFIRMED_HINT,
  AFFILIATE_CONFIRMED_LABEL,
  AFFILIATE_MANUAL_HINT,
  AFFILIATE_MANUAL_LABEL,
  AFFILIATE_UNVERIFIED_HINT,
  AFFILIATE_UNVERIFIED_LABEL,
  USERS_AFFILIATE_PARAM,
  USERS_UNVERIFIED_PARAM_VALUE,
  USERS_VERIFIED_PARAM,
} from '../../../lib/admin/affiliate-labels';
import { appProfileUrl } from '../../../lib/admin/app-links';
import {
  buildCrmContactFromUser,
  createCrmContact,
  findCrmContactForUser,
  getCurrentAdminId,
} from '../../../lib/admin/crm';
import {
  clearManualAffiliate,
  fetchAffiliateOptions,
  fetchUsers,
  sendPasswordReset,
  setManualAffiliate,
  setUserBanned,
} from '../../../lib/admin/queries';
import { FIND_ME_STATUS, downloadFindMeImage, findMeStatus } from '../../../lib/admin/findMe';
import type { FilterRule, TableColumn } from '../../../lib/admin/table-controls';
import type { AdminUser, AffiliateOption, FindMeRow } from '../../../lib/admin/types';
import { useTableControls } from '../../../lib/admin/useTableControls';

type ResetStatus = 'idle' | 'sending' | 'sent' | 'error';
type AffiliateSaveStatus = 'idle' | 'saving' | 'error';
type BanStatus = 'saving' | { error: string };
type CrmAddStatus = 'adding' | 'added' | 'exists' | 'error';

const TYPE_CHIP_COLORS: Record<string, string> = {
  admin: 'text-violet-400',
  artist: 'text-orange-300',
};

const DEFAULT_TYPE_COLOR = 'text-white/40';

const AFFILIATE_COLUMN_KEY = 'affiliate_code';
const AFFILIATE_CHECK_COLUMN_KEY = 'affiliate_check';

function getAffiliateCheck(user: AdminUser): string | null {
  if (!user.affiliate_code) return null;
  if (user.affiliate_source === 'manual') return AFFILIATE_MANUAL_LABEL;
  return user.affiliate_confirmed ? AFFILIATE_CONFIRMED_LABEL : AFFILIATE_UNVERIFIED_LABEL;
}

function getBanLabel(user: AdminUser): string | null {
  if (user.banned === null) return null;
  return user.banned ? 'Banned' : 'Active';
}

// Lets the Affiliates page deep-link here (?affiliate=<code>&verified=no) by
// pre-filling the same filter rules an admin could add by hand.
function readAffiliateRulesFromUrl(): FilterRule[] {
  const params = new URLSearchParams(window.location.search);
  const code = params.get(USERS_AFFILIATE_PARAM);
  if (!code) return [];
  const rules: FilterRule[] = [
    { id: crypto.randomUUID(), columnKey: AFFILIATE_COLUMN_KEY, operator: 'equals', value: code },
  ];
  if (params.get(USERS_VERIFIED_PARAM) === USERS_UNVERIFIED_PARAM_VALUE) {
    rules.push({
      id: crypto.randomUUID(),
      columnKey: AFFILIATE_CHECK_COLUMN_KEY,
      operator: 'equals',
      value: AFFILIATE_UNVERIFIED_LABEL,
    });
  }
  return rules;
}

const USER_COLUMNS: TableColumn<AdminUser>[] = [
  { key: 'username', label: 'Username', kind: 'text', getValue: (u) => u.username },
  { key: 'full_name', label: 'Name', kind: 'text', getValue: (u) => u.full_name },
  { key: 'email', label: 'Email', kind: 'text', getValue: (u) => u.email },
  { key: 'user_type', label: 'Type', kind: 'choice', getValue: (u) => u.user_type },
  { key: AFFILIATE_COLUMN_KEY, label: 'Affiliate', kind: 'choice', getValue: (u) => u.affiliate_code },
  { key: AFFILIATE_CHECK_COLUMN_KEY, label: 'Affiliate code check', kind: 'choice', getValue: getAffiliateCheck },
  { key: 'banned', label: 'Status', kind: 'choice', getValue: getBanLabel },
  { key: 'find_me', label: 'Find me image', kind: 'choice', getValue: findMeStatus },
  { key: 'post_count', label: 'Posts', kind: 'number', getValue: (u) => u.post_count },
  { key: 'created_at', label: 'Joined', kind: 'date', getValue: (u) => u.created_at },
];

const TH_CLASS = 'px-4 py-3 font-medium';

function typeColor(userType: string): string {
  return TYPE_CHIP_COLORS[userType] ?? DEFAULT_TYPE_COLOR;
}

function initial(user: AdminUser): string {
  const source = user.username || user.full_name || '?';
  return source.charAt(0).toUpperCase();
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function Avatar({ user }: { user: AdminUser }) {
  if (user.avatar) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.avatar}
        alt=""
        className="h-8 w-8 rounded-full object-cover"
      />
    );
  }
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-600 text-xs font-semibold text-white">
      {initial(user)}
    </div>
  );
}

function CrmAddControl({ status, onAdd }: { status: CrmAddStatus | undefined; onAdd: () => void }) {
  if (status === 'added' || status === 'exists') {
    return (
      <span className={`text-xs ${status === 'added' ? 'text-emerald-400' : 'text-amber-300'}`}>
        {status === 'added' ? 'Added to CRM. ' : 'Already in CRM. '}
        <Link href="/admin/crm" className="underline decoration-current/30 hover:text-white">
          Open CRM
        </Link>
      </span>
    );
  }
  return (
    <button
      type="button"
      disabled={status === 'adding'}
      onClick={onAdd}
      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
        status === 'error'
          ? 'border-red-500/40 text-red-400'
          : 'border-white/15 text-white/70 hover:text-white hover:bg-white/[0.04]'
      }`}
    >
      {status === 'adding' ? 'Adding…' : status === 'error' ? 'Failed, retry' : 'Add to CRM'}
    </button>
  );
}

function BanControl({ user, status, onToggle }: { user: AdminUser; status: BanStatus | undefined; onToggle: () => void }) {
  // Admins can't be banned (the database refuses it too).
  if (user.user_type === 'admin' || user.banned === null) return null;
  const saving = status === 'saving';
  return (
    <>
      <button
        type="button"
        disabled={saving}
        onClick={onToggle}
        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
          user.banned
            ? 'border-white/15 text-white/70 hover:text-white hover:bg-white/[0.04]'
            : 'border-red-500/40 text-red-400 hover:bg-red-500/10'
        }`}
      >
        {saving ? 'Saving…' : user.banned ? 'Unban' : 'Ban'}
      </button>
      {typeof status === 'object' && (
        <span role="alert" className="text-xs text-red-400">
          Failed: {status.error}
        </span>
      )}
    </>
  );
}

function FindMeCell({ user, onOpen }: { user: AdminUser; onOpen: () => void }) {
  const [download, setDownload] = useState<'idle' | 'busy' | 'failed'>('idle');
  const status = findMeStatus(user);
  if (!status || !user.username) return <span className="text-white/25">—</span>;
  const image = user.find_me?.image_url;
  const color =
    status === FIND_ME_STATUS.sent ? 'text-emerald-400' : status === FIND_ME_STATUS.notSent ? 'text-amber-300' : 'text-white/50';
  async function handleDownload() {
    if (!image || !user.username) return;
    setDownload('busy');
    try {
      await downloadFindMeImage(image, user.username);
      setDownload('idle');
    } catch {
      setDownload('failed');
    }
  }

  return (
    <div className="flex items-center gap-4">
      <button type="button" onClick={onOpen} className="group flex items-center gap-2 text-left">
        {image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" loading="lazy" className="h-12 w-[38px] shrink-0 rounded object-cover" />
        )}
        <span>
          <span className={`block text-xs ${color}`}>{status}</span>
          <span className="block text-xs text-violet-300 group-hover:underline">{image ? 'Open' : 'Make image'}</span>
        </span>
      </button>
      {image && (
        <button
          type="button"
          onClick={handleDownload}
          disabled={download === 'busy'}
          aria-label={`Download image for @${user.username}`}
          className={`rounded-lg border px-3 py-1.5 text-xs transition-colors disabled:opacity-50 ${
            download === 'failed'
              ? 'border-red-400/40 text-red-400'
              : 'border-white/15 text-white/70 hover:border-white/30 hover:text-white'
          }`}
        >
          {download === 'busy' ? 'Downloading…' : download === 'failed' ? 'Failed, try again' : 'Download'}
        </button>
      )}
    </div>
  );
}

export default function UsersPage() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [affiliateOptions, setAffiliateOptions] = useState<AffiliateOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [resetStatus, setResetStatus] = useState<Record<string, ResetStatus>>({});
  const [editingAffiliateId, setEditingAffiliateId] = useState<string | null>(null);
  const [affiliateSaveStatus, setAffiliateSaveStatus] = useState<Record<string, AffiliateSaveStatus>>({});
  const [banStatus, setBanStatus] = useState<Record<string, BanStatus | undefined>>({});
  const [crmStatus, setCrmStatus] = useState<Record<string, CrmAddStatus>>({});
  const [findMeFilter, setFindMeFilter] = useState('');
  const [findMeUserId, setFindMeUserId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchUsers(), fetchAffiliateOptions()]).then(([rows, options]) => {
      if (active) {
        setUsers(rows);
        setAffiliateOptions(options);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleAffiliateChange(user: AdminUser, newCode: string) {
    setEditingAffiliateId(null);
    setAffiliateSaveStatus((prev) => ({ ...prev, [user.id]: 'saving' }));

    const ok = newCode
      ? await setManualAffiliate(user.id, newCode)
      : await clearManualAffiliate(user.id);

    if (ok) {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === user.id
            ? { ...u, affiliate_code: newCode || null, affiliate_confirmed: false, affiliate_source: newCode ? 'manual' : null }
            : u
        )
      );
      setAffiliateSaveStatus((prev) => ({ ...prev, [user.id]: 'idle' }));
    } else {
      setAffiliateSaveStatus((prev) => ({ ...prev, [user.id]: 'error' }));
    }
  }

  const searched = useMemo(() => {
    const term = search.trim().toLowerCase();
    const listed = findMeFilter ? users.filter((u) => findMeStatus(u) === findMeFilter) : users;
    if (!term) return listed;
    return listed.filter((u) =>
      [u.username, u.full_name, u.email, u.affiliate_code]
        .filter((v): v is string => Boolean(v))
        .some((v) => v.toLowerCase().includes(term))
    );
  }, [users, search, findMeFilter]);
  const table = useTableControls(searched, USER_COLUMNS);
  const filtered = table.rows;
  const { setRules } = table;

  useEffect(() => {
    const urlRules = readAffiliateRulesFromUrl();
    if (urlRules.length > 0) setRules(urlRules);
  }, [setRules]);

  const findMeUser = users.find((u) => u.id === findMeUserId);
  const closeFindMe = useCallback(() => setFindMeUserId(null), []);
  const handleFindMeChange = useCallback(
    (row: FindMeRow) => setUsers((prev) => prev.map((u) => (u.id === findMeUserId ? { ...u, find_me: row } : u))),
    [findMeUserId]
  );

  async function handleResetPassword(user: AdminUser) {
    if (!user.email) return;
    if (!window.confirm(`Send a password reset email to ${user.email}?`)) return;

    setResetStatus((prev) => ({ ...prev, [user.id]: 'sending' }));
    const result = await sendPasswordReset(user.email, user.id);
    setResetStatus((prev) => ({ ...prev, [user.id]: result.ok ? 'sent' : 'error' }));

    if (result.ok) {
      setTimeout(() => {
        setResetStatus((prev) => ({ ...prev, [user.id]: 'idle' }));
      }, 4000);
    }
  }

  async function handleAddToCrm(user: AdminUser) {
    setCrmStatus((prev) => ({ ...prev, [user.id]: 'adding' }));
    const existing = await findCrmContactForUser(user.id, user.email);
    if (existing) {
      setCrmStatus((prev) => ({ ...prev, [user.id]: 'exists' }));
      return;
    }
    const adminId = await getCurrentAdminId();
    if (!adminId) {
      setCrmStatus((prev) => ({ ...prev, [user.id]: 'error' }));
      return;
    }
    const input = await buildCrmContactFromUser(user, adminId, appProfileUrl(user.id));
    const created = await createCrmContact(input);
    setCrmStatus((prev) => ({ ...prev, [user.id]: created ? 'added' : 'error' }));
  }

  async function handleToggleBan(user: AdminUser) {
    const name = user.username ? `@${user.username}` : user.email || 'this user';
    const banning = !user.banned;
    let reason = '';
    if (banning) {
      const answer = window.prompt(
        `Ban ${name} from TATULOGUE?\n\nThey are signed out everywhere, can't sign in, and can't sign up again with the same email or username. Posts they already made stay up.\n\nReason (optional, only admins see it):`
      );
      if (answer === null) return;
      reason = answer;
    } else if (!window.confirm(`Unban ${name}? They will be able to sign in again.`)) {
      return;
    }

    setBanStatus((prev) => ({ ...prev, [user.id]: 'saving' }));
    const result = await setUserBanned(user.id, banning, reason);
    if (result.ok) {
      setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, banned: banning } : u)));
    }
    setBanStatus((prev) => ({
      ...prev,
      [user.id]: result.ok ? undefined : { error: result.error ?? 'unknown error' },
    }));
  }

  function resetButtonLabel(status: ResetStatus | undefined): string {
    switch (status) {
      case 'sending':
        return 'Sending…';
      case 'sent':
        return 'Sent ✓';
      case 'error':
        return 'Failed — retry';
      default:
        return 'Reset Password';
    }
  }

  return (
    <AdminShell active="users" title="Users">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 md:flex-nowrap md:gap-4">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search username, name, email, or affiliate code…"
          className="w-full max-w-sm rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-violet-400 focus:outline-none"
        />
        <select
          aria-label="Find me image"
          value={findMeFilter}
          onChange={(e) => setFindMeFilter(e.target.value)}
          className="rounded-xl border border-white/8 bg-[#0c0c14] px-3 py-2 text-sm text-white focus:border-violet-400 focus:outline-none"
        >
          <option value="">Find me image: everyone</option>
          {Object.values(FIND_ME_STATUS).map((label) => (
            <option key={label} value={label}>
              {label} ({users.filter((u) => findMeStatus(u) === label).length})
            </option>
          ))}
        </select>
        <TableFilterButton
          columns={USER_COLUMNS}
          rows={users}
          rules={table.rules}
          onRulesChange={table.setRules}
          matchMode={table.matchMode}
          onMatchModeChange={table.setMatchMode}
        />
        <span className="shrink-0 text-sm text-white/40">
          {filtered.length} {filtered.length === 1 ? 'user' : 'users'}
        </span>
        <Link
          href="/admin/affiliates"
          className="shrink-0 text-sm text-violet-300 underline decoration-violet-300/30 hover:text-violet-200"
        >
          View affiliate dashboard →
        </Link>
      </div>

      {loading ? (
        <p className="text-white/40">Loading users…</p>
      ) : filtered.length === 0 ? (
        <p className="text-white/40">No users found.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/8">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-white/[0.03] text-xs uppercase text-white/40">
              <tr>
                <th className="px-4 py-3 font-medium">Avatar</th>
                <SortableHeader columnKey="username" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                  Username
                </SortableHeader>
                <SortableHeader columnKey="full_name" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                  Name
                </SortableHeader>
                <SortableHeader columnKey="email" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                  Email
                </SortableHeader>
                <SortableHeader columnKey="user_type" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                  Type
                </SortableHeader>
                <SortableHeader columnKey="affiliate_code" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                  Affiliate
                </SortableHeader>
                <SortableHeader columnKey="find_me" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                  Find me image
                </SortableHeader>
                <SortableHeader columnKey="post_count" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                  Posts
                </SortableHeader>
                <SortableHeader columnKey="created_at" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                  Joined
                </SortableHeader>
                <th className="px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => {
                const status = resetStatus[user.id];
                return (
                <tr key={user.id} className="border-t border-white/8">
                  <td className="px-4 py-3">
                    <a
                      href={appProfileUrl(user.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open profile in a new tab"
                      className="inline-block"
                    >
                      <Avatar user={user} />
                    </a>
                  </td>
                  <td className="px-4 py-3 text-white/80">
                    {user.username ? (
                      <a
                        href={appProfileUrl(user.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Open profile in a new tab"
                        className="hover:text-violet-300 hover:underline"
                      >
                        @{user.username}
                      </a>
                    ) : (
                      '—'
                    )}
                    {user.banned && (
                      <span className="ml-2 rounded border border-red-500/40 px-1.5 py-0.5 text-[10px] font-medium uppercase text-red-400">
                        Banned
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-white/80">{user.full_name || '—'}</td>
                  <td className="px-4 py-3 text-white/60">{user.email || '—'}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`text-xs font-medium uppercase ${typeColor(user.user_type)}`}
                    >
                      {user.user_type}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {editingAffiliateId === user.id ? (
                      <select
                        autoFocus
                        defaultValue={user.affiliate_code ?? ''}
                        onChange={(e) => handleAffiliateChange(user, e.target.value)}
                        onBlur={() => setEditingAffiliateId(null)}
                        className="rounded-lg border border-white/15 bg-[#0c0c14] px-2 py-1 text-xs text-white focus:border-violet-400 focus:outline-none"
                      >
                        <option value="">— none —</option>
                        {affiliateOptions.map((opt) => (
                          <option key={opt.code} value={opt.code}>
                            {opt.name ? `${opt.code} — ${opt.name}` : opt.code}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditingAffiliateId(user.id)}
                        disabled={affiliateSaveStatus[user.id] === 'saving'}
                        className="group flex items-center gap-1.5 text-left"
                      >
                        {user.affiliate_code ? (
                          <span
                            className={`text-xs font-medium underline decoration-dotted ${
                              user.affiliate_source === 'manual'
                                ? 'text-violet-300'
                                : user.affiliate_confirmed
                                ? 'text-emerald-400'
                                : 'text-amber-300'
                            }`}
                            title={
                              user.affiliate_source === 'manual'
                                ? `${AFFILIATE_MANUAL_LABEL}: ${AFFILIATE_MANUAL_HINT}`
                                : user.affiliate_confirmed
                                ? `${AFFILIATE_CONFIRMED_LABEL}: ${AFFILIATE_CONFIRMED_HINT}`
                                : `${AFFILIATE_UNVERIFIED_LABEL}: ${AFFILIATE_UNVERIFIED_HINT}`
                            }
                          >
                            {user.affiliate_code}
                            {user.affiliate_source === 'manual' && ` (${AFFILIATE_MANUAL_LABEL.toLowerCase()})`}
                          </span>
                        ) : (
                          <span className="text-xs text-white/25">
                            {affiliateSaveStatus[user.id] === 'saving' ? 'Saving…' : '— tag —'}
                          </span>
                        )}
                        {affiliateSaveStatus[user.id] === 'error' && (
                          <span className="text-xs text-red-400">failed</span>
                        )}
                      </button>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <FindMeCell user={user} onOpen={() => setFindMeUserId(user.id)} />
                  </td>
                  <td className="px-4 py-3 text-white/80">{user.post_count}</td>
                  <td className="px-4 py-3 text-white/40">{formatDate(user.created_at)}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!user.email || status === 'sending'}
                        onClick={() => handleResetPassword(user)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                          status === 'sent'
                            ? 'border-emerald-500/40 text-emerald-400'
                            : status === 'error'
                            ? 'border-red-500/40 text-red-400'
                            : 'border-white/15 text-white/70 hover:text-white hover:bg-white/[0.04]'
                        }`}
                      >
                        {resetButtonLabel(status)}
                      </button>
                      <CrmAddControl
                        status={crmStatus[user.id]}
                        onAdd={() => handleAddToCrm(user)}
                      />
                      <BanControl
                        user={user}
                        status={banStatus[user.id]}
                        onToggle={() => handleToggleBan(user)}
                      />
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {findMeUser?.find_me && (
        <FindMeModal
          key={findMeUser.id}
          user={findMeUser}
          row={findMeUser.find_me}
          onChange={handleFindMeChange}
          onClose={closeFindMe}
        />
      )}
    </AdminShell>
  );
}
