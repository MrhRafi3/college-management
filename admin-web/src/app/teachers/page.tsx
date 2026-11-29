'use client';

import { UserPlus, Users } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { AdminShell } from '@/components/admin-shell';
import {
  ErrorBanner,
  LoadingSkeleton,
  PageHeader,
  SearchFilterBar,
  StatusBadge,
} from '@/components/ui/admin-ui';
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

  const filteredTeachers = useMemo(() => {
    const q = teacherSearch.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.fullName.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.department.code.toLowerCase().includes(q) ||
        t.designation.toLowerCase().includes(q),
    );
  }, [teachers, teacherSearch]);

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
      setDepartmentId((prev) => prev || aRes.data.departments[0]?.id || '');
    }
    if (!tRes.success) setBanner({ kind: 'error', text: tRes.error.message });
    else if (!aRes.success) setBanner({ kind: 'error', text: aRes.error.message });
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      proxyFetch<TeacherListItem[]>('admin/teachers'),
      proxyFetch<AcademicOverviewPayload>('admin/academics/overview'),
    ]).then(([tRes, aRes]) => {
      if (!active) return;
      if (tRes.success) setTeachers(tRes.data);
      else {
        setTeachers([]);
        setTeacherLoadError(tRes.error.message);
        setBanner({ kind: 'error', text: tRes.error.message });
      }
      if (aRes.success) {
        setOverview(aRes.data);
        setDepartmentId((prev) => prev || aRes.data.departments[0]?.id || '');
      } else if (tRes.success) {
        setBanner({ kind: 'error', text: aRes.error.message });
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  function toggleValue(list: string[], value: string): string[] {
    return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
  }

  async function handleProvision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (provisioning) return;
    setProvisioning(true);
    setBanner(null);
    setLatestInviteToken(null);

    const res = await proxyFetch<ProvisionResponse>('admin/teachers', {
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

    if (!res.success) {
      setBanner({ kind: 'error', text: res.error.message });
      setProvisioning(false);
      return;
    }

    if (res.data.inviteToken) {
      setLatestInviteToken(res.data.inviteToken);
    }
    setFullName('');
    setEmail('');
    setPhone('');
    setInitialPassword('');
    setSelectedOfferings([]);
    setBanner({ kind: 'success', text: 'Teacher account provisioned successfully.' });
    await loadData();
    setProvisioning(false);
  }

  async function saveTeacherUpdates() {
    if (!editingTeacher || savingScope) return;
    setSavingScope(true);
    setBanner(null);

    const [aRes, pRes] = await Promise.all([
      proxyFetch<unknown>(`admin/teachers/${editingTeacher.id}/assignments`, {
        method: 'PUT',
        body: JSON.stringify({ subjectOfferingIds: editOfferings }),
      }),
      proxyFetch<unknown>(`admin/teachers/${editingTeacher.id}/permissions`, {
        method: 'PUT',
        body: JSON.stringify({ permissionCodes: editPermissions }),
      }),
    ]);

    if (!aRes.success) {
      setBanner({ kind: 'error', text: aRes.error.message });
      setSavingScope(false);
      return;
    }
    if (!pRes.success) {
      setBanner({ kind: 'error', text: pRes.error.message });
      setSavingScope(false);
      return;
    }

    setBanner({
      kind: 'success',
      text: `Updated assignments and permissions for ${editingTeacher.fullName}.`,
    });
    setEditingTeacher(null);
    await loadData();
    setSavingScope(false);
  }

  return (
    <AdminShell>
      <div className="mx-auto max-w-6xl space-y-6">
        <PageHeader
          breadcrumbs={[{ label: 'Overview', href: '/' }, { label: 'Teachers' }]}
          icon={<Users className="h-6 w-6 text-slate-700" aria-hidden="true" />}
          title="Teacher Provisioning & Class Assignments"
          description="Provision faculty via secure invite tokens or admin-issued credentials, and scope class offerings and explicit permissions."
        />

        {banner && <ErrorBanner kind={banner.kind} message={banner.text} />}

        {latestInviteToken && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <p className="font-semibold">One-time Teacher Invite Token (share securely):</p>
            <code className="mt-1 block break-all rounded bg-white px-2 py-1 text-slate-900">
              {latestInviteToken}
            </code>
          </div>
        )}

        <form
          onSubmit={(e) => void handleProvision(e)}
          className="space-y-4 rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5"
        >
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            <span>Provision Teacher Account</span>
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              required
              placeholder="Full Name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              required
              type="email"
              placeholder="Institutional Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              placeholder="Phone (optional)"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
            >
              {(overview?.departments ?? []).map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.code} — {dept.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Designation (e.g. Lecturer)"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as 'invite' | 'password')}
              className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
            >
              <option value="invite">Invitation Token (Recommended)</option>
              <option value="password">Initial Password</option>
            </select>
          </div>

          {mode === 'password' && (
            <input
              required
              type="password"
              minLength={8}
              placeholder="Initial password (min 8 chars)"
              value={initialPassword}
              onChange={(e) => setInitialPassword(e.target.value)}
              className="w-full max-w-sm rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <p className="mb-1.5 text-xs font-medium text-slate-700">
                Assigned Subject Offerings
              </p>
              <div className="max-h-32 space-y-1 overflow-y-auto rounded-lg border border-slate-200 p-2 text-xs">
                {(overview?.offerings ?? []).length === 0 ? (
                  <span className="text-slate-500">No active offerings yet.</span>
                ) : (
                  (overview?.offerings ?? []).map((off) => (
                    <label key={off.id} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={selectedOfferings.includes(off.id)}
                        onChange={() => setSelectedOfferings((prev) => toggleValue(prev, off.id))}
                      />
                      <span>
                        {off.subject.code} • {off.term.name} • Sec {off.section.code}
                      </span>
                    </label>
                  ))
                )}
              </div>
            </div>

            <div>
              <p className="mb-1.5 text-xs font-medium text-slate-700">Explicit Permissions</p>
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 p-2 text-xs">
                {TEACHER_ASSIGNABLE_PERMISSIONS.map((perm) => (
                  <label key={perm} className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={selectedPermissions.includes(perm)}
                      onChange={() => setSelectedPermissions((prev) => toggleValue(prev, perm))}
                    />
                    <span>{perm}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={provisioning || loading || !departmentId}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-60"
          >
            {provisioning ? 'Provisioning…' : 'Provision Teacher'}
          </button>
        </form>

        {editingTeacher && (
          <section className="space-y-3 rounded-xl border border-slate-300 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">
              Edit Scope: {editingTeacher.fullName}
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1 text-xs">
                <p className="font-medium text-slate-700">Subject Offerings</p>
                {(overview?.offerings ?? []).map((off) => (
                  <label key={off.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editOfferings.includes(off.id)}
                      onChange={() => setEditOfferings((prev) => toggleValue(prev, off.id))}
                    />
                    <span>
                      {off.subject.code} • {off.term.name} • Sec {off.section.code}
                    </span>
                  </label>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1 text-xs">
                {TEACHER_ASSIGNABLE_PERMISSIONS.map((perm) => (
                  <label key={perm} className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={editPermissions.includes(perm)}
                      onChange={() => setEditPermissions((prev) => toggleValue(prev, perm))}
                    />
                    <span>{perm}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={savingScope}
                onClick={() => void saveTeacherUpdates()}
                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingScope ? 'Saving…' : 'Save Assignments & Permissions'}
              </button>
              <button
                type="button"
                onClick={() => setEditingTeacher(null)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
            </div>
          </section>
        )}

        <SearchFilterBar
          searchValue={teacherSearch}
          onSearchChange={setTeacherSearch}
          searchPlaceholder="Filter faculty by name, email, department, or designation..."
        />

        <section
          aria-busy={loading}
          className="rounded-xl border border-[var(--saic-border)] bg-[var(--saic-surface)] p-5"
        >
          <h2 className="text-sm font-semibold text-slate-900">
            Faculty Directory ({filteredTeachers.length})
          </h2>
          {loading ? (
            <LoadingSkeleton rows={4} />
          ) : teacherLoadError ? (
            <div className="mt-3 space-y-3" role="status">
              <p className="text-sm text-slate-600">Teacher directory could not be loaded.</p>
              <button
                type="button"
                onClick={() => {
                  setBanner(null);
                  void loadData();
                }}
                className="rounded-lg border border-[var(--saic-border)] bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Try again
              </button>
            </div>
          ) : filteredTeachers.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No matching teacher accounts found.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-200">
              {filteredTeachers.map((teacher) => (
                <li
                  key={teacher.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-slate-900">
                        {teacher.fullName}{' '}
                        <span className="text-xs font-normal text-slate-500">
                          ({teacher.designation} • {teacher.department.code})
                        </span>
                      </p>
                      <StatusBadge status={teacher.accountStatus} />
                    </div>
                    <p className="text-xs text-slate-600">
                      {teacher.email} • Offerings: {teacher.assignments.length}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Permissions: {teacher.explicitPermissions.join(', ') || 'Role defaults only'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTeacher(teacher);
                      setEditOfferings(teacher.assignments.map((a) => a.subjectOfferingId));
                      setEditPermissions(teacher.explicitPermissions);
                    }}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Manage Scope
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
