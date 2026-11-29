'use client';

import {
  ArrowDownUp,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleUserRound,
  ClipboardList,
  LoaderCircle,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { AdminShell } from '@/components/admin-shell';
import { ErrorBanner, StatusBadge } from '@/components/ui/admin-ui';
import {
  TEACHER_ASSIGNABLE_PERMISSIONS,
  proxyFetch,
  type AcademicOverviewPayload,
  type TeacherListItem,
} from '@/lib/proxy-client';

interface ProvisionResponse {
  teacherProfileId: string;
  inviteToken: string | null;
}

type Offering = AcademicOverviewPayload['offerings'][number];
type TeacherSort = 'name' | 'department' | 'assignments';

function toggleValue(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function teacherInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function TeacherDialog({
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
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const firstFocusable = dialog?.querySelector<HTMLElement>(
      'input:not(:disabled), select:not(:disabled), button:not(:disabled), textarea:not(:disabled)',
    );
    firstFocusable?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
      if (event.key !== 'Tab' || !dialog) return;
      const focusable = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'input:not(:disabled), select:not(:disabled), button:not(:disabled), textarea:not(:disabled)',
        ),
      );
      if (focusable.length === 0) return;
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
        aria-labelledby="teacher-dialog-title"
        aria-describedby="teacher-dialog-description"
        className="saic-dialog-enter flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-[1.75rem] border border-white/70 bg-[#fffdf8] shadow-[0_24px_80px_rgba(47,39,28,.25)] sm:rounded-[1.75rem]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--saic-border)] bg-white/80 px-5 py-5 sm:px-7">
          <div className="min-w-0">
            <p className="text-[.65rem] font-bold uppercase tracking-[.2em] text-[var(--saic-sage-dark)]">
              Faculty workspace
            </p>
            <h2 id="teacher-dialog-title" className="mt-1 text-xl font-semibold tracking-tight text-[var(--saic-brown)]">
              {title}
            </h2>
            <p id="teacher-dialog-description" className="mt-1 text-sm leading-6 text-slate-600">
              {description}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-[var(--saic-border)] bg-white text-slate-600 hover:bg-[var(--saic-surface-muted)] hover:text-[var(--saic-brown)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">{children}</div>
      </div>
    </div>
  );
}

function OfferingPicker({
  offerings,
  selected,
  onToggle,
  idPrefix,
}: {
  offerings: Offering[];
  selected: string[];
  onToggle: (id: string) => void;
  idPrefix: string;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="flex w-full items-center justify-between gap-3 text-sm font-semibold text-[var(--saic-brown)]">
        <span>Subject offerings</span>
        <span className="rounded-full bg-[var(--saic-sage-soft)] px-2.5 py-1 text-[.68rem] font-semibold text-[var(--saic-sage-dark)]">
          {selected.length} selected
        </span>
      </legend>
      <div className="mt-2 max-h-48 space-y-1 overflow-y-auto rounded-2xl border border-[var(--saic-border)] bg-white/80 p-2">
        {offerings.length === 0 ? (
          <p className="px-3 py-4 text-sm text-slate-500">No active subject offerings are available.</p>
        ) : (
          offerings.map((offering) => {
            const inputId = `${idPrefix}-offering-${offering.id}`;
            return (
              <label
                key={offering.id}
                htmlFor={inputId}
                className="flex cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 transition hover:bg-[var(--saic-surface-muted)] has-[:checked]:bg-[var(--saic-sage-soft)]/70"
              >
                <input
                  id={inputId}
                  type="checkbox"
                  checked={selected.includes(offering.id)}
                  onChange={() => onToggle(offering.id)}
                  className="mt-1 h-4 w-4 accent-[var(--saic-sage-dark)]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-[var(--saic-brown)]">
                    {offering.subject.code} · {offering.subject.name}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    {offering.term.name} · Section {offering.section.code}
                  </span>
                </span>
              </label>
            );
          })
        )}
      </div>
    </fieldset>
  );
}

function PermissionPicker({
  selected,
  onToggle,
  idPrefix,
}: {
  selected: string[];
  onToggle: (permission: string) => void;
  idPrefix: string;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="flex w-full items-center justify-between gap-3 text-sm font-semibold text-[var(--saic-brown)]">
        <span>Explicit permissions</span>
        <span className="rounded-full bg-[#fff2d6] px-2.5 py-1 text-[.68rem] font-semibold text-[#79571b]">
          {selected.length} selected
        </span>
      </legend>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {TEACHER_ASSIGNABLE_PERMISSIONS.map((permission) => {
          const inputId = `${idPrefix}-permission-${permission}`;
          const checked = selected.includes(permission);
          return (
            <label
              key={permission}
              htmlFor={inputId}
              className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium transition ${checked ? 'border-[var(--saic-sage)] bg-[var(--saic-sage-soft)]/75 text-[var(--saic-brown)]' : 'border-[var(--saic-border)] bg-white/75 text-slate-600 hover:border-[var(--saic-sage)]'}`}
            >
              <input
                id={inputId}
                type="checkbox"
                checked={checked}
                onChange={() => onToggle(permission)}
                className="h-4 w-4 accent-[var(--saic-sage-dark)]"
              />
              <span className="break-all">{permission}</span>
              {checked && <Check className="ml-auto h-3.5 w-3.5 shrink-0 text-[var(--saic-sage-dark)]" aria-hidden="true" />}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<TeacherListItem[]>([]);
  const [overview, setOverview] = useState<AcademicOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [provisioning, setProvisioning] = useState(false);
  const [savingScope, setSavingScope] = useState(false);
  const [teacherLoadError, setTeacherLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: 'error' | 'success'; text: string } | null>(null);
  const [latestInviteToken, setLatestInviteToken] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [designation, setDesignation] = useState('Lecturer');
  const [mode, setMode] = useState<'invite' | 'password'>('invite');
  const [initialPassword, setInitialPassword] = useState('');
  const [selectedOfferings, setSelectedOfferings] = useState<string[]>([]);
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([
    'attendance.manage',
    'routine.read',
  ]);

  const [editingTeacher, setEditingTeacher] = useState<TeacherListItem | null>(null);
  const [editOfferings, setEditOfferings] = useState<string[]>([]);
  const [editPermissions, setEditPermissions] = useState<string[]>([]);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [teacherSort, setTeacherSort] = useState<TeacherSort>('name');
  const [expandedTeacherId, setExpandedTeacherId] = useState<string | null>(null);
  const [provisionOpen, setProvisionOpen] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [tRes, aRes] = await Promise.all([
      proxyFetch<TeacherListItem[]>('admin/teachers'),
      proxyFetch<AcademicOverviewPayload>('admin/academics/overview'),
    ]);
    if (tRes.success) {
      setTeachers(tRes.data);
      setTeacherLoadError(null);
    } else {
      setTeachers([]);
      setTeacherLoadError(tRes.error.message);
    }
    if (aRes.success) {
      setOverview(aRes.data);
      setDepartmentId((previous) => previous || aRes.data.departments[0]?.id || '');
    }
    if (!tRes.success) setBanner({ kind: 'error', text: tRes.error.message });
    else if (!aRes.success) setBanner({ kind: 'error', text: aRes.error.message });
    else setBanner(null);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      proxyFetch<TeacherListItem[]>('admin/teachers'),
      proxyFetch<AcademicOverviewPayload>('admin/academics/overview'),
    ]).then(([teachersResponse, overviewResponse]) => {
      if (!active) return;
      if (teachersResponse.success) setTeachers(teachersResponse.data);
      else {
        setTeachers([]);
        setTeacherLoadError(teachersResponse.error.message);
        setBanner({ kind: 'error', text: teachersResponse.error.message });
      }
      if (overviewResponse.success) {
        setOverview(overviewResponse.data);
        setDepartmentId((previous) => previous || overviewResponse.data.departments[0]?.id || '');
      } else if (teachersResponse.success) {
        setBanner({ kind: 'error', text: overviewResponse.error.message });
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const departments = useMemo(() => {
    const source = overview?.departments.length
      ? overview.departments.map((department) => ({ id: department.id, label: `${department.code} · ${department.name}` }))
      : Array.from(new Map(teachers.map((teacher) => [teacher.department.id, teacher.department])).values()).map(
          (department) => ({ id: department.id, label: `${department.code} · ${department.name}` }),
        );
    return source;
  }, [overview, teachers]);

  const statusOptions = useMemo(
    () => Array.from(new Set(teachers.map((teacher) => teacher.accountStatus))).sort(),
    [teachers],
  );

  const filteredTeachers = useMemo(() => {
    const query = teacherSearch.trim().toLocaleLowerCase();
    const results = teachers.filter((teacher) => {
      const matchesQuery =
        !query ||
        [teacher.fullName, teacher.email, teacher.department.code, teacher.department.name, teacher.designation, teacher.employeeCode ?? '']
          .some((value) => value.toLocaleLowerCase().includes(query));
      return (
        matchesQuery &&
        (departmentFilter === 'all' || teacher.department.id === departmentFilter) &&
        (statusFilter === 'all' || teacher.accountStatus === statusFilter)
      );
    });
    return results.sort((left, right) => {
      if (teacherSort === 'department') {
        return left.department.code.localeCompare(right.department.code) || left.fullName.localeCompare(right.fullName);
      }
      if (teacherSort === 'assignments') return right.assignments.length - left.assignments.length || left.fullName.localeCompare(right.fullName);
      return left.fullName.localeCompare(right.fullName);
    });
  }, [teachers, teacherSearch, departmentFilter, statusFilter, teacherSort]);

  const totalAssignments = teachers.reduce((sum, teacher) => sum + teacher.assignments.length, 0);
  const verifiedFaculty = teachers.filter((teacher) => teacher.accountStatus === 'VERIFIED').length;
  const clearFilters = () => {
    setTeacherSearch('');
    setDepartmentFilter('all');
    setStatusFilter('all');
    setTeacherSort('name');
  };

  async function handleProvision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (provisioning) return;
    setProvisioning(true);
    setBanner(null);
    setLatestInviteToken(null);

    const response = await proxyFetch<ProvisionResponse>('admin/teachers', {
      method: 'POST',
      body: JSON.stringify({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        departmentId,
        designation: designation.trim(),
        mode,
        initialPassword: mode === 'password' ? initialPassword : undefined,
        subjectOfferingIds: selectedOfferings,
        permissionCodes: selectedPermissions,
      }),
    });

    if (!response.success) {
      setBanner({ kind: 'error', text: response.error.message });
      setProvisioning(false);
      return;
    }

    setLatestInviteToken(response.data.inviteToken);
    setFullName('');
    setEmail('');
    setPhone('');
    setInitialPassword('');
    setSelectedOfferings([]);
    setProvisionOpen(false);
    await loadData();
    setBanner({ kind: 'success', text: 'Teacher account provisioned successfully.' });
    setProvisioning(false);
  }

  async function saveTeacherUpdates() {
    if (!editingTeacher || savingScope) return;
    setSavingScope(true);
    setBanner(null);

    const [assignmentsResponse, permissionsResponse] = await Promise.all([
      proxyFetch<unknown>(`admin/teachers/${editingTeacher.id}/assignments`, {
        method: 'PUT',
        body: JSON.stringify({ subjectOfferingIds: editOfferings }),
      }),
      proxyFetch<unknown>(`admin/teachers/${editingTeacher.id}/permissions`, {
        method: 'PUT',
        body: JSON.stringify({ permissionCodes: editPermissions }),
      }),
    ]);

    if (!assignmentsResponse.success) {
      setBanner({ kind: 'error', text: assignmentsResponse.error.message });
      setSavingScope(false);
      return;
    }
    if (!permissionsResponse.success) {
      setBanner({ kind: 'error', text: permissionsResponse.error.message });
      setSavingScope(false);
      return;
    }

    const teacherName = editingTeacher.fullName;
    setEditingTeacher(null);
    await loadData();
    setBanner({ kind: 'success', text: `Updated assignments and permissions for ${teacherName}.` });
    setSavingScope(false);
  }

  async function copyInviteToken() {
    if (!latestInviteToken || !navigator.clipboard) {
      setBanner({ kind: 'error', text: 'Clipboard access is unavailable in this browser.' });
      return;
    }
    try {
      await navigator.clipboard.writeText(latestInviteToken);
      setCopiedInvite(true);
      window.setTimeout(() => setCopiedInvite(false), 2200);
    } catch {
      setBanner({ kind: 'error', text: 'Could not copy the invite token. Select and copy it manually.' });
    }
  }

  function openScopeEditor(teacher: TeacherListItem) {
    setEditingTeacher(teacher);
    setEditOfferings(teacher.assignments.map((assignment) => assignment.subjectOfferingId));
    setEditPermissions(teacher.explicitPermissions);
  }

  const closeProvisionDialog = useCallback(() => setProvisionOpen(false), []);
  const closeScopeDialog = useCallback(() => {
    if (!savingScope) setEditingTeacher(null);
  }, [savingScope]);

  return (
    <AdminShell>
      <div className="saic-page-enter mx-auto max-w-7xl space-y-6 pb-10 sm:space-y-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <span>Workspace</span><span aria-hidden="true">/</span><span className="text-[var(--saic-sage-dark)]">Faculty</span>
        </nav>

        <header className="relative isolate overflow-hidden rounded-[1.75rem] bg-[linear-gradient(120deg,#473c33_0%,#586744_54%,#82915b_100%)] px-5 py-6 text-white shadow-[0_22px_60px_rgba(71,60,51,.16)] sm:px-8 sm:py-8 lg:px-10">
          <div aria-hidden="true" className="absolute -right-14 -top-24 -z-10 h-72 w-72 rounded-full border border-white/10 bg-white/5 blur-[1px]" />
          <div aria-hidden="true" className="absolute right-24 -bottom-32 -z-10 h-64 w-64 rounded-full bg-[#fec868]/15 blur-3xl" />
          <div className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[.65rem] font-semibold uppercase tracking-[.16em] text-[#fff4d7] backdrop-blur-md">
                <Sparkles className="h-3.5 w-3.5 text-[#fec868]" aria-hidden="true" />
                Faculty operations
              </div>
              <h1 className="mt-4 text-3xl font-semibold tracking-[-.045em] text-white sm:text-4xl lg:text-[2.65rem]">
                Teacher management
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/75 sm:text-base">
                Provision faculty access, review teaching assignments, and manage permissions from one considered workspace.
              </p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <button
                type="button"
                aria-label="Refresh teacher data"
                disabled={loading}
                onClick={() => void loadData()}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white backdrop-blur-md hover:bg-white/15 disabled:opacity-60"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                Refresh
              </button>
              <button
                type="button"
                onClick={() => setProvisionOpen(true)}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#fec868] px-4 text-sm font-bold text-[#473c33] shadow-[0_8px_24px_rgba(254,200,104,.2)] hover:-translate-y-0.5 hover:bg-[#ffd581] active:translate-y-0"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add teacher
              </button>
            </div>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-3 border-t border-white/15 pt-5 sm:grid-cols-3 sm:gap-5">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-[#fec868]"><Users className="h-5 w-5" aria-hidden="true" /></span>
              <div><p className="text-2xl font-semibold tracking-tight text-white">{loading ? '—' : teachers.length}</p><p className="text-xs text-white/65">Faculty records</p></div>
            </div>
            <div className="flex items-center gap-3 border-white/15 sm:border-l sm:pl-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-[#fec868]"><BookOpen className="h-5 w-5" aria-hidden="true" /></span>
              <div><p className="text-2xl font-semibold tracking-tight text-white">{loading ? '—' : totalAssignments}</p><p className="text-xs text-white/65">Teaching assignments</p></div>
            </div>
            <div className="flex items-center gap-3 border-white/15 sm:border-l sm:pl-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-[#fec868]"><ShieldCheck className="h-5 w-5" aria-hidden="true" /></span>
              <div><p className="text-2xl font-semibold tracking-tight text-white">{loading ? '—' : verifiedFaculty}</p><p className="text-xs text-white/65">Verified accounts</p></div>
            </div>
          </div>
        </header>

        {banner?.kind === 'error' && <ErrorBanner message={banner.text} />}
        {latestInviteToken && (
          <section className="flex flex-col gap-4 rounded-2xl border border-[#e7d5a8] bg-[#fff8e7] p-4 shadow-[0_10px_30px_rgba(71,60,51,.05)] sm:flex-row sm:items-center sm:justify-between sm:p-5" aria-label="New teacher invite token">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--saic-brown)]"><CheckCircle2 className="h-4 w-4 text-[var(--saic-sage-dark)]" aria-hidden="true" /> One-time invite token</div>
              <p className="mt-1 text-xs text-slate-600">Share securely with the teacher. It will only be shown for this session.</p>
              <code className="mt-2 block max-w-full break-all rounded-lg border border-[#eddfbd] bg-white/80 px-3 py-2 text-xs text-[var(--saic-brown)]">{latestInviteToken}</code>
            </div>
            <button type="button" onClick={() => void copyInviteToken()} className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#d7c79f] bg-white px-4 text-xs font-semibold text-[var(--saic-brown)] hover:bg-[#fffdf7]">
              {copiedInvite ? <Check className="h-4 w-4 text-[var(--saic-sage-dark)]" aria-hidden="true" /> : <ClipboardList className="h-4 w-4" aria-hidden="true" />}
              {copiedInvite ? 'Copied' : 'Copy token'}
            </button>
          </section>
        )}
        {banner?.kind === 'success' && (
          <div role="status" className="fixed right-4 top-4 z-[60] flex max-w-sm items-start gap-3 rounded-2xl border border-[var(--saic-border)] bg-white/95 p-4 text-sm text-[var(--saic-brown)] shadow-[0_18px_50px_rgba(71,60,51,.2)] backdrop-blur-xl sm:right-6 sm:top-6">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--saic-sage-dark)]" aria-hidden="true" />
            <span className="flex-1">{banner.text}</span>
            <button type="button" onClick={() => setBanner(null)} aria-label="Dismiss notification" className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-[var(--saic-surface-muted)]"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
          </div>
        )}

        <section className="overflow-hidden rounded-[1.5rem] border border-[var(--saic-border)] bg-white/85 shadow-[0_12px_40px_rgba(71,60,51,.06)] backdrop-blur-xl" aria-labelledby="faculty-directory-title" aria-busy={loading}>
          <div className="border-b border-[var(--saic-border)] px-5 py-5 sm:px-7">
            <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
              <div className="min-w-0">
                <p className="text-[.65rem] font-bold uppercase tracking-[.18em] text-[var(--saic-sage-dark)]">Directory</p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <h2 id="faculty-directory-title" className="text-xl font-semibold tracking-tight text-[var(--saic-brown)] sm:text-2xl">Faculty directory</h2>
                  <span className="text-xs text-slate-500" aria-live="polite">{loading ? 'Updating records…' : `${filteredTeachers.length} of ${teachers.length} faculty`}</span>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:flex xl:flex-wrap">
                <label className="relative min-w-0 sm:col-span-2 xl:w-72 xl:flex-none">
                  <span className="sr-only">Search teachers</span>
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    ref={searchRef}
                    type="search"
                    value={teacherSearch}
                    onChange={(event) => setTeacherSearch(event.target.value)}
                    placeholder="Search name, email, code…"
                    className="h-11 w-full rounded-xl border border-[var(--saic-border)] bg-[#fffdf8] pl-10 pr-3 text-sm text-[var(--saic-brown)] placeholder:text-slate-400 focus:border-[var(--saic-sage)] focus:ring-4 focus:ring-[#8d9f5e]/10"
                  />
                </label>
                <label className="relative">
                  <span className="sr-only">Filter by department</span>
                  <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)} className="h-11 w-full min-w-0 appearance-none rounded-xl border border-[var(--saic-border)] bg-white pl-9 pr-9 text-xs font-medium text-[var(--saic-brown)] sm:min-w-40">
                    <option value="all">All departments</option>
                    {departments.map((department) => <option key={department.id} value={department.id}>{department.label}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                </label>
                <label className="relative">
                  <span className="sr-only">Filter by account status</span>
                  <StatusFilterIcon />
                  <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="h-11 w-full min-w-0 appearance-none rounded-xl border border-[var(--saic-border)] bg-white pl-9 pr-9 text-xs font-medium text-[var(--saic-brown)] sm:min-w-36">
                    <option value="all">All statuses</option>
                    {statusOptions.map((status) => <option key={status} value={status}>{status.replaceAll('_', ' ')}</option>)}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                </label>
                <label className="relative">
                  <span className="sr-only">Sort teachers</span>
                  <ArrowDownUp className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <select value={teacherSort} onChange={(event) => setTeacherSort(event.target.value as TeacherSort)} className="h-11 w-full min-w-0 appearance-none rounded-xl border border-[var(--saic-border)] bg-white pl-9 pr-9 text-xs font-medium text-[var(--saic-brown)] sm:min-w-40">
                    <option value="name">Sort: name</option>
                    <option value="department">Sort: department</option>
                    <option value="assignments">Sort: assignments</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                </label>
              </div>
            </div>
            {(teacherSearch || departmentFilter !== 'all' || statusFilter !== 'all' || teacherSort !== 'name') && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--saic-border)] pt-3">
                <p className="text-xs text-slate-500">Filters update the directory as you change them.</p>
                <button type="button" onClick={clearFilters} className="min-h-9 rounded-lg px-3 text-xs font-semibold text-[var(--saic-sage-dark)] hover:bg-[var(--saic-sage-soft)]/60">Clear filters</button>
              </div>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5">
              {Array.from({ length: 4 }).map((_, index) => <div key={index} className="h-48 animate-pulse rounded-2xl bg-[var(--saic-surface-subtle)]" />)}
            </div>
          ) : teacherLoadError ? (
            <div className="m-5 rounded-2xl border border-dashed border-[var(--saic-border-strong)] bg-[var(--saic-surface-muted)] px-5 py-10 text-center sm:m-7">
              <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-white text-[var(--saic-sage-dark)] shadow-sm"><RefreshCw className="h-5 w-5" aria-hidden="true" /></div>
              <h3 className="mt-4 text-base font-semibold text-[var(--saic-brown)]">We couldn’t load the faculty directory</h3>
              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-600">The request returned an error. Check your connection and try again.</p>
              <button type="button" onClick={() => void loadData()} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--saic-sage-dark)] px-4 text-sm font-semibold text-white hover:bg-[#566833]"><RefreshCw className="h-4 w-4" aria-hidden="true" /> Retry</button>
            </div>
          ) : filteredTeachers.length === 0 ? (
            <div className="m-5 rounded-2xl border border-dashed border-[var(--saic-border-strong)] bg-[linear-gradient(135deg,#fffdf8,#f2f4e9)] px-5 py-11 text-center sm:m-7">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white text-[var(--saic-sage-dark)] shadow-sm"><Users className="h-6 w-6" aria-hidden="true" /></div>
              <h3 className="mt-4 text-base font-semibold text-[var(--saic-brown)]">{teachers.length === 0 ? 'Your faculty directory is ready' : 'No teachers match these filters'}</h3>
              <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-600">{teachers.length === 0 ? 'Create a teacher account to begin assigning courses and explicit access.' : 'Try a different search or clear the filters to see all faculty records.'}</p>
              {teachers.length === 0 ? (
                <button type="button" onClick={() => setProvisionOpen(true)} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[var(--saic-sage-dark)] px-4 text-sm font-semibold text-white hover:bg-[#566833]"><UserPlus className="h-4 w-4" aria-hidden="true" /> Add first teacher</button>
              ) : (
                <button type="button" onClick={clearFilters} className="mt-4 min-h-10 rounded-xl border border-[var(--saic-border-strong)] bg-white px-4 text-sm font-semibold text-[var(--saic-brown)] hover:bg-[var(--saic-surface-muted)]">Clear filters</button>
              )}
            </div>
          ) : (
            <ul className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3" aria-label="Faculty members">
              {filteredTeachers.map((teacher) => {
                const expanded = expandedTeacherId === teacher.id;
                return (
                  <li key={teacher.id} className="group flex min-w-0 flex-col rounded-2xl border border-[var(--saic-border)] bg-white p-4 shadow-[0_6px_22px_rgba(71,60,51,.035)] transition duration-200 hover:-translate-y-0.5 hover:border-[#aebb86] hover:shadow-[0_14px_35px_rgba(71,60,51,.09)] sm:p-5">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(145deg,#e9eedf,#dce5cb)] text-sm font-bold text-[var(--saic-sage-dark)] ring-1 ring-inset ring-[#8d9f5e]/10" aria-hidden="true">{teacherInitials(teacher.fullName)}</div>
                      <div className="min-w-0 flex-1">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <h3 className="min-w-0 truncate text-sm font-semibold text-[var(--saic-brown)]" title={teacher.fullName}>{teacher.fullName}</h3>
                          <StatusBadge status={teacher.accountStatus} />
                        </div>
                        <p className="mt-1 truncate text-xs text-slate-500">{teacher.designation}</p>
                        <p className="mt-1 flex min-w-0 items-center gap-1.5 truncate text-xs text-slate-600"><Mail className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" /><span className="truncate">{teacher.email}</span></p>
                      </div>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[var(--saic-surface-muted)] p-3">
                      <div className="min-w-0"><p className="text-[.62rem] font-semibold uppercase tracking-[.1em] text-slate-500">Department</p><p className="mt-1 truncate text-xs font-semibold text-[var(--saic-brown)]">{teacher.department.code}</p></div>
                      <div className="min-w-0 border-l border-[var(--saic-border)] pl-3"><p className="text-[.62rem] font-semibold uppercase tracking-[.1em] text-slate-500">Assignments</p><p className="mt-1 text-xs font-semibold text-[var(--saic-brown)]">{teacher.assignments.length} offering{teacher.assignments.length === 1 ? '' : 's'}</p></div>
                    </div>

                    {expanded && (
                      <div className="mt-3 space-y-3 rounded-xl border border-[var(--saic-border)] bg-white px-3.5 py-3 text-xs saic-detail-enter">
                        <div className="grid grid-cols-2 gap-3">
                          <DetailValue label="Employee code" value={teacher.employeeCode || 'Not provided'} />
                          <DetailValue label="Phone" value={teacher.phone || 'Not provided'} />
                          <DetailValue label="Qualification" value={teacher.qualification || 'Not provided'} />
                          <DetailValue label="Account" value={teacher.isActive ? 'Active' : 'Inactive'} />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-500">Assigned offerings</p>
                          {teacher.assignments.length ? (
                            <ul className="mt-1.5 space-y-1.5">
                              {teacher.assignments.map((assignment) => <li key={assignment.id} className="flex min-w-0 items-start gap-2 text-slate-700"><BookOpen className="mt-0.5 h-3 w-3 shrink-0 text-[var(--saic-sage-dark)]" aria-hidden="true" /><span className="min-w-0"><span className="font-medium">{assignment.subject.code} · {assignment.subject.name}</span><span className="block text-slate-500">{assignment.term.name} · Section {assignment.section.code}</span></span></li>)}
                            </ul>
                          ) : <p className="mt-1 text-slate-500">No subject offerings assigned.</p>}
                        </div>
                        <div><p className="font-semibold text-slate-500">Explicit permissions</p><p className="mt-1 break-words leading-5 text-slate-700">{teacher.explicitPermissions.length ? teacher.explicitPermissions.join(' · ') : 'Role defaults only'}</p></div>
                      </div>
                    )}

                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                      <button type="button" aria-expanded={expanded} onClick={() => setExpandedTeacherId(expanded ? null : teacher.id)} className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--saic-border)] bg-white px-3 text-xs font-semibold text-[var(--saic-brown)] hover:border-[#aebb86] hover:bg-[var(--saic-surface-muted)]">
                        <CircleUserRound className="h-3.5 w-3.5" aria-hidden="true" /> {expanded ? 'Hide details' : 'View details'}
                      </button>
                      <button type="button" onClick={() => openScopeEditor(teacher)} className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--saic-sage-dark)] px-3 text-xs font-semibold text-white hover:bg-[#566833] active:scale-[.98]">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Manage access
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {provisionOpen && (
        <TeacherDialog title="Provision a teacher" description="Create a faculty account and configure its initial teaching and access scope." onClose={closeProvisionDialog}>
          <form onSubmit={(event) => void handleProvision(event)} className="space-y-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="teacher-name"><input id="teacher-name" required autoComplete="name" value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="e.g. Farhana Karim" className="w-full min-w-0 rounded-xl border border-[var(--saic-border-strong)] bg-white px-3.5 py-3 text-sm text-[var(--saic-brown)] placeholder:text-slate-400" /></Field>
              <Field label="Institutional email" htmlFor="teacher-email"><input id="teacher-email" required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@institution.edu" className="w-full min-w-0 rounded-xl border border-[var(--saic-border-strong)] bg-white px-3.5 py-3 text-sm text-[var(--saic-brown)] placeholder:text-slate-400" /></Field>
              <Field label={<>Phone <span className="normal-case font-normal text-slate-400">(optional)</span></>} htmlFor="teacher-phone"><input id="teacher-phone" type="tel" autoComplete="tel" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Phone number" className="w-full min-w-0 rounded-xl border border-[var(--saic-border-strong)] bg-white px-3.5 py-3 text-sm text-[var(--saic-brown)] placeholder:text-slate-400" /></Field>
              <Field label="Department" htmlFor="teacher-department"><select id="teacher-department" required value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} className="w-full min-w-0 rounded-xl border border-[var(--saic-border-strong)] bg-white px-3.5 py-3 text-sm text-[var(--saic-brown)] placeholder:text-slate-400"><option value="" disabled>Select department</option>{(overview?.departments ?? []).map((department) => <option key={department.id} value={department.id}>{department.code} · {department.name}</option>)}</select></Field>
              <Field label="Designation" htmlFor="teacher-designation"><input id="teacher-designation" required value={designation} onChange={(event) => setDesignation(event.target.value)} placeholder="Lecturer" className="w-full min-w-0 rounded-xl border border-[var(--saic-border-strong)] bg-white px-3.5 py-3 text-sm text-[var(--saic-brown)] placeholder:text-slate-400" /></Field>
              <Field label="Credential method" htmlFor="teacher-mode"><select id="teacher-mode" value={mode} onChange={(event) => setMode(event.target.value as 'invite' | 'password')} className="w-full min-w-0 rounded-xl border border-[var(--saic-border-strong)] bg-white px-3.5 py-3 text-sm text-[var(--saic-brown)] placeholder:text-slate-400"><option value="invite">Secure invitation token</option><option value="password">Admin-issued password</option></select></Field>
              {mode === 'password' && <Field label="Initial password" htmlFor="teacher-password"><input id="teacher-password" required type="password" minLength={8} autoComplete="new-password" value={initialPassword} onChange={(event) => setInitialPassword(event.target.value)} placeholder="At least 8 characters" className="w-full min-w-0 rounded-xl border border-[var(--saic-border-strong)] bg-white px-3.5 py-3 text-sm text-[var(--saic-brown)] placeholder:text-slate-400" /></Field>}
            </div>
            <div className="grid grid-cols-1 gap-6 border-t border-[var(--saic-border)] pt-5 lg:grid-cols-2">
              <OfferingPicker offerings={overview?.offerings ?? []} selected={selectedOfferings} onToggle={(id) => setSelectedOfferings((current) => toggleValue(current, id))} idPrefix="provision" />
              <PermissionPicker selected={selectedPermissions} onToggle={(permission) => setSelectedPermissions((current) => toggleValue(current, permission))} idPrefix="provision" />
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-[var(--saic-border)] pt-4 sm:flex-row sm:justify-end">
              <button type="button" disabled={provisioning} onClick={closeProvisionDialog} className="min-h-11 rounded-xl border border-[var(--saic-border-strong)] bg-white px-5 text-sm font-semibold text-[var(--saic-brown)] hover:bg-[var(--saic-surface-muted)] disabled:opacity-50">Cancel</button>
              <button type="submit" disabled={provisioning || loading || !departmentId} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--saic-sage-dark)] px-5 text-sm font-semibold text-white shadow-[0_8px_20px_rgba(101,120,61,.18)] hover:bg-[#566833] disabled:cursor-not-allowed disabled:opacity-55">
                {provisioning ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <UserPlus className="h-4 w-4" aria-hidden="true" />}
                {provisioning ? 'Creating account…' : 'Create teacher account'}
              </button>
            </div>
          </form>
        </TeacherDialog>
      )}

      {editingTeacher && (
        <TeacherDialog title={`Manage ${editingTeacher.fullName}`} description="Update assigned subject offerings and explicit permissions for this teacher." onClose={closeScopeDialog}>
          <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl bg-[var(--saic-surface-muted)] p-4">
            <div className="grid h-11 w-11 place-items-center rounded-xl bg-[var(--saic-sage-soft)] text-sm font-bold text-[var(--saic-sage-dark)]" aria-hidden="true">{teacherInitials(editingTeacher.fullName)}</div>
            <div className="min-w-0"><p className="truncate text-sm font-semibold text-[var(--saic-brown)]">{editingTeacher.fullName}</p><p className="truncate text-xs text-slate-600">{editingTeacher.email} · {editingTeacher.department.code}</p></div>
            <div className="ml-auto"><StatusBadge status={editingTeacher.accountStatus} /></div>
          </div>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <OfferingPicker offerings={overview?.offerings ?? []} selected={editOfferings} onToggle={(id) => setEditOfferings((current) => toggleValue(current, id))} idPrefix="scope" />
            <PermissionPicker selected={editPermissions} onToggle={(permission) => setEditPermissions((current) => toggleValue(current, permission))} idPrefix="scope" />
          </div>
          <div className="mt-6 flex flex-col-reverse gap-2 border-t border-[var(--saic-border)] pt-4 sm:flex-row sm:justify-end">
            <button type="button" disabled={savingScope} onClick={closeScopeDialog} className="min-h-11 rounded-xl border border-[var(--saic-border-strong)] bg-white px-5 text-sm font-semibold text-[var(--saic-brown)] hover:bg-[var(--saic-surface-muted)] disabled:opacity-50">Cancel</button>
            <button type="button" disabled={savingScope} onClick={() => void saveTeacherUpdates()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--saic-sage-dark)] px-5 text-sm font-semibold text-white hover:bg-[#566833] disabled:cursor-not-allowed disabled:opacity-55">
              {savingScope ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}
              {savingScope ? 'Saving changes…' : 'Save access scope'}
            </button>
          </div>
        </TeacherDialog>
      )}
    </AdminShell>
  );
}

function DetailValue({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0"><p className="text-[.62rem] font-semibold uppercase tracking-[.08em] text-slate-400">{label}</p><p className="mt-1 break-words font-medium text-[var(--saic-brown)]">{value}</p></div>;
}

function Field({ label, htmlFor, children }: { label: ReactNode; htmlFor: string; children: ReactNode }) {
  return <label htmlFor={htmlFor} className="block min-w-0 text-xs font-semibold text-[var(--saic-brown)]">{label}<span className="mt-1.5 block">{children}</span></label>;
}

function StatusFilterIcon() {
  return <CheckCircle2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" aria-hidden="true" />;
}
