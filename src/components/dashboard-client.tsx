
'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  FilePlus2,
  LogOut,
  Plus,
  Search,
  ShieldCheck
} from 'lucide-react';

import type {
  AppUser,
  ChangeRequest,
  RequestStatus,
  RequestPriority
} from '@/types/request';

const statuses: RequestStatus[] = [
  'Draft',
  'Submitted',
  'Approved',
  'Rejected',
  'Cancelled'
];

export default function DashboardClient({
  initial,
  user
}: {
  initial: ChangeRequest[];
  user: AppUser;
}) {
  const [items, setItems] = useState(initial);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('All');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('General');
  const [priority, setPriority] = useState<RequestPriority>('Medium');

  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [extractText, setExtractText] = useState('');
  const [extracting, setExtracting] = useState(false);

  const router = useRouter();

  const visible = useMemo(
    () =>
      items.filter(
        x =>
          (filter === 'All' || x.status === filter) &&
          `${x.title} ${x.id} ${x.description} ${x.category ?? ''}`
            .toLowerCase()
            .includes(query.toLowerCase())
      ),
    [items, filter, query]
  );

  const counts = useMemo(
    () => ({
      total: items.length,
      pending: items.filter(x => x.status === 'Submitted').length,
      approved: items.filter(x => x.status === 'Approved').length,
      drafts: items.filter(x => x.status === 'Draft').length
    }),
    [items]
  );

  async function create() {
    setBusy(true);
    setNotice('');

    try {
      const r = await fetch('/api/requests', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title,
          description,
          category,
          priority
        })
      });

      const j = await r.json();

      if (!r.ok) {
        throw new Error(j.error?.message ?? 'Unable to create');
      }

      setItems(v => [j.data, ...v]);

      setTitle('');
      setDescription('');
      setCategory('General');
      setPriority('Medium');

      setShowForm(false);
      setNotice('Draft request created successfully.');
    } catch (e) {
      setNotice(
        e instanceof Error
          ? e.message
          : 'Something went wrong.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function act(id: string, action: string) {
    setBusy(true);
    setNotice('');

    try {
      const r = await fetch(`/api/requests/${id}/transition`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ action })
      });

      const j = await r.json();

      if (!r.ok) {
        throw new Error(j.error?.message ?? 'Action failed');
      }

      setItems(v =>
        v.map(x => (x.id === id ? j.data : x))
      );

      setNotice(`Request ${action} successful.`);
    } catch (e) {
      setNotice(
        e instanceof Error
          ? e.message
          : 'Action failed.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function extract() {
    setExtracting(true);
    setNotice('');

    try {
      const r = await fetch('/api/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          text: extractText
        })
      });

      const j = await r.json();

      if (!r.ok) {
        throw new Error(
          j.error?.message ?? 'Extraction failed'
        );
      }

      setTitle(j.data.title);
      setDescription(j.data.description);
      setCategory(j.data.category);
      setPriority(j.data.priority);

      setShowForm(true);

      setNotice(
        `Extracted ${j.data.category} request · ${j.data.priority} priority. Review all fields before saving.`
      );
    } catch (e) {
      setNotice(
        e instanceof Error
          ? e.message
          : 'Extraction failed.'
      );
    } finally {
      setExtracting(false);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-[#e7eaf0] bg-white">
        <div className="mx-auto flex max-w-[1180px] items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-[#5b5bd6] font-bold text-white">
              P
            </div>

            <div>
              <div className="font-bold tracking-tight">
                RequestFlow
              </div>
              <div className="text-xs text-slate-500">
                Prewise Digital · Workflow workspace
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 sm:inline-flex">
              {user.role} workspace
            </span>

            <div className="text-right">
              <div className="text-sm font-semibold">
                {user.email}
              </div>
              <div className="text-xs text-slate-500">
                {user.email.endsWith('@prewise.demo')
                  ? 'Demo session'
                  : 'Authenticated session'}
              </div>
            </div>

            <button
              className="btn"
              onClick={async () => {
                await fetch('/api/logout', {
                  method: 'POST'
                });
                router.push('/login');
                router.refresh();
              }}
              title="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="shell">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-semibold text-[#5b5bd6]">
              OVERVIEW
            </p>

            <h1 className="text-3xl font-bold tracking-tight">
              Good{' '}
              {new Date().getHours() < 12
                ? 'morning'
                : new Date().getHours() < 18
                  ? 'afternoon'
                  : 'evening'}
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Track requests, manage approvals and keep work moving.
            </p>
          </div>

          {user.role === 'Creator' && (
            <button
              className="btn btn-primary"
              onClick={() => setShowForm(!showForm)}
            >
              <Plus size={17} /> New request
            </button>
          )}
        </div>

        {notice && (
          <div className="mb-5 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
            {notice}
          </div>
        )}

        <div className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: 'Total requests',
              value: counts.total,
              icon: Activity,
              color: 'text-indigo-600',
              bg: 'bg-indigo-50'
            },
            {
              label: 'Awaiting review',
              value: counts.pending,
              icon: Clock3,
              color: 'text-amber-600',
              bg: 'bg-amber-50'
            },
            {
              label: 'Approved',
              value: counts.approved,
              icon: CheckCircle2,
              color: 'text-emerald-600',
              bg: 'bg-emerald-50'
            },
            {
              label: 'Drafts',
              value: counts.drafts,
              icon: FilePlus2,
              color: 'text-slate-600',
              bg: 'bg-slate-100'
            }
          ].map(s => (
            <div className="card p-5" key={s.label}>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">
                  {s.label}
                </span>

                <span
                  className={`grid h-9 w-9 place-items-center rounded-lg ${s.bg} ${s.color}`}
                >
                  <s.icon size={18} />
                </span>
              </div>

              <div className="mt-3 text-3xl font-bold">
                {s.value}
              </div>

              <div className="mt-1 text-xs text-slate-400">
                Across your workspace
              </div>
            </div>
          ))}
        </div>

        {user.role === 'Creator' && (
          <div className="card mb-7 p-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-50 text-violet-700">
                <Activity size={16} />
              </span>

              <div>
                <h2 className="font-semibold">
                  AI-assisted request drafting
                </h2>
                <p className="text-xs text-slate-500">
                  Use Gemini to extract structured request details.
                </p>
              </div>
            </div>

            <textarea
              className="field min-h-20"
              placeholder="Example: We need to update the billing page because customers cannot download invoices..."
              value={extractText}
              onChange={e => setExtractText(e.target.value)}
            />

            <div className="mt-3 flex justify-end">
              <button
                className="btn"
                disabled={extracting || extractText.trim().length < 20}
                onClick={extract}
              >
                {extracting
                  ? 'Extracting…'
                  : 'Extract request details'}
                <ArrowUpRight size={15} />
              </button>
            </div>
          </div>
        )}

        {showForm && user.role === 'Creator' && (
          <div className="card mb-7 p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold">
                Create a request
              </h2>

              <button
                className="btn"
                onClick={() => setShowForm(false)}
              >
                Close
              </button>
            </div>

            <div className="grid gap-4">
              <label className="text-sm font-semibold">
                Request title
                <input
                  className="field mt-2"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Improve onboarding experience"
                  maxLength={120}
                />
              </label>

              <label className="text-sm font-semibold">
                Description
                <textarea
                  className="field mt-2 min-h-32"
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  placeholder="Describe the change, reason and expected outcome…"
                  maxLength={5000}
                />
              </label>

              <label className="text-sm font-semibold">
                Category
                <input
                  className="field mt-2"
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  placeholder="e.g. IT Support"
                  maxLength={60}
                />
              </label>

              <label className="text-sm font-semibold">
                Priority
                <select
                  className="field mt-2"
                  value={priority}
                  onChange={e =>
                    setPriority(e.target.value as RequestPriority)
                  }
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </label>

              <div className="flex justify-end">
                <button
                  className="btn btn-primary"
                  disabled={
                    busy ||
                    title.trim().length < 3 ||
                    description.trim().length < 10 ||
                    !category.trim()
                  }
                  onClick={create}
                >
                  {busy ? 'Saving…' : 'Save as draft'}
                </button>
              </div>
            </div>
          </div>
        )}

        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div>
              <h2 className="text-lg font-bold">
                {user.role === 'Reviewer'
                  ? 'Review queue'
                  : 'Your requests'}
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                {visible.length} requests found
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search
                  size={15}
                  className="absolute left-3 top-3 text-slate-400"
                />

                <input
                  className="field w-52 pl-9"
                  placeholder="Search requests…"
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                />
              </div>

              <select
                className="field w-36"
                value={filter}
                onChange={e => setFilter(e.target.value)}
              >
                <option>All</option>
                {statuses.map(s => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="table min-w-[760px]">
              <thead>
                <tr>
                  <th>REQUEST</th>
                  <th>CATEGORY</th>
                  <th>PRIORITY</th>
                  <th>CREATED</th>
                  <th>STATUS</th>
                  <th>OWNER</th>
                  <th className="text-right">ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {visible.map(item => (
                  <tr key={item.id}>
                    <td>
                      <div className="font-semibold">
                        {item.title}
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        {item.id}
                      </div>
                    </td>

                    <td className="text-slate-500">
                      {item.category ?? 'General'}
                    </td>

                    <td>
                      <span
                        className={
                          item.priority === 'High'
                            ? 'font-semibold text-red-600'
                            : item.priority === 'Low'
                              ? 'font-semibold text-slate-500'
                              : 'font-semibold text-amber-600'
                        }
                      >
                        {item.priority ?? 'Medium'}
                      </span>
                    </td>

                    <td className="text-slate-500">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>

                    <td>
                      <span className={`pill status-${item.status}`}>
                        {item.status}
                      </span>
                    </td>

                    <td className="text-slate-500">
                      {item.createdByEmail || 'Creator'}
                    </td>

                    <td>
                      <div className="flex justify-end gap-2">
                        {user.role === 'Creator' &&
                          item.status === 'Draft' && (
                            <button
                              className="btn btn-primary !px-3 !py-2"
                              disabled={busy}
                              onClick={() => act(item.id, 'submit')}
                            >
                              Submit
                            </button>
                          )}

                        {user.role === 'Creator' &&
                          (item.status === 'Draft' ||
                            item.status === 'Submitted') && (
                            <button
                              className="btn btn-danger !px-3 !py-2"
                              disabled={busy}
                              onClick={() => act(item.id, 'cancel')}
                            >
                              Cancel
                            </button>
                          )}

                        {user.role === 'Reviewer' &&
                          item.status === 'Submitted' && (
                            <>
                              <button
                                className="btn !border-emerald-200 !px-3 !py-2 !text-emerald-700"
                                disabled={busy}
                                onClick={() => act(item.id, 'approve')}
                              >
                                Approve
                              </button>

                              <button
                                className="btn btn-danger !px-3 !py-2"
                                disabled={busy}
                                onClick={() => act(item.id, 'reject')}
                              >
                                Reject
                              </button>
                            </>
                          )}
                      </div>
                    </td>
                  </tr>
                ))}

                {visible.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-12 text-center text-slate-400"
                    >
                      No requests match your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="mt-5 flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck size={14} />
          Role permissions and workflow transitions are enforced by server API routes.
        </div>
      </main>
    </div>
  );
}
