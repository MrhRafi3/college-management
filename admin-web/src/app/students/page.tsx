'use client';

import {
  ArrowDownUp,
  BadgeCheck,
  BookOpen,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ClipboardCheck,
  Copy,
  ExternalLink,
  GraduationCap,
  LoaderCircle,
  Mail,
  MoreHorizontal,
  RefreshCw,
  Search,
  ShieldAlert,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { AdminShell } from '@/components/admin-shell';
import { ErrorBanner, PaginationControls, StatusBadge } from '@/components/ui/admin-ui';
import {
  proxyFetch,
  type AcademicOverviewPayload,
  type AdminStudentListItem,
  type AdminStudentsResponse,
} from '@/lib/proxy-client';

const STATUS_OPTIONS = [
  { label: 'Incomplete', value: 'INCOMPLETE' },
  { label: 'Pending verification', value: 'PENDING_VERIFICATION' },
  { label: 'Under review', value: 'UNDER_REVIEW' },
  { label: 'Verified', value: 'VERIFIED' },
  { label: 'Rejected', value: 'REJECTED' },
  { label: 'Suspended', value: 'SUSPENDED' },
  { label: 'Deactivated', value: 'DEACTIVATED' },
] as const;

type StudentSort = 'recent' | 'name' | 'student-id' | 'department';

function studentInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function StudentDialog({
  title,
  description,
  onClose,
  children,
}: {
  title: string;
  description: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    dialog
      ?.querySelector<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href]',
      )
      ?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href]',
        ),
      );
      if (!focusable.length) return;
      if (event.shiftKey && document.activeElement === focusable[0]) {
        event.preventDefault();
        focusable.at(-1)?.focus();
      } else if (!event.shiftKey && document.activeElement === focusable.at(-1)) {
        event.preventDefault();
        focusable[0].focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previousFocus?.focus();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#30291f]/45 p-0 backdrop-blur-sm sm:items-center sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-dialog-title"
        aria-describedby="student-dialog-description"
        className="saic-dialog-enter flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[1.75rem] border border-white/70 bg-[#fffdf8] shadow-[0_24px_80px_rgba(47,39,28,.25)] sm:rounded-[1.75rem]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-[var(--saic-border)] bg-white/85 px-5 py-5 backdrop-blur-xl sm:px-7">
          <div className="min-w-0">
            <p className="text-[.65rem] font-bold uppercase tracking-[.19em] text-[var(--saic-sage-dark)]">
              Student profile
            </p>
            <h2
              id="student-dialog-title"
              className="mt-1 text-xl font-semibold tracking-tight text-[var(--saic-brown)]"
            >
              {title}
            </h2>
            <p id="student-dialog-description" className="mt-1 text-sm leading-6 text-slate-600">
              {description}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close student profile"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--saic-border)] bg-white text-slate-600 hover:bg-[var(--saic-surface-muted)] hover:text-[var(--saic-brown)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>
        <div className="overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">{children}</div>
      </div>
    </div>
  );
}

function StudentActions({
  student,
  onView,
  onCopy,
}: {
  student: AdminStudentListItem;
  onView: () => void;
  onCopy: () => void;
}) {
  return (
    <details
      className="student-actions relative"
      onKeyDown={(event) => {
        const menuItems = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'),
        );
        if (event.key === 'Escape') {
          event.preventDefault();
          event.currentTarget.open = false;
          event.currentTarget.querySelector<HTMLElement>('summary')?.focus();
        } else if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && menuItems.length > 0) {
          event.preventDefault();
          const activeIndex = menuItems.indexOf(document.activeElement as HTMLElement);
          const nextIndex =
            event.key === 'ArrowDown'
              ? (activeIndex + 1) % menuItems.length
              : activeIndex <= 0
                ? menuItems.length - 1
                : activeIndex - 1;
          menuItems[nextIndex]?.focus();
        }
      }}
    >
      <summary
        aria-label={`Actions for ${student.fullName}`}
        className="grid h-10 w-10 cursor-pointer list-none place-items-center rounded-xl border border-[var(--saic-border)] bg-white text-slate-500 hover:border-[#aebb86] hover:bg-[var(--saic-surface-muted)] hover:text-[var(--saic-brown)] [&::-webkit-details-marker]:hidden"
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </summary>
      <div
        role="menu"
        className="absolute right-0 top-12 z-20 w-52 rounded-2xl border border-[var(--saic-border)] bg-[#fffdf8] p-1.5 shadow-[0_16px_40px_rgba(71,60,51,.17)]"
      >
        <button
          type="button"
          role="menuitem"
          onClick={(event) => {
            onView();
            event.currentTarget.closest('details')?.removeAttribute('open');
          }}
          className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-medium text-[var(--saic-brown)] hover:bg-[var(--saic-sage-soft)]/60"
        >
          <UserRound className="h-3.5 w-3.5 text-[var(--saic-sage-dark)]" aria-hidden="true" /> View
          student profile
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={(event) => {
            onCopy();
            event.currentTarget.closest('details')?.removeAttribute('open');
          }}
          className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-medium text-[var(--saic-brown)] hover:bg-[var(--saic-sage-soft)]/60"
        >
          <Copy className="h-3.5 w-3.5 text-[var(--saic-sage-dark)]" aria-hidden="true" /> Copy
          student ID
        </button>
        <a
          role="menuitem"
          href={`mailto:${student.email}`}
          className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-[var(--saic-brown)] hover:bg-[var(--saic-sage-soft)]/60"
        >
          <Mail className="h-3.5 w-3.5 text-[var(--saic-sage-dark)]" aria-hidden="true" /> Email
          student
        </a>
        <Link
          role="menuitem"
          href="/verifications"
          className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-xs font-medium text-[var(--saic-brown)] hover:bg-[var(--saic-sage-soft)]/60"
        >
          <ExternalLink className="h-3.5 w-3.5 text-[var(--saic-sage-dark)]" aria-hidden="true" />{' '}
          Verification queue
        </Link>
      </div>
    </details>
  );
}

function SummaryCard({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: number | string;
  tone: 'sage' | 'yellow' | 'rose' | 'cream';
  icon: ReactNode;
}) {
  const tones = {
    sage: 'bg-[var(--saic-sage-soft)] text-[var(--saic-sage-dark)]',
    yellow: 'bg-[#fff2d6] text-[#79571b]',
    rose: 'bg-[#f7e7df] text-[#8a5143]',
    cream: 'bg-[#f2f0e8] text-[var(--saic-brown)]',
  };
  return (
    <div className="rounded-2xl border border-[var(--saic-border)] bg-white/85 p-4 shadow-[0_8px_26px_rgba(71,60,51,.045)] backdrop-blur-xl sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-slate-600">{label}</p>
        <span className={`grid h-9 w-9 place-items-center rounded-xl ${tones[tone]}`}>{icon}</span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight text-[var(--saic-brown)] sm:text-[1.75rem]">
        {value}
      </p>
    </div>
  );
}

function FormField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0 text-xs font-semibold text-[var(--saic-brown)]">
      {label}
      <span className="mt-1.5 block">{children}</span>
    </label>
  );
}

export default function StudentsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [programFilter, setProgramFilter] = useState('');
  const [sortOrder, setSortOrder] = useState<StudentSort>('recent');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [data, setData] = useState<AdminStudentsResponse | null>(null);
  const [overview, setOverview] = useState<AcademicOverviewPayload | null>(null);
  const [selected, setSelected] = useState<AdminStudentListItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [enrollBusy, setEnrollBusy] = useState(false);
  const [enrollBanner, setEnrollBanner] = useState<{
    kind: 'error' | 'success';
    text: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [enrollProgramId, setEnrollProgramId] = useState('');
  const [enrollDeptId, setEnrollDeptId] = useState('');
  const [enrollSessionId, setEnrollSessionId] = useState('');
  const [enrollTermId, setEnrollTermId] = useState('');
  const [enrollBatchId, setEnrollBatchId] = useState('');
  const [enrollSectionId, setEnrollSectionId] = useState('');

  const departments = overview?.departments ?? [];
  const programs = overview?.programs ?? [];

  useEffect(() => {
    let active = true;
    void proxyFetch<AcademicOverviewPayload>('admin/academics/overview').then((response) => {
      if (!active) return;
      if (response.success) {
        setOverview(response.data);
        setOverviewError(null);
      } else {
        setOverviewError(response.error.message);
      }
    });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('limit', '20');
    if (appliedSearch.trim()) params.set('search', appliedSearch.trim());
    if (statusFilter) params.set('accountStatus', statusFilter);
    if (departmentFilter) params.set('departmentId', departmentFilter);
    if (programFilter) params.set('programId', programFilter);

    void proxyFetch<AdminStudentsResponse>(`admin/students?${params.toString()}`).then(
      (response) => {
        if (!active) return;
        if (response.success) {
          setData(response.data);
          setErrorMessage(null);
        } else {
          setData(null);
          setErrorMessage(response.error.message);
        }
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, [appliedSearch, statusFilter, departmentFilter, programFilter, page, reloadKey]);

  const visibleStudents = useMemo(() => {
    const items = [...(data?.items ?? [])];
    switch (sortOrder) {
      case 'name':
        return items.sort((left, right) => left.fullName.localeCompare(right.fullName));
      case 'student-id':
        return items.sort((left, right) => studentId(left).localeCompare(studentId(right)));
      case 'department':
        return items.sort(
          (left, right) =>
            (left.department.code ?? '').localeCompare(right.department.code ?? '') ||
            left.fullName.localeCompare(right.fullName),
        );
      default:
        return items.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
    }
  }, [data?.items, sortOrder]);

  function studentId(student: AdminStudentListItem) {
    return student.verifiedStudentIdNumber ?? student.studentIdNumber;
  }

  const hasFilters = Boolean(
    searchInput || appliedSearch || statusFilter || departmentFilter || programFilter,
  );

  const reload = useCallback(() => {
    setLoading(true);
    setErrorMessage(null);
    setOverviewError(null);
    setReloadKey((key) => key + 1);
  }, []);

  function applySearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextSearch = searchInput.trim();
    if (nextSearch === appliedSearch && page === 1) return;
    setLoading(true);
    setErrorMessage(null);
    setPage(1);
    setAppliedSearch(nextSearch);
  }

  function updateFilter(setter: (value: string) => void, value: string) {
    setLoading(true);
    setErrorMessage(null);
    setPage(1);
    setter(value);
  }

  function clearFilters() {
    const shouldReload = Boolean(
      appliedSearch || statusFilter || departmentFilter || programFilter || page > 1,
    );
    if (shouldReload) {
      setLoading(true);
      setErrorMessage(null);
    }
    setSearchInput('');
    setAppliedSearch('');
    setStatusFilter('');
    setDepartmentFilter('');
    setProgramFilter('');
    setSortOrder('recent');
    setPage(1);
  }

  function selectStudent(student: AdminStudentListItem) {
    setSelected(student);
    setEnrollBanner(null);
    setEnrollProgramId(student.program.id);
    setEnrollDeptId(student.department.id);
    setEnrollSessionId(student.session.id);
    setEnrollTermId(student.term.id);
    setEnrollBatchId(student.batch.id);
    setEnrollSectionId(student.section.id);
  }

  const closeStudentProfile = useCallback(() => {
    if (!enrollBusy) setSelected(null);
  }, [enrollBusy]);

  async function copyStudentId(student: AdminStudentListItem) {
    if (!navigator.clipboard) {
      setToast('Clipboard is unavailable. Student ID: ' + studentId(student));
      return;
    }
    try {
      await navigator.clipboard.writeText(studentId(student));
      setToast('Student ID copied to clipboard.');
    } catch {
      setToast('Could not copy the student ID.');
    }
  }

  async function handleUpdateEnrollment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || enrollBusy) return;
    setEnrollBanner(null);
    setEnrollBusy(true);
    const response = await proxyFetch<{
      program: AdminStudentListItem['program'];
      department: AdminStudentListItem['department'];
      session: AdminStudentListItem['session'];
      term: AdminStudentListItem['term'];
      batch: AdminStudentListItem['batch'];
      section: AdminStudentListItem['section'];
    }>(`admin/students/${selected.profileId}/enrollment`, {
      method: 'PATCH',
      body: JSON.stringify({
        programId: enrollProgramId,
        departmentId: enrollDeptId,
        sessionId: enrollSessionId,
        termId: enrollTermId,
        batchId: enrollBatchId,
        sectionId: enrollSectionId,
      }),
    });
    setEnrollBusy(false);
    if (!response.success) {
      setEnrollBanner({ kind: 'error', text: response.error.message });
      return;
    }
    const updatedStudent: AdminStudentListItem = {
      ...selected,
      program: response.data.program,
      department: response.data.department,
      session: response.data.session,
      term: response.data.term,
      batch: response.data.batch,
      section: response.data.section,
    };
    setSelected(updatedStudent);
    setData((previous) =>
      previous
        ? {
            ...previous,
            items: previous.items.map((item) =>
              item.profileId === selected.profileId ? updatedStudent : item,
            ),
          }
        : previous,
    );
    setEnrollBanner({ kind: 'success', text: 'Student enrollment updated.' });
    setToast('Enrollment saved.');
  }

  const retry = () => {
    setLoading(true);
    setErrorMessage(null);
    setReloadKey((key) => key + 1);
  };

  return (
    <AdminShell>
      <div className="saic-page-enter mx-auto max-w-7xl space-y-6 pb-10 sm:space-y-8">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-xs font-medium text-slate-500"
        >
          <span>Workspace</span>
          <span aria-hidden="true">/</span>
          <span className="text-[var(--saic-sage-dark)]">Students</span>
        </nav>

        <header className="relative isolate overflow-hidden rounded-[1.75rem] bg-[linear-gradient(120deg,#473c33_0%,#586744_54%,#82915b_100%)] px-5 py-6 text-white shadow-[0_22px_60px_rgba(71,60,51,.16)] sm:px-8 sm:py-8 lg:px-10">
          <div
            aria-hidden="true"
            className="absolute -right-14 -top-24 -z-10 h-72 w-72 rounded-full border border-white/10 bg-white/5 blur-[1px]"
          />
          <div
            aria-hidden="true"
            className="absolute right-24 -bottom-32 -z-10 h-64 w-64 rounded-full bg-[#fec868]/15 blur-3xl"
          />
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[.65rem] font-semibold uppercase tracking-[.16em] text-[#fff4d7] backdrop-blur-md">
                <GraduationCap className="h-3.5 w-3.5 text-[#fec868]" aria-hidden="true" /> Student
                services
              </div>
              <h1 className="mt-4 text-3xl font-semibold tracking-[-.045em] text-white sm:text-4xl lg:text-[2.65rem]">
                Student management
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/75 sm:text-base">
                Explore the student directory, review academic placement, and manage enrollment from
                one focused workspace.
              </p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <button
                type="button"
                aria-label="Refresh student directory"
                disabled={loading}
                onClick={reload}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/15 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />{' '}
                Refresh
              </button>
              <Link
                href="/verifications"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#fec868] px-4 text-sm font-bold text-[#473c33] shadow-[0_8px_24px_rgba(254,200,104,.2)] hover:-translate-y-0.5 hover:bg-[#ffd581] active:translate-y-0"
              >
                <ClipboardCheck className="h-4 w-4" aria-hidden="true" /> Verification queue
              </Link>
            </div>
          </div>
          {data?.summary && (
            <div className="mt-8 grid grid-cols-2 gap-3 border-t border-white/15 pt-5 sm:grid-cols-4 sm:gap-4">
              <SummaryCard
                label="All students"
                value={data.summary.total}
                tone="cream"
                icon={<Users className="h-4 w-4" aria-hidden="true" />}
              />
              <SummaryCard
                label="Verified"
                value={data.summary.verified}
                tone="sage"
                icon={<BadgeCheck className="h-4 w-4" aria-hidden="true" />}
              />
              <SummaryCard
                label="Pending review"
                value={data.summary.pendingVerification + data.summary.underReview}
                tone="yellow"
                icon={<CalendarDays className="h-4 w-4" aria-hidden="true" />}
              />
              <SummaryCard
                label="Rejected / restricted"
                value={data.summary.rejected + data.summary.restricted}
                tone="rose"
                icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
              />
            </div>
          )}
          {!data?.summary && loading && (
            <div
              aria-label="Loading student summary"
              className="mt-8 grid grid-cols-2 gap-3 border-t border-white/15 pt-5 sm:grid-cols-4 sm:gap-4"
            >
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-[4.25rem] animate-pulse rounded-2xl border border-white/10 bg-white/10"
                />
              ))}
            </div>
          )}
        </header>

        {errorMessage && <ErrorBanner message={errorMessage} />}

        <section
          className="overflow-hidden rounded-[1.5rem] border border-[var(--saic-border)] bg-white/85 shadow-[0_12px_40px_rgba(71,60,51,.06)] backdrop-blur-xl"
          aria-labelledby="student-directory-title"
          aria-busy={loading}
        >
          <div className="border-b border-[var(--saic-border)] px-5 py-5 sm:px-7">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <p className="text-[.65rem] font-bold uppercase tracking-[.18em] text-[var(--saic-sage-dark)]">
                  Student records
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2
                    id="student-directory-title"
                    className="text-xl font-semibold tracking-tight text-[var(--saic-brown)] sm:text-2xl"
                  >
                    Student directory
                  </h2>
                  <span className="text-xs text-slate-500" aria-live="polite">
                    {loading ? 'Updating records…' : `${data?.pagination.total ?? 0} students`}
                  </span>
                </div>
              </div>
              <form
                onSubmit={applySearch}
                className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:flex xl:flex-wrap"
              >
                <label className="relative min-w-0 sm:col-span-2 xl:w-72 xl:flex-none">
                  <span className="sr-only">Search students</span>
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    aria-label="Search students"
                    value={searchInput}
                    onChange={(event) => setSearchInput(event.target.value)}
                    placeholder="Name, email, or student ID…"
                    className="h-11 w-full rounded-xl border border-[var(--saic-border)] bg-[#fffdf8] pl-10 pr-3 text-sm text-[var(--saic-brown)] placeholder:text-slate-400 focus:border-[var(--saic-sage)] focus:ring-4 focus:ring-[#8d9f5e]/10"
                  />
                </label>
                <FilterSelect
                  ariaLabel="Filter by program"
                  value={programFilter}
                  onChange={(value) => updateFilter(setProgramFilter, value)}
                  placeholder="All programs"
                >
                  {programs.map((program) => (
                    <option key={program.id} value={program.id}>
                      {program.code} · {program.name}
                    </option>
                  ))}
                </FilterSelect>
                <FilterSelect
                  ariaLabel="Filter by department"
                  value={departmentFilter}
                  onChange={(value) => updateFilter(setDepartmentFilter, value)}
                  placeholder="All departments"
                >
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.code} · {department.name}
                    </option>
                  ))}
                </FilterSelect>
                <FilterSelect
                  ariaLabel="Filter by verification status"
                  value={statusFilter}
                  onChange={(value) => updateFilter(setStatusFilter, value)}
                  placeholder="All statuses"
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </FilterSelect>
                <FilterSelect
                  ariaLabel="Sort current page"
                  value={sortOrder}
                  onChange={(value) => setSortOrder(value as StudentSort)}
                  placeholder="Sort current page"
                  icon={<ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  <option value="recent">Most recently added</option>
                  <option value="name">Student name</option>
                  <option value="student-id">Student ID</option>
                  <option value="department">Department</option>
                </FilterSelect>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--saic-sage-dark)] px-4 text-xs font-semibold text-white hover:bg-[#566833] disabled:opacity-60"
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" /> Search
                </button>
                {(hasFilters || sortOrder !== 'recent' || page > 1) && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="min-h-11 rounded-xl border border-[var(--saic-border)] bg-white px-3 text-xs font-semibold text-[var(--saic-brown)] hover:bg-[var(--saic-surface-muted)]"
                  >
                    Clear filters
                  </button>
                )}
              </form>
            </div>
            {hasFilters && (
              <p className="mt-3 border-t border-[var(--saic-border)] pt-3 text-xs text-slate-500">
                Filters apply to the directory results. Sorting applies to this page only; the
                directory API does not provide server-side sorting.
              </p>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="h-36 animate-pulse rounded-2xl bg-[var(--saic-surface-subtle)] md:h-20"
                />
              ))}
            </div>
          ) : errorMessage ? (
            <div className="m-5 rounded-2xl border border-dashed border-[var(--saic-border-strong)] bg-[var(--saic-surface-muted)] px-5 py-10 text-center sm:m-7">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-[var(--saic-sage-dark)] shadow-sm">
                <RefreshCw className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[var(--saic-brown)]">
                Student records are temporarily unavailable
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-600">
                Check your connection and retry the current directory request.
              </p>
              <button
                type="button"
                onClick={retry}
                className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--saic-sage-dark)] px-4 text-sm font-semibold text-white hover:bg-[#566833]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
              </button>
            </div>
          ) : !data || data.items.length === 0 ? (
            <div className="m-5 rounded-2xl border border-dashed border-[var(--saic-border-strong)] bg-[linear-gradient(135deg,#fffdf8,#f2f4e9)] px-5 py-11 text-center sm:m-7">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white text-[var(--saic-sage-dark)] shadow-sm">
                <GraduationCap className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-base font-semibold text-[var(--saic-brown)]">
                No students match these filters
              </h3>
              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-600">
                Adjust your search or academic filters to find student records.
              </p>
              {hasFilters ? (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-4 min-h-10 rounded-xl border border-[var(--saic-border-strong)] bg-white px-4 text-sm font-semibold text-[var(--saic-brown)] hover:bg-[var(--saic-surface-muted)]"
                >
                  Clear filters
                </button>
              ) : (
                <Link
                  href="/verifications"
                  className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--saic-sage-dark)] px-4 text-sm font-semibold text-white hover:bg-[#566833]"
                >
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" /> Verification queue
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto xl:block">
                <table className="min-w-[58rem] text-left text-sm">
                  <thead>
                    <tr>
                      <th scope="col">Student</th>
                      <th scope="col">Student ID</th>
                      <th scope="col">Program / department</th>
                      <th scope="col">Cohort</th>
                      <th scope="col">Status</th>
                      <th scope="col" className="text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleStudents.map((student) => (
                      <tr
                        key={student.profileId}
                        className={`transition-colors ${selected?.profileId === student.profileId ? 'bg-[var(--saic-sage-soft)]/45' : 'hover:bg-[var(--saic-sage-soft)]/25'}`}
                      >
                        <td>
                          <div className="flex min-w-56 items-center gap-3">
                            <span
                              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[linear-gradient(145deg,#e9eedf,#dce5cb)] text-xs font-bold text-[var(--saic-sage-dark)]"
                              aria-hidden="true"
                            >
                              {studentInitials(student.fullName)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[var(--saic-brown)]">
                                {student.fullName}
                              </p>
                              <p className="mt-0.5 truncate text-xs text-slate-500">
                                {student.email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="rounded-lg bg-[var(--saic-surface-muted)] px-2.5 py-1 font-mono text-xs font-semibold text-[var(--saic-brown)]">
                            {studentId(student)}
                          </span>
                        </td>
                        <td>
                          <p className="font-medium text-[var(--saic-brown)]">
                            {student.program.code}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {student.department.code} · {student.department.name}
                          </p>
                        </td>
                        <td>
                          <p className="text-xs font-medium text-[var(--saic-brown)]">
                            {student.batch.code} · {student.section.code}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {student.session.code} · {student.term.name}
                          </p>
                        </td>
                        <td>
                          <StatusBadge status={student.accountStatus} />
                        </td>
                        <td>
                          <div className="flex justify-end">
                            <StudentActions
                              student={student}
                              onView={() => selectStudent(student)}
                              onCopy={() => void copyStudentId(student)}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul
                className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 xl:hidden"
                aria-label="Student records"
              >
                {visibleStudents.map((student) => (
                  <li
                    key={student.profileId}
                    className={`min-w-0 rounded-2xl border bg-white p-4 shadow-[0_6px_22px_rgba(71,60,51,.035)] transition ${selected?.profileId === student.profileId ? 'border-[#9bab72] ring-2 ring-[#8d9f5e]/10' : 'border-[var(--saic-border)]'}`}
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[linear-gradient(145deg,#e9eedf,#dce5cb)] text-xs font-bold text-[var(--saic-sage-dark)]"
                        aria-hidden="true"
                      >
                        {studentInitials(student.fullName)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-semibold text-[var(--saic-brown)]">
                          {student.fullName}
                        </h3>
                        <p className="mt-1 truncate text-xs text-slate-500">{student.email}</p>
                      </div>
                      <StudentActions
                        student={student}
                        onView={() => selectStudent(student)}
                        onCopy={() => void copyStudentId(student)}
                      />
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--saic-border)] pt-3">
                      <span className="rounded-lg bg-[var(--saic-surface-muted)] px-2.5 py-1 font-mono text-[.68rem] font-semibold text-[var(--saic-brown)]">
                        {studentId(student)}
                      </span>
                      <StatusBadge status={student.accountStatus} />
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="text-slate-500">Program</p>
                        <p className="mt-1 truncate font-semibold text-[var(--saic-brown)]">
                          {student.program.code} · {student.department.code}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-slate-500">Cohort</p>
                        <p className="mt-1 truncate font-semibold text-[var(--saic-brown)]">
                          {student.batch.code} · {student.section.code}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectStudent(student)}
                      className="mt-4 min-h-10 w-full rounded-xl bg-[var(--saic-sage-dark)] px-3 text-xs font-semibold text-white hover:bg-[#566833]"
                    >
                      View profile
                    </button>
                  </li>
                ))}
              </ul>
              <PaginationControls
                page={data.pagination.page}
                totalPages={data.pagination.totalPages}
                total={data.pagination.total}
                onPageChange={(nextPage) => {
                  setLoading(true);
                  setErrorMessage(null);
                  setPage(nextPage);
                }}
              />
            </>
          )}
        </section>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed right-4 top-4 z-[60] flex max-w-sm items-start gap-3 rounded-2xl border border-[var(--saic-border)] bg-white/95 p-4 text-sm text-[var(--saic-brown)] shadow-[0_18px_50px_rgba(71,60,51,.2)] backdrop-blur-xl sm:right-6 sm:top-6"
        >
          <Check
            className="mt-0.5 h-4 w-4 shrink-0 text-[var(--saic-sage-dark)]"
            aria-hidden="true"
          />
          <span>{toast}</span>
        </div>
      )}

      {selected && (
        <StudentDialog
          title={selected.fullName}
          description="Review student identity, verification, and academic placement."
          onClose={closeStudentProfile}
        >
          <div className="space-y-6">
            <section className="flex flex-col gap-4 rounded-2xl bg-[linear-gradient(120deg,#f2f4e9,#fffdf8)] p-4 sm:flex-row sm:items-center sm:p-5">
              <span
                className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(145deg,#dce5cb,#cbd8ae)] text-base font-bold text-[var(--saic-sage-dark)] ring-1 ring-inset ring-white/80"
                aria-hidden="true"
              >
                {studentInitials(selected.fullName)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-base font-semibold text-[var(--saic-brown)]">
                  {selected.fullName}
                </p>
                <p className="mt-1 flex min-w-0 items-center gap-1.5 truncate text-sm text-slate-600">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                  {selected.email}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {selected.phone || 'No phone number on record'}
                </p>
              </div>
              <StatusBadge status={selected.accountStatus} />
            </section>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[.9fr_1.1fr]">
              <section className="rounded-2xl border border-[var(--saic-border)] bg-white/80 p-4 sm:p-5">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--saic-brown)]">
                  <UserRound className="h-4 w-4 text-[var(--saic-sage-dark)]" aria-hidden="true" />{' '}
                  Identity &amp; verification
                </h3>
                <dl className="mt-4 space-y-3 text-xs">
                  <ProfileValue label="Student ID" value={studentId(selected)} />
                  <ProfileValue
                    label="Account state"
                    value={selected.isActive ? 'Active account' : 'Inactive account'}
                  />
                  <ProfileValue
                    label="Joined"
                    value={new Date(selected.createdAt).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  />
                </dl>
                {selected.latestVerification && (
                  <div className="mt-4 rounded-xl border border-[#ecd9ab] bg-[#fff8e7] p-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold text-[var(--saic-brown)]">
                        Latest verification · Attempt {selected.latestVerification.attemptNumber}
                      </p>
                      <StatusBadge status={selected.latestVerification.status} />
                    </div>
                    {selected.latestVerification.rejectionReason && (
                      <p className="mt-2 leading-5 text-[#8a5143]">
                        Reason: {selected.latestVerification.rejectionReason}
                      </p>
                    )}
                    {selected.latestVerification.reviewedAtUtc && (
                      <p className="mt-2 text-slate-500">
                        Reviewed{' '}
                        {new Date(selected.latestVerification.reviewedAtUtc).toLocaleDateString()}
                      </p>
                    )}
                    <Link
                      href="/verifications"
                      className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#e6d5aa] bg-white px-3 font-semibold text-[var(--saic-brown)] hover:bg-[#fffdf7]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Open verification
                      queue
                    </Link>
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-[var(--saic-border)] bg-white/80 p-4 sm:p-5">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[var(--saic-brown)]">
                  <BookOpen className="h-4 w-4 text-[var(--saic-sage-dark)]" aria-hidden="true" />{' '}
                  Academic placement
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <AcademicValue label="Program" value={selected.program.name} />
                  <AcademicValue label="Department" value={selected.department.name} />
                  <AcademicValue label="Session" value={selected.session.name} />
                  <AcademicValue label="Term" value={selected.term.name} />
                  <AcademicValue label="Batch" value={selected.batch.name} />
                  <AcademicValue label="Section" value={selected.section.name} />
                </div>
              </section>
            </div>

            {overviewError && (
              <ErrorBanner message={`Academic options could not be loaded: ${overviewError}`} />
            )}
            {overview ? (
              <form
                onSubmit={(event) => void handleUpdateEnrollment(event)}
                className="rounded-2xl border border-[var(--saic-border)] bg-[linear-gradient(140deg,#fffdf8,#f7f8f1)] p-4 sm:p-5"
              >
                <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-[.63rem] font-bold uppercase tracking-[.16em] text-[var(--saic-sage-dark)]">
                      Enrollment editor
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-[var(--saic-brown)]">
                      Update academic placement
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500">Changes are saved to the student record.</p>
                </div>
                {enrollBanner && (
                  <div className="mt-4">
                    <ErrorBanner kind={enrollBanner.kind} message={enrollBanner.text} />
                  </div>
                )}
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <FormField label="Program">
                    <select
                      aria-label="Enrollment Program"
                      required
                      value={enrollProgramId}
                      onChange={(event) => {
                        const nextProgramId = event.target.value;
                        setEnrollProgramId(nextProgramId);
                        const firstDepartment = overview.departments.find(
                          (department) => department.programId === nextProgramId,
                        );
                        setEnrollDeptId(firstDepartment?.id ?? '');
                        setEnrollBatchId('');
                        setEnrollSectionId('');
                      }}
                      className="h-11 w-full min-w-0 rounded-xl border border-[var(--saic-border-strong)] bg-white px-3 text-sm text-[var(--saic-brown)]"
                    >
                      {overview.programs.map((program) => (
                        <option key={program.id} value={program.id}>
                          {program.code} · {program.name}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FormField label="Department">
                    <select
                      aria-label="Enrollment Department"
                      required
                      value={enrollDeptId}
                      onChange={(event) => {
                        setEnrollDeptId(event.target.value);
                        setEnrollBatchId('');
                        setEnrollSectionId('');
                      }}
                      className="h-11 w-full min-w-0 rounded-xl border border-[var(--saic-border-strong)] bg-white px-3 text-sm text-[var(--saic-brown)]"
                    >
                      <option value="">Select department</option>
                      {overview.departments
                        .filter(
                          (department) =>
                            !enrollProgramId || department.programId === enrollProgramId,
                        )
                        .map((department) => (
                          <option key={department.id} value={department.id}>
                            {department.code} · {department.name}
                          </option>
                        ))}
                    </select>
                  </FormField>
                  <FormField label="Session">
                    <select
                      aria-label="Enrollment Session"
                      required
                      value={enrollSessionId}
                      onChange={(event) => {
                        const nextSessionId = event.target.value;
                        setEnrollSessionId(nextSessionId);
                        const firstTerm = overview.terms.find(
                          (term) => term.sessionId === nextSessionId,
                        );
                        setEnrollTermId(firstTerm?.id ?? '');
                        setEnrollBatchId('');
                        setEnrollSectionId('');
                      }}
                      className="h-11 w-full min-w-0 rounded-xl border border-[var(--saic-border-strong)] bg-white px-3 text-sm text-[var(--saic-brown)]"
                    >
                      {overview.sessions.map((session) => (
                        <option key={session.id} value={session.id}>
                          {session.code} · {session.name}
                        </option>
                      ))}
                    </select>
                  </FormField>
                  <FormField label="Term">
                    <select
                      aria-label="Enrollment Term"
                      required
                      value={enrollTermId}
                      onChange={(event) => setEnrollTermId(event.target.value)}
                      className="h-11 w-full min-w-0 rounded-xl border border-[var(--saic-border-strong)] bg-white px-3 text-sm text-[var(--saic-brown)]"
                    >
                      <option value="">Select term</option>
                      {overview.terms
                        .filter((term) => !enrollSessionId || term.sessionId === enrollSessionId)
                        .map((term) => (
                          <option key={term.id} value={term.id}>
                            {term.name}
                          </option>
                        ))}
                    </select>
                  </FormField>
                  <FormField label="Batch">
                    <select
                      aria-label="Enrollment Batch"
                      required
                      value={enrollBatchId}
                      onChange={(event) => {
                        setEnrollBatchId(event.target.value);
                        setEnrollSectionId('');
                      }}
                      className="h-11 w-full min-w-0 rounded-xl border border-[var(--saic-border-strong)] bg-white px-3 text-sm text-[var(--saic-brown)]"
                    >
                      <option value="">Select batch</option>
                      {overview.batches
                        .filter(
                          (batch) =>
                            (!enrollDeptId || batch.departmentId === enrollDeptId) &&
                            (!enrollSessionId || batch.sessionId === enrollSessionId),
                        )
                        .map((batch) => (
                          <option key={batch.id} value={batch.id}>
                            {batch.code} · {batch.name}
                          </option>
                        ))}
                    </select>
                  </FormField>
                  <FormField label="Section">
                    <select
                      aria-label="Enrollment Section"
                      required
                      value={enrollSectionId}
                      onChange={(event) => setEnrollSectionId(event.target.value)}
                      className="h-11 w-full min-w-0 rounded-xl border border-[var(--saic-border-strong)] bg-white px-3 text-sm text-[var(--saic-brown)]"
                    >
                      <option value="">Select section</option>
                      {overview.sections
                        .filter((section) => !enrollBatchId || section.batchId === enrollBatchId)
                        .map((section) => (
                          <option key={section.id} value={section.id}>
                            {section.code} · {section.name}
                          </option>
                        ))}
                    </select>
                  </FormField>
                </div>
                <div className="mt-5 flex flex-col-reverse gap-2 border-t border-[var(--saic-border)] pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    disabled={enrollBusy}
                    onClick={closeStudentProfile}
                    className="min-h-11 rounded-xl border border-[var(--saic-border-strong)] bg-white px-5 text-sm font-semibold text-[var(--saic-brown)] hover:bg-[var(--saic-surface-muted)] disabled:opacity-50"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={
                      enrollBusy ||
                      !enrollProgramId ||
                      !enrollDeptId ||
                      !enrollSessionId ||
                      !enrollTermId ||
                      !enrollBatchId ||
                      !enrollSectionId
                    }
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--saic-sage-dark)] px-5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(101,120,61,.18)] hover:bg-[#566833] disabled:cursor-not-allowed disabled:opacity-55"
                  >
                    {enrollBusy ? (
                      <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    )}
                    {enrollBusy ? 'Saving enrollment…' : 'Save enrollment'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="rounded-2xl border border-dashed border-[var(--saic-border-strong)] bg-[var(--saic-surface-muted)] p-5 text-center">
                <p className="text-sm text-slate-600">
                  Enrollment editing needs current academic options.
                </p>
                <button
                  type="button"
                  onClick={reload}
                  className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl border border-[var(--saic-border)] bg-white px-4 text-xs font-semibold text-[var(--saic-brown)] hover:bg-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Retry academic options
                </button>
              </div>
            )}
          </div>
        </StudentDialog>
      )}
    </AdminShell>
  );
}

function FilterSelect({
  ariaLabel,
  value,
  onChange,
  placeholder,
  icon,
  children,
}: {
  ariaLabel: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="relative min-w-0">
      <span className="sr-only">{ariaLabel}</span>
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
        {icon ?? <Building2 className="h-3.5 w-3.5" aria-hidden="true" />}
      </span>
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-full min-w-0 appearance-none rounded-xl border border-[var(--saic-border)] bg-white pl-9 pr-9 text-xs font-medium text-[var(--saic-brown)] sm:min-w-36 xl:min-w-40"
      >
        <option value="">{placeholder}</option>
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
        aria-hidden="true"
      />
    </label>
  );
}

function ProfileValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <dt className="text-slate-500">{label}</dt>
      <dd className="break-words text-right font-semibold text-[var(--saic-brown)]">{value}</dd>
    </div>
  );
}

function AcademicValue({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl bg-[var(--saic-surface-muted)] p-3">
      <p className="text-[.62rem] font-semibold uppercase tracking-[.08em] text-slate-500">
        {label}
      </p>
      <p className="mt-1 break-words text-xs font-semibold text-[var(--saic-brown)]">{value}</p>
    </div>
  );
}
