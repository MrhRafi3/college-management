import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DashboardPage from '../app/dashboard/page';
import AttendancePage from '../app/attendance/page';
import RoutinePage from '../app/routine/page';
import StudentsPage from '../app/students/page';
import VerificationsPage from '../app/verifications/page';
import { AdminShell } from './admin-shell';

const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
  usePathname: () => '/',
}));

describe('Admin Web Phase 3 Dashboard, Navigation & Module Foundations', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    pushMock.mockReset();
  });

  it('AdminShell renders full Phase 3 navigation links and filters by auth/me permissions', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.startsWith('/api/auth/session')) {
        return new Response(JSON.stringify({ success: true, data: { authenticated: true } }), {
          status: 200,
        });
      }
      if (url.startsWith('/api/proxy/auth/me')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              user: {
                id: 'adm-1',
                email: 'verifier@saic.edu.example',
                phone: null,
                fullName: 'Verification Officer',
                accountStatus: 'VERIFIED',
                roles: ['ADMIN'],
                permissions: ['student.verify'],
                createdAt: '2026-11-26T00:00:00.000Z',
              },
            },
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ success: false }), { status: 404 });
    });

    render(
      <AdminShell>
        <div>Body</div>
      </AdminShell>,
    );

    await waitFor(() => {
      expect(screen.getByText('Verification Officer')).toBeInTheDocument();
    });

    // Permitted links remain visible
    expect(screen.getByRole('link', { name: /Students/i })).toHaveAttribute('href', '/students');
    expect(screen.getByRole('link', { name: /Verification Queue/i })).toHaveAttribute(
      'href',
      '/verifications',
    );
    expect(screen.getByRole('link', { name: /Routine/i })).toHaveAttribute('href', '/routine');
    expect(screen.getByRole('link', { name: /Notices/i })).toHaveAttribute('href', '/notices');

    // Unpermitted management links are hidden when user lacks teacher.manage & academic.structure.manage
    expect(screen.queryByRole('link', { name: /^Teachers/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /^Academics/i })).not.toBeInTheDocument();
  });

  it('HomePage renders real summary metrics and recent audit events when authenticated', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.startsWith('/api/auth/session')) {
        return new Response(JSON.stringify({ success: true, data: { authenticated: true } }), {
          status: 200,
        });
      }
      if (url.startsWith('/api/proxy/auth/me')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              user: {
                id: 'sa-1',
                email: 'admin@saic.edu.example',
                phone: null,
                fullName: 'System Admin',
                accountStatus: 'VERIFIED',
                roles: ['SUPER_ADMIN'],
                permissions: [
                  'student.verify',
                  'teacher.manage',
                  'academic.structure.manage',
                  'audit.read',
                ],
                createdAt: '2026-11-26T00:00:00.000Z',
              },
            },
          }),
          { status: 200 },
        );
      }
      if (url.startsWith('/api/proxy/admin/students')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              items: [],
              pagination: { page: 1, limit: 1, total: 42, totalPages: 42 },
              summary: {
                total: 42,
                verified: 35,
                pendingVerification: 5,
                underReview: 1,
                rejected: 1,
                restricted: 0,
              },
            },
          }),
          { status: 200 },
        );
      }
      if (url.startsWith('/api/proxy/admin/teachers')) {
        return new Response(
          JSON.stringify({ success: true, data: [{ id: 't-1' }, { id: 't-2' }] }),
          {
            status: 200,
          },
        );
      }
      if (url.startsWith('/api/proxy/admin/academics/overview')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              institution: null,
              programs: [
                { id: 'p1', code: 'DIPL', name: 'Diploma', degreeLevel: 'DIPLOMA', isActive: true },
              ],
              departments: [
                { id: 'd1', programId: 'p1', code: 'CST', name: 'CST', isActive: true },
              ],
              sessions: [],
              terms: [],
              batches: [],
              sections: [],
              subjects: [],
              offerings: [],
            },
          }),
          { status: 200 },
        );
      }
      if (url.startsWith('/api/proxy/admin/audit-logs')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: [
              {
                id: 'aud-1',
                actorUserId: 'sa-1',
                action: 'STUDENT_VERIFICATION_APPROVED',
                entityType: 'verification_request',
                entityId: 'vr-1',
                createdAt: '2026-11-26T12:00:00.000Z',
                actor: { id: 'sa-1', email: 'admin@saic.edu.example', fullName: 'System Admin' },
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.startsWith('/api/proxy/admin/notices')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: [
              {
                id: 'notice-1',
                title: 'Exam schedule published',
                body: 'The final examination timetable is available.',
                priority: 'HIGH',
                status: 'PUBLISHED',
                audienceType: 'INSTITUTION',
                targetRole: null,
                publishedAtUtc: '2026-11-26T10:00:00.000Z',
                expiresAtUtc: null,
                createdAt: '2026-11-26T09:00:00.000Z',
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.startsWith('/api/health')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              status: 'ok',
              database: 'up',
              timestampUtc: '2026-11-26T12:00:00.000Z',
              storageDriver: 'local',
            },
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ success: false }), { status: 404 });
    });

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText('42')).toBeInTheDocument();
    });
    expect(screen.getByText('35 verified • 1 rejected')).toBeInTheDocument();
    expect(screen.getByText('STUDENT_VERIFICATION_APPROVED')).toBeInTheDocument();
    expect(screen.getByText('Exam schedule published')).toBeInTheDocument();
    expect(screen.getByText('Published')).toBeInTheDocument();
  });

  it('StudentsPage filters and retries failed loads before profile inspection', async () => {
    const studentRequests: string[] = [];
    let failFilteredRequestOnce = true;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.startsWith('/api/auth/session')) {
        return new Response(JSON.stringify({ success: true, data: { authenticated: true } }), {
          status: 200,
        });
      }
      if (url.startsWith('/api/proxy/admin/academics/overview')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              institution: null,
              programs: [
                { id: 'p1', code: 'DIPL', name: 'Diploma', degreeLevel: 'DIPLOMA', isActive: true },
              ],
              departments: [
                {
                  id: 'd1',
                  programId: 'p1',
                  code: 'CST',
                  name: 'Computer Science',
                  isActive: true,
                },
              ],
              sessions: [],
              terms: [],
              batches: [],
              sections: [],
              subjects: [],
              offerings: [],
            },
          }),
          { status: 200 },
        );
      }
      if (url.startsWith('/api/proxy/admin/students')) {
        studentRequests.push(url);
        if (url.includes('search=error') && failFilteredRequestOnce) {
          failFilteredRequestOnce = false;
          return new Response(
            JSON.stringify({
              success: false,
              error: { code: 'HTTP_500', message: 'Temporary student service error' },
            }),
            { status: 500 },
          );
        }
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              items: [
                {
                  profileId: 'prof-1',
                  userId: 'u-1',
                  fullName: 'Tariqul Islam',
                  email: 'tariq@saic.edu.example',
                  phone: '+8801700000001',
                  accountStatus: 'VERIFIED',
                  isActive: true,
                  studentIdNumber: 'SAIC-CST-2509',
                  verifiedStudentIdNumber: 'SAIC-CST-2509',
                  createdAt: '2026-11-26T00:00:00.000Z',
                  program: { id: 'p1', code: 'DIPL', name: 'Diploma Engineering' },
                  department: { id: 'd1', code: 'CST', name: 'Computer Science' },
                  session: { id: 's1', code: '2025-26', name: '2025-26' },
                  term: { id: 't1', name: '1st Semester' },
                  batch: { id: 'b1', code: 'CST-25', name: 'CST-25' },
                  section: { id: 'sec1', code: 'A', name: 'Section A' },
                  latestVerification: null,
                },
              ],
              pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
              summary: {
                total: 1,
                verified: 1,
                pendingVerification: 0,
                underReview: 0,
                rejected: 0,
                restricted: 0,
              },
            },
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ success: false }), { status: 404 });
    });

    render(<StudentsPage />);

    expect(await screen.findAllByText('Tariqul Islam')).toHaveLength(2);

    const search = screen.getByRole('searchbox', {
      name: 'Search students',
    });
    fireEvent.change(search, { target: { value: 'Tariq' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(studentRequests.at(-1)).toContain('search=Tariq'));
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() =>
      expect(studentRequests.at(-1)).toBe('/api/proxy/admin/students?page=1&limit=20'),
    );

    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by program' }), {
      target: { value: 'p1' },
    });
    await waitFor(() => expect(studentRequests.at(-1)).toContain('programId=p1'));
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() =>
      expect(studentRequests.at(-1)).toBe('/api/proxy/admin/students?page=1&limit=20'),
    );

    const requestCountAfterClear = studentRequests.length;
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(studentRequests).toHaveLength(requestCountAfterClear);
    expect(screen.getAllByText('Tariqul Islam')).toHaveLength(2);

    fireEvent.change(search, { target: { value: 'error' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(
      await screen.findByText('Student records are temporarily unavailable'),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findAllByText('Tariqul Islam')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    await waitFor(() => expect(studentRequests.at(-1)).toContain('page=1&limit=20'));

    fireEvent.click(screen.getByRole('button', { name: 'View profile' }));
    expect(screen.getByText('Diploma Engineering')).toBeInTheDocument();
  });

  it('AttendancePage retries a failed session list without retaining stale sessions', async () => {
    let failOnce = true;
    const sessionRequests: string[] = [];
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.startsWith('/api/auth/session')) {
        return new Response(JSON.stringify({ success: true, data: { authenticated: true } }), {
          status: 200,
        });
      }
      if (url.startsWith('/api/proxy/admin/attendance/sessions')) {
        sessionRequests.push(url);
        if (failOnce) {
          failOnce = false;
          return new Response(
            JSON.stringify({
              success: false,
              error: { code: 'HTTP_503', message: 'Attendance service unavailable' },
            }),
            { status: 503 },
          );
        }
        return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
      }
      if (url.startsWith('/api/proxy/admin/academics/overview')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              institution: null,
              programs: [],
              departments: [],
              sessions: [],
              terms: [],
              batches: [],
              sections: [],
              subjects: [],
              offerings: [],
            },
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ success: false }), { status: 404 });
    });

    render(<AttendancePage />);

    expect(await screen.findByText('Attendance sessions could not be loaded.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No Attendance Sessions Recorded')).toBeInTheDocument();
    expect(sessionRequests).toHaveLength(2);
  });

  it('VerificationsPage opens confirmation dialog before approving student submission', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.startsWith('/api/auth/session')) {
        return new Response(JSON.stringify({ success: true, data: { authenticated: true } }), {
          status: 200,
        });
      }
      if (url.endsWith('/approve')) {
        return new Response(JSON.stringify({ success: true, data: { status: 'VERIFIED' } }), {
          status: 200,
        });
      }
      if (url.startsWith('/api/proxy/admin/verifications/req-1')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              id: 'req-1',
              status: 'PENDING_VERIFICATION',
              attemptNumber: 1,
              submittedStudentIdNumber: 'SAIC-2026-001',
              submittedAtUtc: '2026-11-26T12:00:00.000Z',
              reviewedAtUtc: null,
              rejectionReason: null,
              reviewNotes: null,
              hasDuplicateConflict: false,
              collegeIdSignedUrl: '/api/v1/storage/download?key=college_id%2Fid.png',
              student: {
                profileId: 'prof-1',
                userId: 'user-1',
                fullName: 'Nadia Islam',
                email: 'nadia@saic.edu.example',
                phone: '+8801711111112',
                accountStatus: 'PENDING_VERIFICATION',
                program: { id: 'p1', code: 'DIPL', name: 'Diploma' },
                department: { id: 'd1', code: 'CST', name: 'CST' },
                session: { id: 's1', code: '2025-26', name: '2025-26' },
                term: { id: 't1', name: '1st Semester' },
                batch: { id: 'b1', code: 'CST-25', name: 'CST-25' },
                section: { id: 'sec1', code: 'A', name: 'Section A' },
              },
            },
          }),
          { status: 200 },
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: [
            {
              id: 'req-1',
              status: 'PENDING_VERIFICATION',
              attemptNumber: 1,
              submittedStudentIdNumber: 'SAIC-2026-001',
              submittedAtUtc: '2026-11-26T12:00:00.000Z',
              reviewedAtUtc: null,
              rejectionReason: null,
              hasDuplicateConflict: false,
              student: {
                profileId: 'prof-1',
                userId: 'user-1',
                fullName: 'Nadia Islam',
                email: 'nadia@saic.edu.example',
                phone: '+8801711111112',
                accountStatus: 'PENDING_VERIFICATION',
                program: { id: 'p1', code: 'DIPL', name: 'Diploma' },
                department: { id: 'd1', code: 'CST', name: 'CST' },
                session: { id: 's1', code: '2025-26', name: '2025-26' },
                term: { id: 't1', name: '1st Semester' },
                batch: { id: 'b1', code: 'CST-25', name: 'CST-25' },
                section: { id: 'sec1', code: 'A', name: 'Section A' },
              },
            },
          ],
        }),
        { status: 200 },
      );
    });

    render(<VerificationsPage />);

    await waitFor(() => {
      expect(screen.getByText('Nadia Islam')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Inspect' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Approve Student' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Approve Student' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Confirm Student Verification');

    fireEvent.click(screen.getByRole('button', { name: 'Confirm Approval' }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/proxy/admin/verifications/req-1/approve',
        expect.objectContaining({ method: 'POST' }),
      );
    });
  });

  it('RoutinePage renders real cohort filter dropdowns and empty state', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.startsWith('/api/auth/session')) {
        return new Response(JSON.stringify({ success: true, data: { authenticated: true } }), {
          status: 200,
        });
      }
      if (url.startsWith('/api/proxy/admin/teachers')) {
        return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
      }
      if (url.startsWith('/api/proxy/admin/routine')) {
        return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
      }
      if (url.startsWith('/api/proxy/admin/academics/overview')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              institution: null,
              programs: [
                { id: 'p1', code: 'DIPL', name: 'Diploma', degreeLevel: 'DIPLOMA', isActive: true },
              ],
              departments: [
                { id: 'd1', programId: 'p1', code: 'CST', name: 'CST', isActive: true },
              ],
              sessions: [
                { id: 's1', code: '2025-26', name: '2025-26', isCurrent: true, isActive: true },
              ],
              terms: [
                {
                  id: 't1',
                  sessionId: 's1',
                  name: '1st Semester',
                  sequenceOrder: 1,
                  isActive: true,
                },
              ],
              batches: [
                {
                  id: 'b1',
                  departmentId: 'd1',
                  sessionId: 's1',
                  code: 'CST-25',
                  name: 'CST-25',
                  isActive: true,
                },
              ],
              sections: [
                { id: 'sec1', batchId: 'b1', code: 'A', name: 'Section A', isActive: true },
              ],
              subjects: [],
              offerings: [],
            },
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ success: false }), { status: 404 });
    });

    render(<RoutinePage />);

    await waitFor(() => {
      expect(screen.getByText('No Routine Slots Found')).toBeInTheDocument();
    });
    expect(screen.getByLabelText('Program')).toHaveValue('p1');
    expect(screen.getByText('DIPL')).toBeInTheDocument();
  });
});
