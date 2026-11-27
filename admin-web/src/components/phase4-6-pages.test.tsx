import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AttendancePage from '@/app/attendance/page';
import NoticesPage from '@/app/notices/page';
import ResultsPage from '@/app/results/page';
import RoutinePage from '@/app/routine/page';
import StudentsPage from '@/app/students/page';

vi.mock('next/navigation', () => ({
  usePathname: () => '/notices',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

describe('Phase 4–6 Admin Web Pages', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('NoticesPage creates a draft notice and requires confirmation before publishing', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.startsWith('/api/auth/session')) {
        return new Response(JSON.stringify({ success: true, data: { authenticated: true } }), {
          status: 200,
        });
      }
      if (url.startsWith('/api/proxy/admin/notices') && (!init?.method || init.method === 'GET')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: [
              {
                id: 'n-1',
                title: 'Semester Registration Notice',
                body: 'Complete registration by Sunday.',
                priority: 'HIGH',
                status: 'DRAFT',
                audienceType: 'INSTITUTION',
                createdAt: '2026-11-26T00:00:00.000Z',
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.startsWith('/api/proxy/admin/notices/n-1/publish')) {
        return new Response(
          JSON.stringify({ success: true, data: { id: 'n-1', status: 'PUBLISHED' } }),
          {
            status: 200,
          },
        );
      }
      return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
    });

    render(<NoticesPage />);

    await waitFor(() => {
      expect(screen.getByText('Semester Registration Notice')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Publish' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/proxy/admin/notices/n-1/publish',
        expect.objectContaining({ method: 'POST' }),
      );
    });
  });

  it('AttendancePage inspects a session and submits an audited correction with reason', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.startsWith('/api/auth/session')) {
        return new Response(JSON.stringify({ success: true, data: { authenticated: true } }), {
          status: 200,
        });
      }
      if (url.startsWith('/api/proxy/admin/attendance/sessions')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: [
              {
                id: 'att-1',
                subjectOfferingId: 'off-1',
                sectionId: 'sec-1',
                sessionDate: '2026-11-26',
                notes: null,
                teacherName: 'Farhana Karim',
                subjectOffering: {
                  id: 'off-1',
                  subject: { code: 'CST-101', name: 'Computer Fundamentals' },
                  section: { id: 'sec-1', code: 'A', name: 'Section A' },
                },
                counts: { total: 1, present: 0, absent: 1, late: 0, excused: 0 },
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url === '/api/proxy/attendance/sessions/att-1') {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              id: 'att-1',
              subjectOfferingId: 'off-1',
              sessionDate: '2026-11-26',
              notes: null,
              teacherProfile: { user: { fullName: 'Farhana Karim' } },
              subjectOffering: {
                subject: { code: 'CST-101', name: 'Computer Fundamentals' },
                section: { code: 'A', name: 'Section A' },
              },
              records: [
                {
                  id: 'rec-1',
                  studentProfileId: 'prof-1',
                  status: 'ABSENT',
                  remarks: null,
                  studentProfile: {
                    id: 'prof-1',
                    studentIdNumber: 'SAIC-CST-2501',
                    user: { fullName: 'Amina Rahman' },
                  },
                },
              ],
            },
          }),
          { status: 200 },
        );
      }
      if (url === '/api/proxy/attendance/sessions/att-1/correct' && init?.method === 'PATCH') {
        return new Response(JSON.stringify({ success: true, data: { id: 'att-1' } }), {
          status: 200,
        });
      }
      return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
    });

    render(<AttendancePage />);

    await waitFor(() => {
      expect(screen.getByText(/CST-101/)).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Inspect' }));
    await waitFor(() => {
      expect(screen.getByText('Amina Rahman')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByPlaceholderText(/Reason for modifying submitted attendance/i), {
      target: { value: 'Verified medical leave certificate' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Audited Correction' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Correction' }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/proxy/attendance/sessions/att-1/correct',
        expect.objectContaining({ method: 'PATCH' }),
      );
    });
  });

  it('ResultsPage shows configurable grading scales and locks mark entry on PUBLISHED exams', async () => {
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
              departments: [],
              sessions: [],
              terms: [
                {
                  id: 't1',
                  sessionId: 's1',
                  name: '1st Semester',
                  sequenceOrder: 1,
                  isActive: true,
                },
              ],
              batches: [],
              sections: [],
              subjects: [],
              offerings: [],
            },
          }),
          { status: 200 },
        );
      }
      if (url.startsWith('/api/proxy/admin/grading-scales')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: [
              {
                id: 'gs-1',
                name: 'BTEB Diploma Scale',
                isActive: true,
                program: { id: 'p1', code: 'DIPL', name: 'Diploma' },
                bands: [
                  {
                    id: 'b1',
                    letterGrade: 'A+',
                    minPercentage: 80,
                    maxPercentage: 100,
                    gradePoint: 4.0,
                  },
                ],
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.startsWith('/api/proxy/admin/exams')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: [
              {
                id: 'ex-1',
                title: 'Final Exam',
                status: 'PUBLISHED',
                examDateUtc: null,
                program: { id: 'p1', code: 'DIPL', name: 'Diploma' },
                department: { id: 'd1', code: 'CST', name: 'CST' },
                term: { id: 't1', name: '1st Semester' },
                section: { id: 'sec-1', code: 'A', name: 'Section A' },
                subject: { id: 'sub-1', code: 'CST-101', name: 'Computer Fundamentals' },
                gradingScale: null,
                components: [{ id: 'c1', name: 'Theory', maxMarks: 100, sequenceOrder: 1 }],
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url === '/api/proxy/exams/ex-1') {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              exam: {
                id: 'ex-1',
                title: 'Final Exam',
                status: 'PUBLISHED',
                subject: { id: 'sub-1', code: 'CST-101', name: 'Computer Fundamentals' },
                gradingScale: null,
                components: [{ id: 'c1', name: 'Theory', maxMarks: 100, sequenceOrder: 1 }],
                marks: [],
              },
              students: [
                {
                  id: 'prof-1',
                  studentIdNumber: 'SAIC-CST-2501',
                  user: { fullName: 'Amina Rahman' },
                },
              ],
            },
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
    });

    render(<ResultsPage />);

    await waitFor(() => {
      expect(screen.getByText(/BTEB Diploma Scale/)).toBeInTheDocument();
      expect(screen.getByText('Final Exam')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Marks Sheet' }));
    await waitFor(() => {
      expect(screen.getByText('Amina Rahman')).toBeInTheDocument();
    });
    expect(screen.getAllByRole('spinbutton').at(-1)).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Save Marks' })).not.toBeInTheDocument();
  });

  it('StudentsPage allows updating student cohort enrollment', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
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
                { id: 'p1', code: 'DIP', name: 'Diploma', degreeLevel: 'DIPLOMA', isActive: true },
              ],
              departments: [
                { id: 'd1', programId: 'p1', code: 'CST', name: 'Computer', isActive: true },
              ],
              sessions: [{ id: 's1', code: '2026', name: '2026', isCurrent: true, isActive: true }],
              terms: [
                { id: 't1', sessionId: 's1', name: '1st Sem', sequenceOrder: 1, isActive: true },
              ],
              batches: [
                {
                  id: 'b1',
                  departmentId: 'd1',
                  sessionId: 's1',
                  code: 'B1',
                  name: 'Batch 1',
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
      if (url.startsWith('/api/proxy/admin/students?')) {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              items: [
                {
                  profileId: 'prof-1',
                  userId: 'u-1',
                  fullName: 'Amina Rahman',
                  email: 'amina@saic.edu.example',
                  phone: '+8801700000000',
                  accountStatus: 'VERIFIED',
                  isActive: true,
                  studentIdNumber: 'SAIC-CST-2501',
                  verifiedStudentIdNumber: 'SAIC-CST-2501',
                  createdAt: '2026-11-26T00:00:00.000Z',
                  program: { id: 'p1', code: 'DIP', name: 'Diploma' },
                  department: { id: 'd1', code: 'CST', name: 'Computer' },
                  session: { id: 's1', code: '2026', name: '2026' },
                  term: { id: 't1', name: '1st Sem' },
                  batch: { id: 'b1', code: 'B1', name: 'Batch 1' },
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
      if (url === '/api/proxy/admin/students/prof-1/enrollment' && init?.method === 'PATCH') {
        return new Response(
          JSON.stringify({
            success: true,
            data: {
              program: { id: 'p1', code: 'DIP', name: 'Diploma' },
              department: { id: 'd1', code: 'CST', name: 'Computer' },
              session: { id: 's1', code: '2026', name: '2026' },
              term: { id: 't1', name: '1st Sem' },
              batch: { id: 'b1', code: 'B1', name: 'Batch 1' },
              section: { id: 'sec1', code: 'A', name: 'Section A' },
            },
          }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
    });

    render(<StudentsPage />);
    await waitFor(() => {
      expect(screen.getByText('Amina Rahman')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'View Profile' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Update Enrollment' })).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Update Enrollment' }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/proxy/admin/students/prof-1/enrollment',
        expect.objectContaining({ method: 'PATCH' }),
      );
    });
  });

  it('RoutinePage lists and removes schedule exceptions', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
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
      if (url === '/api/proxy/admin/routine/exceptions') {
        return new Response(
          JSON.stringify({
            success: true,
            data: [
              {
                id: 'ex-1',
                routineEntryId: 'r-1',
                exceptionDate: '2026-12-10T00:00:00.000Z',
                type: 'CANCELLED',
                reason: 'Public Holiday',
                overrideStartTime: null,
                overrideEndTime: null,
                overrideRoom: null,
                routineEntry: {
                  id: 'r-1',
                  weekday: 'SUNDAY',
                  startTime: '09:00',
                  endTime: '10:00',
                  room: '302',
                  subject: { id: 'sub-1', code: 'CST-101', name: 'Computer' },
                  section: { id: 'sec-1', code: 'A', name: 'Section A' },
                  teacherProfile: { id: 't-1', user: { fullName: 'Teacher' } },
                },
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url === '/api/proxy/admin/routine/exceptions/ex-1' && init?.method === 'DELETE') {
        return new Response(JSON.stringify({ success: true, data: { deleted: true } }), {
          status: 200,
        });
      }
      return new Response(JSON.stringify({ success: true, data: [] }), { status: 200 });
    });

    render(<RoutinePage />);
    await waitFor(() => {
      expect(screen.getByText(/Schedule Exceptions \(1\)/)).toBeInTheDocument();
      expect(screen.getByText(/Public Holiday/)).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/proxy/admin/routine/exceptions/ex-1',
        expect.objectContaining({ method: 'DELETE' }),
      );
    });
  });
});
