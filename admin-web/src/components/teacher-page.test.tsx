import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import TeachersPage from '../app/teachers/page';

const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
  usePathname: () => '/teachers',
}));

const teacher = {
  id: 'teacher-1',
  userId: 'user-1',
  fullName: 'Nadia Rahman',
  email: 'nadia@saic.edu.example',
  phone: '+8801700000000',
  accountStatus: 'VERIFIED',
  isActive: true,
  employeeCode: 'FAC-104',
  designation: 'Senior Lecturer',
  qualification: 'MSc Computer Science',
  department: { id: 'dept-1', code: 'CST', name: 'Computer Science' },
  explicitPermissions: ['attendance.manage'],
  assignments: [
    {
      id: 'assignment-1',
      section: { id: 'section-1', code: 'A', name: 'Section A' },
      subjectOfferingId: 'offering-1',
      subject: { id: 'subject-1', code: 'CSE101', name: 'Programming Fundamentals' },
      term: { id: 'term-1', name: 'First Term' },
    },
  ],
};

const overview = {
  institution: null,
  programs: [],
  departments: [
    { id: 'dept-1', programId: 'program-1', code: 'CST', name: 'Computer Science', isActive: true },
  ],
  sessions: [],
  terms: [],
  batches: [],
  sections: [],
  subjects: [],
  offerings: [
    {
      id: 'offering-1',
      subjectId: 'subject-1',
      termId: 'term-1',
      sectionId: 'section-1',
      isActive: true,
      subject: { id: 'subject-1', code: 'CSE101', name: 'Programming Fundamentals', departmentId: 'dept-1' },
      term: { id: 'term-1', name: 'First Term', sequenceOrder: 1, sessionId: 'session-1' },
      section: { id: 'section-1', code: 'A', name: 'Section A', batchId: 'batch-1' },
    },
  ],
};

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify({ success: true, data }), { status });
}

function mockTeacherApis() {
  const requests: Array<{ url: string; method: string; body?: string }> = [];
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
    const method = init?.method ?? 'GET';
    requests.push({ url, method, body: typeof init?.body === 'string' ? init.body : undefined });
    if (url.startsWith('/api/auth/session')) return new Response('{}', { status: 200 });
    if (url.startsWith('/api/proxy/auth/me')) {
      return jsonResponse({
        user: {
          id: 'admin-1', email: 'admin@saic.edu.example', phone: null,
          fullName: 'Admin User', accountStatus: 'VERIFIED', roles: ['SUPER_ADMIN'],
          permissions: ['teacher.manage'], createdAt: '2026-11-30T00:00:00.000Z',
        },
      });
    }
    if (url.startsWith('/api/proxy/admin/academics/overview')) return jsonResponse(overview);
    if (url.startsWith('/api/proxy/admin/teachers') && method === 'GET') return jsonResponse([teacher]);
    if (url.startsWith('/api/proxy/admin/teachers') && method === 'PUT') return jsonResponse({});
    if (url.startsWith('/api/proxy/admin/teachers') && method === 'POST') {
      return jsonResponse({ teacherProfileId: 'teacher-2', inviteToken: 'invite-token-once' });
    }
    return new Response(JSON.stringify({ success: false }), { status: 404 });
  });
  return requests;
}

describe('TeachersPage premium management workspace', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    pushMock.mockReset();
  });

  it('filters the real directory, expands profile details, and saves access scope through existing APIs', async () => {
    const requests = mockTeacherApis();
    render(<TeachersPage />);

    expect(await screen.findByRole('heading', { name: 'Nadia Rahman' })).toBeInTheDocument();
    expect(screen.getByText('Faculty records').parentElement).toHaveTextContent('1');

    fireEvent.click(screen.getByRole('button', { name: 'View details' }));
    expect(screen.getByText('MSc Computer Science')).toBeInTheDocument();
    expect(screen.getByText(/Programming Fundamentals/)).toBeInTheDocument();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search teachers' }), {
      target: { value: 'missing teacher' },
    });
    expect(screen.getByText('No teachers match these filters')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]);
    expect(await screen.findByRole('heading', { name: 'Nadia Rahman' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Manage access' }));
    expect(screen.getByRole('dialog', { name: 'Manage Nadia Rahman' })).toBeInTheDocument();
    const permission = screen.getByRole('checkbox', { name: /assignment\.create/i });
    fireEvent.click(permission);
    fireEvent.click(screen.getByRole('button', { name: 'Save access scope' }));

    await waitFor(() => {
      expect(requests.some((request) => request.url.endsWith('/assignments') && request.method === 'PUT')).toBe(true);
      expect(requests.some((request) => request.url.endsWith('/permissions') && request.method === 'PUT')).toBe(true);
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Updated assignments and permissions for Nadia Rahman.');
  });

  it('provisions a teacher in the dialog and presents the actual one-time token', async () => {
    const requests = mockTeacherApis();
    render(<TeachersPage />);

    fireEvent.click(await screen.findByRole('button', { name: 'Add teacher' }));
    expect(screen.getByRole('dialog', { name: 'Provision a teacher' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'Samiul Karim' } });
    fireEvent.change(screen.getByLabelText('Institutional email'), { target: { value: 'samiul@saic.edu.example' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create teacher account' }));

    await waitFor(() => expect(requests.some((request) => request.url.endsWith('/admin/teachers') && request.method === 'POST')).toBe(true));
    expect(await screen.findByLabelText('New teacher invite token')).toHaveTextContent('invite-token-once');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await screen.findByRole('status')).toHaveTextContent('Teacher account provisioned successfully.');
  });
});
