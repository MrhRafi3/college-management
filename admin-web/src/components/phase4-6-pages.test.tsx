import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AttendancePage from '@/app/attendance/page';
import NoticesPage from '@/app/notices/page';
import ResultsPage from '@/app/results/page';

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
});
