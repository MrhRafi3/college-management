import type { ApiErrorEnvelope, ApiSuccessEnvelope } from './api-client';

export const TEACHER_ASSIGNABLE_PERMISSIONS = [
  'routine.read',
  'routine.manage',
  'attendance.read',
  'attendance.manage',
  'assignment.create',
  'assignment.grade',
  'resource.manage',
  'notice.publish',
] as const;

export interface AcademicRef {
  id: string;
  code?: string;
  name: string;
}

export interface VerificationListItem {
  id: string;
  status: string;
  attemptNumber: number;
  submittedStudentIdNumber: string;
  submittedAtUtc: string;
  reviewedAtUtc: string | null;
  rejectionReason: string | null;
  hasDuplicateConflict: boolean;
  student: {
    profileId: string;
    userId: string;
    fullName: string;
    email: string;
    phone: string;
    accountStatus: string;
    program: AcademicRef;
    department: AcademicRef;
    session: AcademicRef;
    term: AcademicRef;
    batch: AcademicRef;
    section: AcademicRef;
  };
}

export interface VerificationDetail extends VerificationListItem {
  reviewNotes: string | null;
  collegeIdSignedUrl: string;
}

export interface AcademicOverviewPayload {
  institution: { id: string; code: string; name: string } | null;
  programs: Array<{
    id: string;
    code: string;
    name: string;
    degreeLevel: string;
    isActive: boolean;
  }>;
  departments: Array<{
    id: string;
    programId: string;
    code: string;
    name: string;
    isActive: boolean;
  }>;
  sessions: Array<{
    id: string;
    code: string;
    name: string;
    isCurrent: boolean;
    isActive: boolean;
  }>;
  terms: Array<{
    id: string;
    sessionId: string;
    name: string;
    sequenceOrder: number;
    isActive: boolean;
  }>;
  batches: Array<{
    id: string;
    departmentId: string;
    sessionId: string;
    code: string;
    name: string;
    isActive: boolean;
  }>;
  sections: Array<{
    id: string;
    batchId: string;
    code: string;
    name: string;
    isActive: boolean;
  }>;
  subjects: Array<{
    id: string;
    departmentId: string;
    code: string;
    name: string;
    creditHours: number;
    isActive: boolean;
  }>;
  offerings: Array<{
    id: string;
    subjectId: string;
    termId: string;
    sectionId: string;
    isActive: boolean;
    subject: { id: string; code: string; name: string; departmentId: string };
    term: { id: string; name: string; sequenceOrder: number; sessionId: string };
    section: { id: string; code: string; name: string; batchId: string };
  }>;
}

export interface TeacherListItem {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string | null;
  accountStatus: string;
  isActive: boolean;
  employeeCode: string | null;
  designation: string;
  qualification: string | null;
  department: { id: string; code: string; name: string };
  explicitPermissions: string[];
  assignments: Array<{
    id: string;
    section: { id: string; code: string; name: string };
    subjectOfferingId: string;
    subject: { id: string; code: string; name: string };
    term: { id: string; name: string };
  }>;
}

export interface AuthMePayload {
  user: {
    id: string;
    email: string;
    phone: string | null;
    fullName: string;
    accountStatus: string;
    roles: string[];
    permissions: string[];
    createdAt: string;
  };
}

export interface AdminStudentListItem {
  profileId: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  accountStatus: string;
  isActive: boolean;
  studentIdNumber: string;
  verifiedStudentIdNumber: string | null;
  createdAt: string;
  program: AcademicRef & { degreeLevel?: string };
  department: AcademicRef;
  session: AcademicRef;
  term: AcademicRef & { sequenceOrder?: number };
  batch: AcademicRef;
  section: AcademicRef;
  latestVerification: {
    id: string;
    status: string;
    attemptNumber: number;
    submittedAtUtc: string;
    reviewedAtUtc: string | null;
    rejectionReason: string | null;
  } | null;
}

export interface AdminStudentsResponse {
  items: AdminStudentListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: {
    total: number;
    verified: number;
    pendingVerification: number;
    underReview: number;
    rejected: number;
    restricted: number;
  };
}

export interface AuditLogEntry {
  id: string;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  actor: {
    id: string;
    email: string;
    fullName: string;
  } | null;
}

export interface RoutineExceptionItem {
  id: string;
  routineEntryId: string;
  exceptionDate: string;
  type: 'CANCELLED' | 'RESCHEDULED';
  reason: string | null;
  overrideStartTime: string | null;
  overrideEndTime: string | null;
  overrideRoom: string | null;
  routineEntry?: {
    id: string;
    weekday: string;
    startTime: string;
    endTime: string;
    room: string;
    subject: { id: string; code: string; name: string };
    section: { id: string; code: string; name: string };
    teacherProfile: { id: string; user: { fullName: string } };
  };
}

export interface RoutineEntryItem {
  id: string;
  subjectOfferingId: string;
  sessionId: string;
  termId: string;
  departmentId: string;
  batchId: string;
  sectionId: string;
  subjectId: string;
  teacherProfileId: string;
  weekday: string;
  startTime: string;
  endTime: string;
  room: string;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  subject: { id: string; code: string; name: string };
  department: { id: string; code: string; name: string };
  term: { id: string; name: string };
  batch: { id: string; code: string; name: string };
  section: { id: string; code: string; name: string };
  teacherProfile: { id: string; designation: string; user: { id: string; fullName: string } };
  exceptions?: RoutineExceptionItem[];
}

export interface AttendanceSessionSummary {
  id: string;
  subjectOfferingId: string;
  sectionId: string;
  sessionDate: string;
  notes: string | null;
  teacherName?: string;
  subjectOffering: {
    id: string;
    subject: { code: string; name: string };
    section: { id: string; code: string; name: string };
  };
  counts: { total: number; present: number; absent: number; late: number; excused: number };
}

export interface AttendanceSessionDetail {
  id: string;
  subjectOfferingId: string;
  sessionDate: string;
  notes: string | null;
  teacherProfile: { user: { fullName: string } };
  subjectOffering: {
    subject: { code: string; name: string };
    section: { code: string; name: string };
  };
  records: Array<{
    id: string;
    studentProfileId: string;
    status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
    remarks: string | null;
    studentProfile: {
      id: string;
      studentIdNumber: string;
      user: { fullName: string };
    };
  }>;
}

export interface NoticeItem {
  id: string;
  title: string;
  body: string;
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  audienceType: string;
  targetRole: string | null;
  publishedAtUtc: string | null;
  expiresAtUtc: string | null;
  attachmentFilename?: string | null;
  attachmentMimeType?: string | null;
  attachmentSizeBytes?: number | null;
  createdAt: string;
  program?: AcademicRef | null;
  department?: AcademicRef | null;
  section?: AcademicRef | null;
  createdBy?: { id: string; fullName: string };
}

export interface StudyMaterialItem {
  id: string;
  subjectOfferingId: string;
  title: string;
  description: string | null;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  createdAt: string;
  subject: AcademicRef;
  section: AcademicRef;
  department: AcademicRef;
  uploadedByUser: { id: string; fullName: string };
}

export interface AdminAssignmentItem {
  id: string;
  subjectOfferingId: string;
  title: string;
  instructions: string;
  dueAtUtc: string;
  maxMarks: string | number;
  allowResubmission: boolean;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  subjectOffering: {
    id: string;
    subject: AcademicRef;
    section: AcademicRef;
    term: { id: string; name: string };
  };
  teacherProfile: { id: string; user: { fullName: string } };
  _count?: { submissions: number };
}

export interface GradingScaleItem {
  id: string;
  programId: string;
  name: string;
  program: AcademicRef;
  bands: Array<{
    id: string;
    minPercentage: string | number;
    maxPercentage: string | number;
    letterGrade: string;
    gradePoint: string | number;
  }>;
}

export interface ExamItem {
  id: string;
  title: string;
  status: 'DRAFT' | 'REVIEW' | 'PUBLISHED' | 'ARCHIVED';
  examDateUtc: string | null;
  venue?: string | null;
  program: AcademicRef;
  department: AcademicRef;
  term: { id: string; name: string };
  section: AcademicRef;
  subject: AcademicRef;
  gradingScale: GradingScaleItem | null;
  components: Array<{
    id: string;
    name: string;
    maxMarks: string | number;
    sequenceOrder: number;
  }>;
  _count?: { marks: number };
}

export interface ExamDetailPayload {
  exam: ExamItem & {
    marks: Array<{
      id: string;
      examComponentId: string;
      studentProfileId: string;
      marksObtained: string | number;
      remarks: string | null;
    }>;
  };
  students: Array<{
    id: string;
    studentIdNumber: string;
    user: { fullName: string };
  }>;
}

export function toProxyAssetUrl(signedUrl: string | null | undefined): string | null {
  if (!signedUrl) {
    return null;
  }
  if (signedUrl.startsWith('/api/v1/')) {
    return `/api/proxy/${signedUrl.slice('/api/v1/'.length)}`;
  }
  if (signedUrl.startsWith('/storage/')) {
    return `/api/proxy${signedUrl}`;
  }
  return signedUrl;
}

export async function proxyFetch<T>(
  path: string,
  init: RequestInit = {},
): Promise<ApiSuccessEnvelope<T> | ApiErrorEnvelope> {
  const cleanPath = path.replace(/^\/+/, '');
  const headers = new Headers(init.headers);
  if (init.body && typeof init.body === 'string' && !headers.has('content-type')) {
    headers.set('content-type', 'application/json');
  }

  try {
    const response = await fetch(`/api/proxy/${cleanPath}`, {
      ...init,
      headers,
      cache: 'no-store',
    });

    const payload = (await response.json()) as ApiSuccessEnvelope<T> | ApiErrorEnvelope;
    if (!response.ok && payload.success !== false) {
      return {
        success: false,
        error: {
          code: `HTTP_${response.status}`,
          message: `Request failed with status ${response.status}`,
        },
      };
    }
    return payload;
  } catch {
    return {
      success: false,
      error: {
        code: 'PROXY_UNREACHABLE',
        message: 'Unable to reach BFF proxy endpoint.',
      },
    };
  }
}
