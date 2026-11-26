'use client';

import { Building2, Plus } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { ErrorBanner, LoadingSkeleton, PageHeader } from '@/components/ui/admin-ui';
import { proxyFetch, type AcademicOverviewPayload } from '@/lib/proxy-client';

export default function AcademicsPage() {
  const [overview, setOverview] = useState<AcademicOverviewPayload | null>(null);
  const [banner, setBanner] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const [sessionCode, setSessionCode] = useState('');
  const [sessionName, setSessionName] = useState('');

  const [termSessionId, setTermSessionId] = useState('');
  const [termName, setTermName] = useState('');
  const [termOrder, setTermOrder] = useState('1');

  const [batchDepartmentId, setBatchDepartmentId] = useState('');
  const [batchSessionId, setBatchSessionId] = useState('');
  const [batchCode, setBatchCode] = useState('');
  const [batchName, setBatchName] = useState('');

  const [sectionBatchId, setSectionBatchId] = useState('');
  const [sectionCode, setSectionCode] = useState('');
  const [sectionName, setSectionName] = useState('');

  const [subjectDepartmentId, setSubjectDepartmentId] = useState('');
  const [subjectCode, setSubjectCode] = useState('');
  const [subjectName, setSubjectName] = useState('');

  const [offeringSubjectId, setOfferingSubjectId] = useState('');
  const [offeringTermId, setOfferingTermId] = useState('');
  const [offeringSectionId, setOfferingSectionId] = useState('');

  const syncDefaults = useCallback((data: AcademicOverviewPayload) => {
    setTermSessionId((prev) => prev || data.sessions[0]?.id || '');
    setBatchDepartmentId((prev) => prev || data.departments[0]?.id || '');
    setBatchSessionId((prev) => prev || data.sessions[0]?.id || '');
    setSectionBatchId((prev) => prev || data.batches[0]?.id || '');
    setSubjectDepartmentId((prev) => prev || data.departments[0]?.id || '');
    setOfferingSubjectId((prev) => prev || data.subjects[0]?.id || '');
    setOfferingTermId((prev) => prev || data.terms[0]?.id || '');
    setOfferingSectionId((prev) => prev || data.sections[0]?.id || '');
  }, []);

  const reloadOverview = useCallback(async () => {
    setLoading(true);
    const res = await proxyFetch<AcademicOverviewPayload>('admin/academics/overview');
    if (res.success) {
      setOverview(res.data);
      syncDefaults(res.data);
    } else {
      setBanner({ kind: 'error', text: res.error.message });
    }
    setLoading(false);
  }, [syncDefaults]);

  useEffect(() => {
    let active = true;
    void proxyFetch<AcademicOverviewPayload>('admin/academics/overview').then((res) => {
      if (!active) return;
      if (res.success) {
        setOverview(res.data);
        syncDefaults(res.data);
      } else {
        setBanner({ kind: 'error', text: res.error.message });
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [syncDefaults]);

  async function submitCreate(
    event: FormEvent<HTMLFormElement>,
    endpoint: string,
    payload: Record<string, unknown>,
    successMsg: string,
    reset: () => void,
  ) {
    event.preventDefault();
    setBanner(null);
    const res = await proxyFetch<unknown>(`admin/academics/${endpoint}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!res.success) {
      setBanner({ kind: 'error', text: res.error.message });
      return;
    }
    reset();
    setBanner({ kind: 'success', text: successMsg });
    await reloadOverview();
  }

  async function toggleActive(resource: string, id: string, currentActive: boolean) {
    setBanner(null);
    const res = await proxyFetch<unknown>(`admin/academics/${resource}/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !currentActive }),
    });
    if (!res.success) {
      setBanner({ kind: 'error', text: res.error.message });
      return;
    }
    await reloadOverview();
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          breadcrumbs={[{ label: 'Overview', href: '/' }, { label: 'Academics' }]}
          icon={<Building2 className="h-6 w-6 text-slate-700" aria-hidden="true" />}
          title="Academic Structure Configuration"
          description="Manage configurable Diploma & BSc Engineering programs, 17 baseline departments, sessions, terms, batches, sections, subjects, and offerings."
        />

        {banner && <ErrorBanner kind={banner.kind} message={banner.text} />}

        {loading || !overview ? (
          <LoadingSkeleton rows={6} />
        ) : (
          <div className="space-y-6">
            <section className="rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5">
              <h2 className="text-base font-semibold text-slate-900">
                Programs ({overview.programs.length}) &amp; Departments (
                {overview.departments.length})
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                {overview.programs.map((program) => {
                  const depts = overview.departments.filter((d) => d.programId === program.id);
                  return (
                    <div key={program.id} className="rounded-lg border border-slate-200 p-4">
                      <p className="text-sm font-semibold text-slate-900">
                        {program.name} ({program.code})
                      </p>
                      <p className="mb-2 text-xs text-slate-500">
                        Level: {program.degreeLevel} • {depts.length} departments
                      </p>
                      <ul className="space-y-1 text-xs text-slate-700">
                        {depts.map((dept) => (
                          <li key={dept.id} className="flex items-center justify-between gap-2">
                            <span>
                              <strong>{dept.code}</strong> — {dept.name}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                void toggleActive('departments', dept.id, dept.isActive)
                              }
                              className="rounded border border-slate-200 px-2 py-0.5 text-[11px] hover:bg-slate-100"
                            >
                              {dept.isActive ? 'Active' : 'Inactive'}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <form
                onSubmit={(e) =>
                  void submitCreate(
                    e,
                    'sessions',
                    { code: sessionCode, name: sessionName, isCurrent: true },
                    'Academic session created.',
                    () => {
                      setSessionCode('');
                      setSessionName('');
                    },
                  )
                }
                className="space-y-3 rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5"
              >
                <h3 className="text-sm font-semibold text-slate-900">Add Academic Session</h3>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Code (e.g. 2026-27)"
                    value={sessionCode}
                    onChange={(e) => setSessionCode(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    required
                    placeholder="Name (e.g. Session 2026-27)"
                    value={sessionName}
                    onChange={(e) => setSessionName(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Create Session
                </button>
              </form>

              <form
                onSubmit={(e) =>
                  void submitCreate(
                    e,
                    'terms',
                    {
                      sessionId: termSessionId,
                      name: termName,
                      sequenceOrder: Number(termOrder) || 1,
                    },
                    'Term / Semester created.',
                    () => {
                      setTermName('');
                    },
                  )
                }
                className="space-y-3 rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5"
              >
                <h3 className="text-sm font-semibold text-slate-900">Add Term / Semester</h3>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={termSessionId}
                    onChange={(e) => setTermSessionId(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  >
                    {overview.sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Term name (e.g. 1st Semester)"
                    value={termName}
                    onChange={(e) => setTermName(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={termOrder}
                    onChange={(e) => setTermOrder(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Create Term
                </button>
              </form>

              <form
                onSubmit={(e) =>
                  void submitCreate(
                    e,
                    'batches',
                    {
                      departmentId: batchDepartmentId,
                      sessionId: batchSessionId,
                      code: batchCode,
                      name: batchName,
                    },
                    'Batch created.',
                    () => {
                      setBatchCode('');
                      setBatchName('');
                    },
                  )
                }
                className="space-y-3 rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5"
              >
                <h3 className="text-sm font-semibold text-slate-900">Add Batch</h3>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={batchDepartmentId}
                    onChange={(e) => setBatchDepartmentId(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  >
                    {overview.departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code} — {d.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={batchSessionId}
                    onChange={(e) => setBatchSessionId(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  >
                    {overview.sessions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Batch code (e.g. CST-2026)"
                    value={batchCode}
                    onChange={(e) => setBatchCode(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    required
                    placeholder="Batch name"
                    value={batchName}
                    onChange={(e) => setBatchName(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Create Batch
                </button>
              </form>

              <form
                onSubmit={(e) =>
                  void submitCreate(
                    e,
                    'sections',
                    { batchId: sectionBatchId, code: sectionCode, name: sectionName },
                    'Section created.',
                    () => {
                      setSectionCode('');
                      setSectionName('');
                    },
                  )
                }
                className="space-y-3 rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5"
              >
                <h3 className="text-sm font-semibold text-slate-900">Add Section</h3>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={sectionBatchId}
                    onChange={(e) => setSectionBatchId(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  >
                    {overview.batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.code}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Code (e.g. A)"
                    value={sectionCode}
                    onChange={(e) => setSectionCode(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    required
                    placeholder="Name (Section A)"
                    value={sectionName}
                    onChange={(e) => setSectionName(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Create Section
                </button>
              </form>

              <form
                onSubmit={(e) =>
                  void submitCreate(
                    e,
                    'subjects',
                    {
                      departmentId: subjectDepartmentId,
                      code: subjectCode,
                      name: subjectName,
                      creditHours: 3,
                    },
                    'Subject created.',
                    () => {
                      setSubjectCode('');
                      setSubjectName('');
                    },
                  )
                }
                className="space-y-3 rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5"
              >
                <h3 className="text-sm font-semibold text-slate-900">Add Subject</h3>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={subjectDepartmentId}
                    onChange={(e) => setSubjectDepartmentId(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  >
                    {overview.departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.code}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Code (e.g. CST-101)"
                    value={subjectCode}
                    onChange={(e) => setSubjectCode(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    required
                    placeholder="Subject name"
                    value={subjectName}
                    onChange={(e) => setSubjectName(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Create Subject
                </button>
              </form>

              <form
                onSubmit={(e) =>
                  void submitCreate(
                    e,
                    'offerings',
                    {
                      subjectId: offeringSubjectId,
                      termId: offeringTermId,
                      sectionId: offeringSectionId,
                    },
                    'Subject offering created.',
                    () => {},
                  )
                }
                className="space-y-3 rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5"
              >
                <h3 className="text-sm font-semibold text-slate-900">Create Subject Offering</h3>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={offeringSubjectId}
                    onChange={(e) => setOfferingSubjectId(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  >
                    {overview.subjects.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.code} — {sub.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={offeringTermId}
                    onChange={(e) => setOfferingTermId(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  >
                    {overview.terms.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={offeringSectionId}
                    onChange={(e) => setOfferingSectionId(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                  >
                    {overview.sections.map((sec) => (
                      <option key={sec.id} value={sec.id}>
                        {sec.code} ({sec.name})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Create Offering
                </button>
              </form>
            </section>

            <section className="rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5">
              <h2 className="text-sm font-semibold text-slate-900">
                Active Structure Summary — Sessions: {overview.sessions.length} • Terms:{' '}
                {overview.terms.length} • Batches: {overview.batches.length} • Sections:{' '}
                {overview.sections.length} • Subjects: {overview.subjects.length} • Offerings:{' '}
                {overview.offerings.length}
              </h2>
              <ul className="mt-3 divide-y divide-slate-100 text-xs text-slate-700">
                {overview.offerings.map((off) => (
                  <li key={off.id} className="flex items-center justify-between py-2">
                    <span>
                      <strong>{off.subject.code}</strong> {off.subject.name} • {off.term.name} •
                      Section {off.section.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => void toggleActive('offerings', off.id, off.isActive)}
                      className="rounded border border-slate-200 px-2 py-0.5 hover:bg-slate-100"
                    >
                      {off.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
