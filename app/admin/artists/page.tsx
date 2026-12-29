'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import AdminShell from '../../../components/admin/AdminShell';
import SortableHeader from '../../../components/admin/SortableHeader';
import TableFilterButton from '../../../components/admin/TableFilterButton';
import { appProfileUrl } from '../../../lib/admin/app-links';
import {
  CERTIFICATE_STATE_LABELS,
  canApproveCertificateOf,
  certificateExpiryLabel,
  certificateState,
  isOwnArtistRow,
  needsCertificateReview,
  OWN_APPLICATION_NOTE,
  OWN_CERTIFICATE_NOTE,
  verificationErrorMessage,
} from '../../../lib/admin/certReview';
import type { CertificateState } from '../../../lib/admin/certReview';
import {
  fetchArtistDocPaths,
  fetchArtists,
  fetchCurrentUserId,
  getArtistDocSignedUrl,
  setArtistVerificationStatus,
} from '../../../lib/admin/queries';
import type { ArtistDocPaths, ArtistRow, VerificationStatus } from '../../../lib/admin/types';
import type { TableColumn } from '../../../lib/admin/table-controls';
import { useTableControls } from '../../../lib/admin/useTableControls';

// 'certificate': verified artists who added or renewed a certificate since
// their approval. Approving them again shows them as certified in the app.
type StatusFilter = 'all' | VerificationStatus | 'certificate';

const STATUS_FILTERS: StatusFilter[] = ['all', 'pending', 'verified', 'rejected', 'certificate'];

const STATUS_LABELS: Record<StatusFilter, string> = {
  all: 'All',
  pending: 'Pending',
  verified: 'Verified',
  rejected: 'Rejected',
  certificate: 'Certificate review',
};

const CERTIFICATE_STATE_CLASS: Record<CertificateState, string> = {
  certified: 'text-white/70',
  review: 'font-semibold text-white',
  expired: 'text-white/40',
  none: 'text-white/30',
};

const STATUS_BADGE: Record<VerificationStatus, string> = {
  pending: 'text-amber-300 bg-amber-400/10 border-amber-400/20',
  verified: 'text-emerald-300 bg-emerald-400/10 border-emerald-400/20',
  rejected: 'text-red-300 bg-red-400/10 border-red-400/20',
};

// Artists need an ID and a BBP certificate. The license is optional, so an
// artist without one must not look like they have a document missing.
const DOC_LABELS: { key: keyof ArtistDocPaths; label: string; optional?: boolean }[] = [
  { key: 'id_doc', label: 'ID' },
  { key: 'license_doc', label: 'License', optional: true },
  { key: 'certificate_doc', label: 'BBP Cert' },
];

function displayName(a: ArtistRow): string {
  return a.professional_name || a.full_name || a.username || 'Unnamed artist';
}

const ARTIST_COLUMNS: TableColumn<ArtistRow>[] = [
  { key: 'artist', label: 'Artist', kind: 'text', getValue: (a) => displayName(a) },
  { key: 'username', label: 'Username', kind: 'text', getValue: (a) => a.username },
  { key: 'location', label: 'Location', kind: 'text', getValue: (a) => a.business_address },
  { key: 'specializations', label: 'Specializations', kind: 'text', getValue: (a) => a.specializations.join(', ') },
  { key: 'status', label: 'Status', kind: 'choice', getValue: (a) => a.verification_status },
  { key: 'joined', label: 'Joined', kind: 'date', getValue: (a) => a.created_at },
];

const TH_CLASS = 'px-4 py-3 font-semibold';

function fullAddress(a: ArtistRow): string | null {
  const cityStateZip = [a.city, a.state, a.zip].filter(Boolean).join(', ');
  const parts = [a.business_address, cityStateZip, a.country && a.country !== 'US' ? a.country : null].filter(Boolean);
  return parts.length > 0 ? parts.join(' • ') : null;
}

interface DetailFieldProps {
  label: string;
  value: string | null;
  href?: string;
}

function DetailField({ label, value, href }: DetailFieldProps) {
  if (!value) {
    return (
      <div>
        <p className="text-[10px] uppercase tracking-wider text-white/25">{label}</p>
        <p className="text-sm text-white/25">Not provided</p>
      </div>
    );
  }
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-white/25">{label}</p>
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-violet-300 underline decoration-violet-300/30 hover:text-violet-200"
        >
          {value}
        </a>
      ) : (
        <p className="text-sm text-white/80">{value}</p>
      )}
    </div>
  );
}

function pill(activeState: boolean): string {
  return `px-4 py-1.5 rounded-full text-sm border transition-colors ${
    activeState
      ? 'bg-violet-600 border-violet-600 text-white'
      : 'border-white/15 text-white/50 hover:border-white/30'
  }`;
}

const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];

function isImagePath(path: string): boolean {
  const lower = path.toLowerCase();
  return IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

interface DocViewerState {
  label: string;
  url: string;
  isImage: boolean;
}

function DocViewerModal({ doc, onClose }: { doc: DocViewerState; onClose: () => void }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0c0c14]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/8 px-5 py-3">
          <p className="text-sm font-medium text-white">{doc.label}</p>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-white/50 hover:bg-white/[0.06] hover:text-white"
            aria-label="Close"
          >
            ✕
          </button>
        </div>
        <div className="flex-1 overflow-auto bg-black/40 p-4">
          {doc.isImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={doc.url} alt={doc.label} className="mx-auto max-w-full rounded-lg" />
          ) : (
            <iframe src={doc.url} title={doc.label} className="h-[70vh] w-full rounded-lg bg-white" />
          )}
        </div>
      </div>
    </div>
  );
}

export default function ArtistApprovalsPage() {
  const [artists, setArtists] = useState<ArtistRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('pending');
  const [search, setSearch] = useState('');
  const [docsByArtist, setDocsByArtist] = useState<Record<string, ArtistDocPaths>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [viewerDoc, setViewerDoc] = useState<DocViewerState | null>(null);
  const [docError, setDocError] = useState<string | null>(null);
  const [decideError, setDecideError] = useState<string | null>(null);
  const [adminId, setAdminId] = useState<string | null>(null);

  useEffect(() => {
    load();
    fetchCurrentUserId().then(setAdminId);
  }, []);

  async function load() {
    setLoading(true);
    setLoadError(false);
    const data = await fetchArtists();
    setArtists(data);
    setLoadError(data.length === 0);
    setLoading(false);
  }

  const quickFiltered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return artists.filter((a) => {
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'certificate' ? needsCertificateReview(a) : a.verification_status === statusFilter);
      if (!matchStatus) return false;
      if (!query) return true;
      const haystack = [displayName(a), a.username ?? '', a.business_address ?? '']
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [artists, statusFilter, search]);
  const table = useTableControls(quickFiltered, ARTIST_COLUMNS);
  const filtered = table.rows;

  const counts = useMemo(() => {
    return {
      all: artists.length,
      pending: artists.filter((a) => a.verification_status === 'pending').length,
      verified: artists.filter((a) => a.verification_status === 'verified').length,
      rejected: artists.filter((a) => a.verification_status === 'rejected').length,
      certificate: artists.filter((a) => needsCertificateReview(a)).length,
    };
  }, [artists]);

  async function toggleExpand(artistId: string) {
    const next = expandedId === artistId ? null : artistId;
    setExpandedId(next);
    if (next && !docsByArtist[artistId]) {
      const paths = await fetchArtistDocPaths(artistId);
      setDocsByArtist((prev) => ({ ...prev, [artistId]: paths }));
    }
  }

  async function openDoc(path: string | null, label: string) {
    if (!path) return;
    setDocError(null);
    const result = await getArtistDocSignedUrl(path);
    if ('error' in result) {
      setDocError(`${label}: ${result.error}`);
      return;
    }
    setViewerDoc({ label, url: result.url, isImage: isImagePath(path) });
  }

  async function decide(artist: ArtistRow, status: VerificationStatus) {
    // Another admin reviews an admin's own application; the database refuses it too.
    if (isOwnArtistRow(artist, adminId)) return;
    setBusyId(artist.id);
    setDecideError(null);
    const result = await setArtistVerificationStatus(artist.id, status);
    if ('error' in result) {
      setDecideError(verificationErrorMessage(displayName(artist), result.error));
    } else {
      // The database marks the certificate on an approval when one is on file
      // and hasn't expired, and clears the mark otherwise; show the same here.
      setArtists((prev) =>
        prev.map((a) =>
          a.id === artist.id
            ? {
                ...a,
                verification_status: status,
                // ...but never on the admin's own row: another admin approves it.
                has_bloodborne_pathogen_cert:
                  status === 'verified' &&
                  canApproveCertificateOf(a, adminId) &&
                  needsCertificateReview({ ...a, verification_status: 'verified', has_bloodborne_pathogen_cert: false }),
              }
            : a
        )
      );
    }
    setBusyId(null);
  }

  return (
    <AdminShell active="artists" title="Artist Approvals">
      {loading ? (
        <p className="text-white/40">Loading…</p>
      ) : loadError ? (
        <p className="py-20 text-center text-sm text-red-400">
          Couldn&apos;t load artists — check the browser console for the query error.{' '}
          <button type="button" onClick={load} className="underline">
            Retry
          </button>
        </p>
      ) : (
        <>
          {decideError && (
            <p role="alert" className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-2 text-sm text-red-300">
              <span>{decideError}</span>
              <button type="button" onClick={() => setDecideError(null)} className="underline" aria-label="Dismiss">
                Dismiss
              </button>
            </p>
          )}
          {docError && (
            <p role="alert" className="mb-4 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-2 text-sm text-red-300">
              {docError}
            </p>
          )}
          {counts.certificate > 0 && statusFilter !== 'certificate' && (
            <p className="mb-4 rounded-lg border border-white/20 bg-white/[0.04] px-4 py-2 text-sm text-white/80">
              {counts.certificate === 1
                ? '1 verified artist has a new or updated Bloodborne Pathogen Certificate to review.'
                : `${counts.certificate} verified artists have a new or updated Bloodborne Pathogen Certificate to review.`}{' '}
              Check it under Documents, then press Approve certificate to show them as certified in the app.{' '}
              <button type="button" onClick={() => setStatusFilter('certificate')} className="underline">
                Show them
              </button>
            </p>
          )}
          <div className="mb-6 flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap gap-2">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={pill(statusFilter === f)}
                >
                  {STATUS_LABELS[f]} ({counts[f]})
                </button>
              ))}
            </div>
            <div className="flex flex-1 justify-end gap-3">
              <TableFilterButton
                columns={ARTIST_COLUMNS}
                rows={artists}
                rules={table.rules}
                onRulesChange={table.setRules}
                matchMode={table.matchMode}
                onMatchModeChange={table.setMatchMode}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, username, location…"
                className="w-full max-w-xs rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:border-white/30 focus:outline-none"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="py-20 text-center text-sm text-white/40">No artists match this filter.</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-white/8">
              <table className="w-full min-w-[720px] text-left text-sm">
                <thead>
                  <tr className="border-b border-white/8 text-xs uppercase tracking-wider text-white/40">
                    <SortableHeader columnKey="artist" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                      Artist
                    </SortableHeader>
                    <SortableHeader columnKey="specializations" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                      Specializations
                    </SortableHeader>
                    <SortableHeader columnKey="status" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                      Status
                    </SortableHeader>
                    <SortableHeader columnKey="joined" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                      Joined
                    </SortableHeader>
                    <th className="px-4 py-3 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((a) => {
                    const docs = docsByArtist[a.id];
                    const expanded = expandedId === a.id;
                    return (
                      <Fragment key={a.id}>
                        <tr
                          className="cursor-pointer border-b border-white/5 last:border-0 hover:bg-white/[0.02]"
                          onClick={() => toggleExpand(a.id)}
                        >
                          <td className="px-4 py-3">
                            <a
                              href={appProfileUrl(a.id)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              title="Open profile in a new tab"
                              className="group inline-flex items-center gap-3"
                            >
                              {a.avatar ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={a.avatar} alt="" className="h-8 w-8 rounded-full object-cover" />
                              ) : (
                                <div className="h-8 w-8 rounded-full bg-white/10" />
                              )}
                              <div>
                                <p className="font-medium text-white group-hover:underline">{displayName(a)}</p>
                                <p className="text-xs text-white/40 group-hover:text-violet-300">@{a.username ?? 'unknown'}</p>
                              </div>
                            </a>
                          </td>
                          <td className="px-4 py-3 text-white/60">
                            {a.specializations.length > 0 ? a.specializations.join(' • ') : '—'}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full border px-2 py-0.5 text-xs capitalize ${STATUS_BADGE[a.verification_status]}`}
                            >
                              {a.verification_status}
                            </span>
                            {(() => {
                              const cert = certificateState(a);
                              // The date the artist typed, to check against the file.
                              const expiry = cert && cert !== 'none' ? certificateExpiryLabel(a) : null;
                              return cert ? (
                                <>
                                  <p className={`mt-1 text-xs ${CERTIFICATE_STATE_CLASS[cert]}`}>
                                    {CERTIFICATE_STATE_LABELS[cert]}
                                  </p>
                                  {expiry && <p className="text-xs text-white/50">{expiry}</p>}
                                </>
                              ) : null;
                            })()}
                          </td>
                          <td className="px-4 py-3 text-white/40">
                            {a.created_at ? new Date(a.created_at).toLocaleDateString() : '—'}
                          </td>
                          <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                            <div className="flex gap-2">
                              {isOwnArtistRow(a, adminId) ? (
                                <span className="text-xs font-semibold text-white">
                                  {needsCertificateReview(a) ? OWN_CERTIFICATE_NOTE : OWN_APPLICATION_NOTE}
                                </span>
                              ) : (
                              <>
                              {a.verification_status !== 'verified' && (
                                <button
                                  type="button"
                                  disabled={busyId === a.id}
                                  onClick={() => decide(a, 'verified')}
                                  className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-violet-500 disabled:opacity-50"
                                >
                                  Approve
                                </button>
                              )}
                              {a.verification_status === 'pending' && (
                                <button
                                  type="button"
                                  disabled={busyId === a.id}
                                  onClick={() => decide(a, 'rejected')}
                                  className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/70 transition-colors hover:border-white/30 hover:text-white disabled:opacity-50"
                                >
                                  Reject
                                </button>
                              )}
                              {needsCertificateReview(a) && canApproveCertificateOf(a, adminId) && (
                                <button
                                  type="button"
                                  disabled={busyId === a.id}
                                  onClick={() => decide(a, 'verified')}
                                  title="Approve this artist again: their profile then shows them as Bloodborne pathogen certified"
                                  className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-violet-500 disabled:opacity-50"
                                >
                                  Approve certificate
                                </button>
                              )}
                              {a.verification_status === 'verified' && (
                                <button
                                  type="button"
                                  disabled={busyId === a.id}
                                  onClick={() => decide(a, 'rejected')}
                                  className="rounded-lg border border-red-400/30 px-3 py-1.5 text-xs text-red-300 transition-colors hover:border-red-400/60 disabled:opacity-50"
                                >
                                  Revoke
                                </button>
                              )}
                              </>
                              )}
                            </div>
                          </td>
                        </tr>
                        {expanded && (
                          <tr className="border-b border-white/5 bg-white/[0.015]">
                            <td colSpan={5} className="px-4 py-4">
                              <div className="mb-4 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
                                <DetailField label="Shop / business name" value={a.shop_name} />
                                <DetailField label="Address" value={fullAddress(a)} />
                                <DetailField label="Phone" value={a.phone} href={a.phone ? `tel:${a.phone}` : undefined} />
                                <DetailField label="Email" value={a.email} href={a.email ? `mailto:${a.email}` : undefined} />
                                <DetailField
                                  label="Instagram"
                                  value={a.instagram_handle ? `@${a.instagram_handle}` : null}
                                  href={a.instagram_handle ? `https://instagram.com/${a.instagram_handle}` : undefined}
                                />
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs text-white/40">Documents:</span>
                                {!docs ? (
                                  <span className="text-xs text-white/30">Loading…</span>
                                ) : (
                                  DOC_LABELS.map(({ key, label, optional }) => {
                                    const path = docs[key];
                                    return (
                                      <button
                                        key={key}
                                        type="button"
                                        disabled={!path}
                                        onClick={() => openDoc(path, `${displayName(a)} — ${label}`)}
                                        className={`rounded-lg border px-3 py-1 text-xs transition-colors ${
                                          path
                                            ? 'border-white/15 text-white/70 hover:border-white/30 hover:text-white'
                                            : 'cursor-not-allowed border-white/5 text-white/20'
                                        }`}
                                      >
                                        {label}
                                        {path ? ' 👁' : optional ? ' (optional)' : ' (none)'}
                                      </button>
                                    );
                                  })
                                )}
                                {certificateExpiryLabel(a) && (
                                  <span className="text-xs text-white/50">BBP Cert: {certificateExpiryLabel(a)}</span>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-6 text-center text-xs text-white/20">
            {filtered.length} of {artists.length} artists
          </p>
        </>
      )}
      {viewerDoc && <DocViewerModal doc={viewerDoc} onClose={() => setViewerDoc(null)} />}
    </AdminShell>
  );
}
