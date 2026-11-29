'use client';

import { Award, Plus } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AdminShell } from '@/components/admin-shell';
import {
  ConfirmDialog,
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PageHeader,
  StatusBadge,
} from '@/components/ui/admin-ui';
import {
  proxyFetch,
  type AcademicOverviewPayload,
  type ExamDetailPayload,
  type ExamItem,
  type GradingScaleItem,
} from '@/lib/proxy-client';

export default function ResultsPage() {
  const [overview, setOverview] = useState<AcademicOverviewPayload | null>(null);
  const [scales, setScales] = useState<GradingScaleItem[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [selectedDetail, setSelectedDetail] = useState<ExamDetailPayload | null>(null);
  const [markInputs, setMarkInputs] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);

  const [scaleProgramId, setScaleProgramId] = useState('');
  const [scaleName, setScaleName] = useState('');
  const [bandMin, setBandMin] = useState('80');
  const [bandMax, setBandMax] = useState('100');
  const [bandLetter, setBandLetter] = useState('A+');
  const [bandPoint, setBandPoint] = useState('4.00');

  const [examOfferingId, setExamOfferingId] = useState('');
  const [examTitle, setExamTitle] = useState('');
  const [examScaleId, setExamScaleId] = useState('');
  const [examDate, setExamDate] = useState('');
  const [examVenue, setExamVenue] = useState('');
  const [compName, setCompName] = useState('Final Exam');
  const [compMax, setCompMax] = useState('100');

  const [pendingAction, setPendingAction] = useState<{
    id: string;
    kind: 'review' | 'publish' | 'archive';
    title: string;
  } | null>(null);

  const reloadAll = useCallback(async () => {
    const [sRes, eRes] = await Promise.all([
      proxyFetch<GradingScaleItem[]>('admin/grading-scales'),
      proxyFetch<ExamItem[]>('admin/exams'),
    ]);
    if (sRes.success) setScales(sRes.data);
    if (eRes.success) setExams(eRes.data);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      proxyFetch<AcademicOverviewPayload>('admin/academics/overview'),
      proxyFetch<GradingScaleItem[]>('admin/grading-scales'),
      proxyFetch<ExamItem[]>('admin/exams'),
    ]).then(([aRes, sRes, eRes]) => {
      if (!active) return;
      if (aRes.success) {
        setOverview(aRes.data);
        setScaleProgramId(aRes.data.programs[0]?.id ?? '');
        setExamOfferingId(aRes.data.offerings[0]?.id ?? '');
      }
      if (sRes.success) setScales(sRes.data);
      if (eRes.success) setExams(eRes.data);
      else setBanner({ kind: 'error', text: eRes.error.message });
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreateScale(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBanner(null);
    setBusy(true);
    const res = await proxyFetch<GradingScaleItem>('admin/grading-scales', {
      method: 'POST',
      body: JSON.stringify({
        programId: scaleProgramId,
        name: scaleName.trim(),
        bands: [
          {
            minPercentage: Number(bandMin),
            maxPercentage: Number(bandMax),
            letterGrade: bandLetter.trim(),
            gradePoint: Number(bandPoint),
          },
        ],
      }),
    });
    setBusy(false);
    if (!res.success) {
      setBanner({ kind: 'error', text: res.error.message });
      return;
    }
    setScaleName('');
    setBanner({ kind: 'success', text: 'Configurable grading scale created.' });
    await reloadAll();
  }

  async function handleCreateExam(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBanner(null);
    setBusy(true);
    const res = await proxyFetch<ExamItem>('admin/exams', {
      method: 'POST',
      body: JSON.stringify({
        subjectOfferingId: examOfferingId,
        title: examTitle.trim(),
        gradingScaleId: examScaleId || undefined,
        examDateUtc: examDate ? new Date(examDate).toISOString() : undefined,
        venue: examVenue.trim() || undefined,
        components: [{ name: compName.trim(), maxMarks: Number(compMax), sequenceOrder: 1 }],
      }),
    });
    setBusy(false);
    if (!res.success) {
      setBanner({ kind: 'error', text: res.error.message });
      return;
    }
    setExamTitle('');
    setExamDate('');
    setExamVenue('');
    setBanner({ kind: 'success', text: 'Exam created as DRAFT.' });
    await reloadAll();
  }

  async function inspectExam(examId: string) {
    setBanner(null);
    const res = await proxyFetch<ExamDetailPayload>(`exams/${examId}`);
    if (!res.success) {
      setBanner({ kind: 'error', text: res.error.message });
      return;
    }
    setSelectedDetail(res.data);
    const map: Record<string, string> = {};
    for (const m of res.data.exam.marks) {
      map[`${m.examComponentId}:${m.studentProfileId}`] = String(m.marksObtained);
    }
    setMarkInputs(map);
  }

  async function saveMarks() {
    if (!selectedDetail) return;
    setBanner(null);
    const entries: Array<{
      examComponentId: string;
      studentProfileId: string;
      marksObtained: number;
    }> = [];

    for (const student of selectedDetail.students) {
      for (const comp of selectedDetail.exam.components) {
        const raw = markInputs[`${comp.id}:${student.id}`];
        if (raw !== undefined && raw.trim() !== '') {
          const val = Number(raw);
          if (!Number.isFinite(val) || val < 0 || val > Number(comp.maxMarks)) {
            setBanner({
              kind: 'error',
              text: `Invalid marks for ${student.studentIdNumber} in ${comp.name} (0–${comp.maxMarks}).`,
            });
            return;
          }
          entries.push({
            examComponentId: comp.id,
            studentProfileId: student.id,
            marksObtained: val,
          });
        }
      }
    }

    if (entries.length === 0) {
      setBanner({ kind: 'error', text: 'Enter at least one student mark before saving.' });
      return;
    }

    setBusy(true);
    const res = await proxyFetch<unknown>(`exams/${selectedDetail.exam.id}/marks`, {
      method: 'POST',
      body: JSON.stringify({ marks: entries }),
    });
    setBusy(false);
    if (!res.success) {
      setBanner({ kind: 'error', text: res.error.message });
      return;
    }
    setBanner({ kind: 'success', text: `Saved ${entries.length} mark entries.` });
    await inspectExam(selectedDetail.exam.id);
    await reloadAll();
  }

  async function executeStatusChange() {
    if (!pendingAction) return;
    setBusy(true);
    const res = await proxyFetch<ExamItem>(
      `admin/exams/${pendingAction.id}/${pendingAction.kind}`,
      { method: 'POST' },
    );
    setBusy(false);
    setPendingAction(null);
    if (!res.success) {
      setBanner({ kind: 'error', text: res.error.message });
      return;
    }
    setBanner({ kind: 'success', text: `Exam status updated to ${res.data.status}.` });
    await reloadAll();
    if (selectedDetail?.exam.id === res.data.id) {
      await inspectExam(res.data.id);
    }
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          breadcrumbs={[{ label: 'Overview', href: '/' }, { label: 'Exams & Results' }]}
          icon={<Award className="h-6 w-6 text-slate-700" aria-hidden="true" />}
          title="Exams, Configurable Grading & Results"
          description="Configure Diploma/BSc grading scales, create subject exams, review mark sheets, and publish immutable student results."
        />

        {banner && <ErrorBanner kind={banner.kind} message={banner.text} />}

        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <form
                onSubmit={(e) => void handleCreateScale(e)}
                className="space-y-3 rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5"
              >
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Configure Program Grading Scale ({scales.length})</span>
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Scale Program"
                    value={scaleProgramId}
                    onChange={(e) => setScaleProgramId(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {(overview?.programs ?? []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} — {p.name}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    placeholder="Scale name (e.g. Diploma 4.00)"
                    value={scaleName}
                    onChange={(e) => setScaleName(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div className="grid grid-cols-4 gap-2 text-xs">
                  <input
                    required
                    type="number"
                    placeholder="Min %"
                    value={bandMin}
                    onChange={(e) => setBandMin(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2 py-1.5"
                  />
                  <input
                    required
                    type="number"
                    placeholder="Max %"
                    value={bandMax}
                    onChange={(e) => setBandMax(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2 py-1.5"
                  />
                  <input
                    required
                    placeholder="Grade (A+)"
                    value={bandLetter}
                    onChange={(e) => setBandLetter(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2 py-1.5"
                  />
                  <input
                    required
                    type="number"
                    step="0.01"
                    placeholder="GPA"
                    value={bandPoint}
                    onChange={(e) => setBandPoint(e.target.value)}
                    className="rounded-lg border border-slate-300 px-2 py-1.5"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  Save Grading Scale
                </button>
              </form>

              <form
                onSubmit={(e) => void handleCreateExam(e)}
                className="space-y-3 rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5"
              >
                <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Create Exam</span>
                </h2>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="Exam Offering"
                    value={examOfferingId}
                    onChange={(e) => setExamOfferingId(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {(overview?.offerings ?? []).map((off) => (
                      <option key={off.id} value={off.id}>
                        {off.subject.code} • Sec {off.section.code} ({off.term.name})
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Grading Scale"
                    value={examScaleId}
                    onChange={(e) => setExamScaleId(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="">No grading scale (marks only)</option>
                    {scales.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.program.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <input
                    required
                    placeholder="Exam title (e.g. Midterm 2026)"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5"
                  />
                  <input
                    required
                    placeholder="Component (e.g. Written)"
                    value={compName}
                    onChange={(e) => setCompName(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5"
                  />
                  <input
                    required
                    type="number"
                    min={1}
                    placeholder="Max Marks"
                    value={compMax}
                    onChange={(e) => setCompMax(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <input
                    aria-label="Exam Date & Time"
                    type="datetime-local"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5"
                  />
                  <input
                    aria-label="Exam Venue"
                    placeholder="Room / Venue (e.g. Room 302)"
                    value={examVenue}
                    onChange={(e) => setExamVenue(e.target.value)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                >
                  Create Draft Exam
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <section className="rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] lg:col-span-6">
                <div className="border-b border-[var(--saic-border)] px-5 py-3.5">
                  <h2 className="text-sm font-semibold text-slate-900">Exams ({exams.length})</h2>
                </div>
                {exams.length === 0 ? (
                  <div className="p-5">
                    <EmptyState
                      title="No Exams Configured"
                      description="Create an exam above to configure components, enter marks, and publish results."
                    />
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-200 text-xs">
                    {exams.map((ex) => (
                      <li key={ex.id} className="space-y-2 px-5 py-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-semibold text-slate-900">{ex.title}</p>
                            <p className="text-slate-600">
                              {ex.subject.code} • {ex.section.name} • {ex.term.name}
                              {ex.venue ? ` • ${ex.venue}` : ''}
                              {ex.examDateUtc
                                ? ` • ${new Date(ex.examDateUtc).toLocaleDateString(undefined, {
                                    timeZone: 'Asia/Dhaka',
                                  })}`
                                : ''}
                            </p>
                          </div>
                          <StatusBadge status={ex.status} />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => void inspectExam(ex.id)}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Marks Sheet
                          </button>
                          {ex.status === 'DRAFT' && (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({ id: ex.id, kind: 'review', title: ex.title })
                              }
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Move to Review
                            </button>
                          )}
                          {(ex.status === 'DRAFT' || ex.status === 'REVIEW') && (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({ id: ex.id, kind: 'publish', title: ex.title })
                              }
                              className="rounded-lg bg-emerald-700 px-2.5 py-1 font-medium text-white hover:bg-emerald-800"
                            >
                              Publish Results
                            </button>
                          )}
                          {ex.status !== 'ARCHIVED' && (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({ id: ex.id, kind: 'archive', title: ex.title })
                              }
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Archive
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5 lg:col-span-6">
                {!selectedDetail ? (
                  <div className="py-12 text-center text-sm text-slate-500">
                    Select an exam to view or enter student component marks.
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-slate-900">
                          {selectedDetail.exam.title}
                        </h3>
                        <p className="text-xs text-slate-600">
                          {selectedDetail.exam.subject.code} •{' '}
                          {selectedDetail.exam.gradingScale
                            ? `Scale: ${selectedDetail.exam.gradingScale.name}`
                            : 'Marks only (no grading scale linked)'}
                        </p>
                      </div>
                      <StatusBadge status={selectedDetail.exam.status} />
                    </div>

                    {selectedDetail.students.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No verified students enrolled in this section.
                      </p>
                    ) : (
                      <div className="space-y-2 text-xs">
                        {selectedDetail.students.map((st) => (
                          <div
                            key={st.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-2.5"
                          >
                            <div>
                              <p className="font-medium text-slate-900">{st.user.fullName}</p>
                              <p className="text-slate-500">{st.studentIdNumber}</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {selectedDetail.exam.components.map((comp) => (
                                <label key={comp.id} className="flex items-center gap-1">
                                  <span className="text-slate-600">
                                    {comp.name} (/{comp.maxMarks}):
                                  </span>
                                  <input
                                    type="number"
                                    min={0}
                                    max={Number(comp.maxMarks)}
                                    disabled={
                                      selectedDetail.exam.status === 'PUBLISHED' ||
                                      selectedDetail.exam.status === 'ARCHIVED'
                                    }
                                    value={markInputs[`${comp.id}:${st.id}`] ?? ''}
                                    onChange={(e) =>
                                      setMarkInputs((prev) => ({
                                        ...prev,
                                        [`${comp.id}:${st.id}`]: e.target.value,
                                      }))
                                    }
                                    className="w-20 rounded border border-slate-300 px-2 py-1 disabled:bg-slate-100"
                                  />
                                </label>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {selectedDetail.exam.status !== 'PUBLISHED' &&
                      selectedDetail.exam.status !== 'ARCHIVED' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void saveMarks()}
                          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
                        >
                          Save Marks
                        </button>
                      )}
                  </div>
                )}
              </section>
            </div>
          </div>
        )}

        <ConfirmDialog
          open={pendingAction !== null}
          busy={busy}
          title={`Confirm Exam ${pendingAction?.kind ?? ''}`}
          message={
            pendingAction?.kind === 'publish'
              ? `Publish "${pendingAction.title}"? Published results become read-only for students and marks cannot be modified.`
              : `Proceed with ${pendingAction?.kind ?? ''} for "${pendingAction?.title ?? ''}"?`
          }
          confirmLabel="Confirm"
          onCancel={() => setPendingAction(null)}
          onConfirm={() => void executeStatusChange()}
        />
      </div>
    </AdminShell>
  );
}
