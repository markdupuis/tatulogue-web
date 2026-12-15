'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import AdminShell from '../../../components/admin/AdminShell';
import CrmContactForm from '../../../components/admin/CrmContactForm';
import CrmContactPanel from '../../../components/admin/CrmContactPanel';
import SortableHeader from '../../../components/admin/SortableHeader';
import TableFilterButton from '../../../components/admin/TableFilterButton';
import {
  CONTACT_TYPES,
  PIPELINE_STAGES,
  REGIONS,
  bulkUpdateCrmContactType,
  createCrmContact,
  fetchCrmContact,
  fetchCrmContacts,
  fetchCrmOwners,
  getCurrentAdminId,
  isOverdue,
  labelFor,
  regionFor,
  type CrmContact,
  type CrmContactInput,
  type ContactType,
  type CrmContactSummary,
  type CrmOwner,
} from '../../../lib/admin/crm';
import type { TableColumn } from '../../../lib/admin/table-controls';
import { useTableControls } from '../../../lib/admin/useTableControls';

const TH_CLASS = 'px-4 py-3 font-medium';
const ROWS_PER_PAGE = 50;
const PAGER_BUTTON_CLASS =
  'rounded-lg border border-white/10 px-3 py-1 text-xs text-white/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-30';

const STAGE_COLORS: Record<string, string> = {
  new: 'bg-white/10 text-white/70',
  contacted: 'bg-[#2B5876]/25 text-white/80',
  responded: 'bg-[#2B5876]/45 text-white',
  interested: 'bg-[#2B5876]/70 text-white',
  committed: 'bg-[linear-gradient(135deg,#2B5876,#000000)] text-white ring-1 ring-white/20',
  onboarded: 'bg-white font-medium text-black',
  not_interested: 'bg-[#F48D17]/15 text-[#F48D17]',
  dormant: 'bg-white/5 text-white/40',
};

function formatDate(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function chipClass(active: boolean): string {
  return `rounded-full border px-3 py-1 text-xs ${
    active ? 'border-[#F48D17] bg-[#F48D17]/20 text-white' : 'border-white/10 text-white/50 hover:text-white'
  }`;
}

export default function CrmPage() {
  const [contacts, setContacts] = useState<CrmContactSummary[]>([]);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<CrmContact | null>(null);
  const [owners, setOwners] = useState<CrmOwner[]>([]);
  const [adminId, setAdminId] = useState('');
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [stageFilter, setStageFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [mineOnly, setMineOnly] = useState(false);
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [convertedOnly, setConvertedOnly] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [bulkType, setBulkType] = useState<ContactType | ''>('');
  const [bulkSaving, setBulkSaving] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([fetchCrmContacts(), fetchCrmOwners(), getCurrentAdminId()]).then(([rows, ownerRows, id]) => {
      if (!active) return;
      setContacts(rows);
      setOwners(ownerRows);
      setAdminId(id ?? '');
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const scoped = useMemo(() => (mineOnly ? contacts.filter((c) => c.owner_user_id === adminId) : contacts), [contacts, mineOnly, adminId]);

  const summary = useMemo(() => {
    const contacted = scoped.filter((c) => c.last_contacted_at).length;
    const converted = scoped.filter((c) => c.linked_user_id).length;
    const verified = scoped.filter((c) => c.converted_verified_at).length;
    const pct = scoped.length ? Math.round((converted / scoped.length) * 100) : 0;
    return { total: scoped.length, contacted, converted, verified, pct };
  }, [scoped]);

  const quickFiltered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return scoped.filter((c) => {
      if (typeFilter && c.contact_type !== typeFilter) return false;
      if (stageFilter && c.pipeline_stage !== stageFilter) return false;
      if (regionFilter && regionFor(c.country) !== regionFilter) return false;
      if (overdueOnly && !isOverdue(c)) return false;
      if (convertedOnly && !c.linked_user_id) return false;
      if (!term) return true;
      return [c.display_name, c.shop_name, c.instagram, c.email]
        .filter((v): v is string => Boolean(v))
        .some((v) => v.toLowerCase().includes(term));
    });
  }, [scoped, search, typeFilter, stageFilter, regionFilter, overdueOnly, convertedOnly]);

  const columns = useMemo<TableColumn<CrmContactSummary>[]>(() => {
    const ownerNameById = new Map(owners.map((o) => [o.id, o.name]));
    return [
      { key: 'name', label: 'Name', kind: 'text', getValue: (c) => c.display_name },
      { key: 'shop', label: 'Shop', kind: 'text', getValue: (c) => c.shop_name },
      { key: 'type', label: 'Type', kind: 'choice', getValue: (c) => labelFor(c.contact_type) },
      { key: 'stage', label: 'Stage', kind: 'choice', getValue: (c) => labelFor(c.pipeline_stage) },
      { key: 'owner', label: 'Sourced by', kind: 'choice', getValue: (c) => ownerNameById.get(c.owner_user_id) ?? '?' },
      { key: 'last_contacted', label: 'Last contacted', kind: 'date', getValue: (c) => c.last_contacted_at },
      { key: 'next_follow_up', label: 'Next follow-up', kind: 'date', getValue: (c) => c.next_follow_up_at },
      { key: 'instagram', label: 'Instagram', kind: 'text', getValue: (c) => c.instagram },
      { key: 'region', label: 'Region', kind: 'choice', getValue: (c) => regionFor(c.country) },
      { key: 'email', label: 'Email', kind: 'text', getValue: (c) => c.email },
      { key: 'phone', label: 'Phone', kind: 'text', getValue: (c) => c.phone },
      { key: 'tags', label: 'Tags', kind: 'text', getValue: (c) => c.tags.join(', ') },
      { key: 'city', label: 'City', kind: 'text', getValue: (c) => c.city },
      { key: 'state', label: 'State', kind: 'text', getValue: (c) => c.state },
      { key: 'country', label: 'Country', kind: 'text', getValue: (c) => c.country },
      { key: 'added', label: 'Added', kind: 'date', getValue: (c) => c.created_at },
    ];
  }, [owners]);
  const table = useTableControls(quickFiltered, columns);
  const filtered = table.rows;

  const pageCount = Math.max(1, Math.ceil(filtered.length / ROWS_PER_PAGE));
  const currentPage = Math.min(page, pageCount - 1);
  const pageStart = currentPage * ROWS_PER_PAGE;
  const pageRows = filtered.slice(pageStart, pageStart + ROWS_PER_PAGE);

  useEffect(() => {
    setPage(0);
  }, [search, typeFilter, stageFilter, regionFilter, mineOnly, overdueOnly, convertedOnly, table.rules, table.matchMode, table.sort]);

  useEffect(() => {
    if (!selectedId) {
      setSelected(null);
      return;
    }
    let active = true;
    fetchCrmContact(selectedId).then((full) => {
      if (active) setSelected(full);
    });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const pageAllChecked = pageRows.length > 0 && pageRows.every((c) => checked.has(c.id));

  function toggleChecked(id: string) {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function togglePageChecked() {
    setChecked((prev) => {
      const next = new Set(prev);
      for (const c of pageRows) {
        if (pageAllChecked) next.delete(c.id);
        else next.add(c.id);
      }
      return next;
    });
  }

  async function handleBulkTypeChange() {
    if (!bulkType || checked.size === 0) return;
    const count = checked.size;
    if (!window.confirm(`Change ${count} contact${count === 1 ? '' : 's'} to ${labelFor(bulkType)}?`)) return;
    setBulkSaving(true);
    const ids = Array.from(checked);
    const saved = new Set(await bulkUpdateCrmContactType(ids, bulkType));
    setBulkSaving(false);
    setContacts((prev) =>
      prev.map((c) =>
        saved.has(c.id)
          ? { ...c, contact_type: bulkType, shop_contact_id: bulkType === 'shop' ? null : c.shop_contact_id }
          : c,
      ),
    );
    if (selectedId && saved.has(selectedId)) {
      fetchCrmContact(selectedId).then((full) => full && setSelected(full));
    }
    if (saved.size < ids.length) {
      window.alert(`Changed ${saved.size} of ${ids.length} contacts. The rest could not be saved; check the console for details.`);
      setChecked(new Set(ids.filter((id) => !saved.has(id))));
    } else {
      setChecked(new Set());
      setBulkType('');
    }
  }

  const handleChanged = useCallback((updated: CrmContact) => {
    setSelected((prev) => (prev?.id === updated.id ? updated : prev));
    setContacts((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
  }, []);

  function handleDeleted(id: string) {
    // Mirror the database's ON DELETE SET NULL so a stale link is never re-saved.
    setContacts((prev) =>
      prev.filter((c) => c.id !== id).map((c) => (c.shop_contact_id === id ? { ...c, shop_contact_id: null } : c)),
    );
    setSelectedId(null);
  }

  async function handleCreate(input: CrmContactInput) {
    const created = await createCrmContact(input);
    if (!created) {
      window.alert('Could not create the contact. Check the console for details.');
      return;
    }
    setContacts((prev) => [created, ...prev]);
    setShowNew(false);
    setSelectedId(created.id);
  }

  const handleShopCreated = useCallback((shop: CrmContact) => {
    setContacts((prev) => [shop, ...prev]);
  }, []);

  function ownerName(id: string): string {
    return owners.find((o) => o.id === id)?.name ?? '?';
  }

  return (
    <AdminShell active="crm" title="CRM">
      <div className="mb-4 rounded-xl border border-white/8 bg-white/[0.02] px-4 py-3 text-sm text-white/70">
        Contacts {summary.total} · Contacted {summary.contacted} · Converted {summary.converted} ({summary.pct}%) · Verified artists{' '}
        {summary.verified}
        {mineOnly && <span className="ml-2 text-white/40">(mine only)</span>}
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, shop, Instagram or email…"
          className="w-full max-w-sm rounded-xl border border-white/8 bg-white/[0.03] px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-[#F48D17] focus:outline-none"
        />
        <TableFilterButton
          columns={columns}
          rows={scoped}
          rules={table.rules}
          onRulesChange={table.setRules}
          matchMode={table.matchMode}
          onMatchModeChange={table.setMatchMode}
        />
        <button type="button" onClick={() => setMineOnly((v) => !v)} className={chipClass(mineOnly)}>Mine</button>
        <button type="button" onClick={() => setOverdueOnly((v) => !v)} className={chipClass(overdueOnly)}>Overdue</button>
        <button type="button" onClick={() => setConvertedOnly((v) => !v)} className={chipClass(convertedOnly)}>Converted</button>
        <button
          type="button"
          onClick={() => setShowNew(true)}
          className="ml-auto rounded-xl bg-[linear-gradient(135deg,#F48D17,#F12711)] px-4 py-2 text-sm font-medium text-black hover:opacity-90"
        >
          + New contact
        </button>
      </div>

      <div className="mb-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => setTypeFilter('')} className={chipClass(!typeFilter)}>All types</button>
        {CONTACT_TYPES.map((t) => (
          <button key={t} type="button" onClick={() => setTypeFilter(typeFilter === t ? '' : t)} className={chipClass(typeFilter === t)}>
            {labelFor(t)}
          </button>
        ))}
      </div>
      <div className="mb-2 flex flex-wrap gap-2">
        <button type="button" onClick={() => setStageFilter('')} className={chipClass(!stageFilter)}>All stages</button>
        {PIPELINE_STAGES.map((s) => (
          <button key={s} type="button" onClick={() => setStageFilter(stageFilter === s ? '' : s)} className={chipClass(stageFilter === s)}>
            {labelFor(s)}
          </button>
        ))}
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        <button type="button" onClick={() => setRegionFilter('')} className={chipClass(!regionFilter)}>All regions</button>
        {REGIONS.map((r) => (
          <button key={r} type="button" onClick={() => setRegionFilter(regionFilter === r ? '' : r)} className={chipClass(regionFilter === r)}>
            {r}
          </button>
        ))}
      </div>

      {checked.size > 0 && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl border border-[#F48D17]/30 bg-[#F48D17]/10 px-4 py-3 text-sm text-white/80">
          <span>{checked.size} selected</span>
          {checked.size < filtered.length && (
            <button type="button" onClick={() => setChecked(new Set(filtered.map((c) => c.id)))} className="text-xs text-[#F48D17] hover:underline">
              Select all {filtered.length} matching
            </button>
          )}
          <select
            value={bulkType}
            onChange={(e) => setBulkType(e.target.value as ContactType | '')}
            className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-sm text-white focus:border-[#F48D17] focus:outline-none"
          >
            <option value="">Change type to…</option>
            {CONTACT_TYPES.map((t) => (
              <option key={t} value={t}>{labelFor(t)}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleBulkTypeChange}
            disabled={!bulkType || bulkSaving}
            className="rounded-lg bg-[linear-gradient(135deg,#F48D17,#F12711)] px-3 py-1.5 text-sm font-medium text-black hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {bulkSaving ? 'Saving…' : 'Apply'}
          </button>
          <button type="button" onClick={() => setChecked(new Set())} className="ml-auto text-xs text-white/40 hover:text-white">
            Clear selection
          </button>
        </div>
      )}

      {loading ? (
        <p className="text-white/40">Loading contacts…</p>
      ) : filtered.length === 0 ? (
        <p className="text-white/40">{contacts.length === 0 ? 'No contacts yet. Add the first one.' : 'No contacts match those filters.'}</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-white/8">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-white/[0.03] text-xs uppercase text-white/40">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all contacts on this page"
                    checked={pageAllChecked}
                    onChange={togglePageChecked}
                    className="h-4 w-4 accent-[#F48D17]"
                  />
                </th>
                <SortableHeader columnKey="name" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                  Name
                </SortableHeader>
                <SortableHeader columnKey="type" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                  Type
                </SortableHeader>
                <SortableHeader columnKey="stage" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                  Stage
                </SortableHeader>
                <SortableHeader columnKey="owner" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                  Sourced by
                </SortableHeader>
                <SortableHeader columnKey="last_contacted" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                  Last contacted
                </SortableHeader>
                <SortableHeader columnKey="next_follow_up" sort={table.sort} onSort={table.toggleSort} className={TH_CLASS}>
                  Next follow-up
                </SortableHeader>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((c) => (
                <tr key={c.id} onClick={() => setSelectedId(c.id)} className="cursor-pointer border-t border-white/8 hover:bg-white/[0.03]">
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      aria-label={`Select ${c.display_name}`}
                      checked={checked.has(c.id)}
                      onChange={() => toggleChecked(c.id)}
                      className="h-4 w-4 accent-[#F48D17]"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{c.display_name}</div>
                    {c.shop_name && <div className="text-xs text-white/40">{c.shop_name}</div>}
                  </td>
                  <td className="px-4 py-3 text-white/60">{labelFor(c.contact_type)}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${STAGE_COLORS[c.pipeline_stage]}`}>{labelFor(c.pipeline_stage)}</span>
                    {c.linked_user_id && <span className="ml-2 text-xs text-white">✓ Linked</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[linear-gradient(135deg,#2B5876,#000000)] text-xs font-semibold text-white" title={ownerName(c.owner_user_id)}>
                      {initials(ownerName(c.owner_user_id))}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-white/50">{c.last_contacted_at ? formatDate(c.last_contacted_at) : 'Never'}</td>
                  <td className={`px-4 py-3 ${isOverdue(c) ? 'font-medium text-[#F48D17]' : 'text-white/50'}`}>
                    {c.next_follow_up_at ? formatDate(c.next_follow_up_at) : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 px-4 py-3 text-xs text-white/50">
            <span>
              Showing {pageStart + 1}–{pageStart + pageRows.length} of {filtered.length}
            </span>
            <div className="flex items-center gap-2">
              <button type="button" className={PAGER_BUTTON_CLASS} disabled={currentPage === 0} onClick={() => setPage(0)}>
                First
              </button>
              <button type="button" className={PAGER_BUTTON_CLASS} disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>
                Prev
              </button>
              <span>
                Page {currentPage + 1} of {pageCount}
              </span>
              <button
                type="button"
                className={PAGER_BUTTON_CLASS}
                disabled={currentPage >= pageCount - 1}
                onClick={() => setPage(currentPage + 1)}
              >
                Next
              </button>
              <button
                type="button"
                className={PAGER_BUTTON_CLASS}
                disabled={currentPage >= pageCount - 1}
                onClick={() => setPage(pageCount - 1)}
              >
                Last
              </button>
            </div>
          </div>
        </div>
      )}

      {showNew && (
        <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-black/70 p-4" onClick={() => setShowNew(false)}>
          <div className="my-8 w-full max-w-2xl rounded-2xl border border-white/10 bg-[#0c0c14] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-white">New contact</h2>
              <button type="button" onClick={() => setShowNew(false)} className="text-sm text-white/40 hover:text-white">Cancel</button>
            </div>
            <CrmContactForm
              owners={owners}
              defaultOwnerId={adminId}
              submitLabel="Create contact"
              onSubmit={handleCreate}
              onShopCreated={handleShopCreated}
            />
          </div>
        </div>
      )}

      {selected && (
        <CrmContactPanel
          key={selected.id}
          contact={selected}
          owners={owners}
          onClose={() => setSelectedId(null)}
          onChanged={handleChanged}
          onDeleted={handleDeleted}
          onOpenContact={setSelectedId}
          onShopCreated={handleShopCreated}
        />
      )}
    </AdminShell>
  );
}
