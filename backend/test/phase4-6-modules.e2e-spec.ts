import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { PasswordHasherService } from '../src/common/crypto/password-hasher.service.js';
import { AccountStatus } from '../src/generated/prisma/client.js';
import { SYSTEM_ROLES, seedBaselineReferenceData } from '../src/prisma/baseline-seed.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@localhost:5432/saic_campus_test';

const VALID_PDF_BUFFER = Buffer.from(
  '%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n',
  'utf8',
);

describe('Phase 4–6 Core Academic Modules E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let tempRoot: string;
  let prevStorageRoot: string | undefined;

  let superAdminToken = '';
  let teacher1Token = '';
  let teacher2Token = '';
  let studentToken = '';

  let diplomaProgramId = '';
  let cstDeptId = '';
  let termId = '';
  let section1Id = '';
  let section2Id = '';
  let offering1Id = '';
  let offering2Id = '';
  let teacher1ProfileId = '';
  let teacher2ProfileId = '';
  let studentProfileId = '';

  beforeAll(async () => {
    tempRoot = await fsp.mkdtemp(path.join(os.tmpdir(), 'saic-phase4-6-e2e-'));
    prevStorageRoot = process.env.STORAGE_LOCAL_ROOT;
    process.env.STORAGE_LOCAL_ROOT = tempRoot;

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
    const hasher = app.get(PasswordHasherService);

    await prisma.examMark.deleteMany({});
    await prisma.examComponent.deleteMany({});
    await prisma.exam.deleteMany({});
    await prisma.gradingBand.deleteMany({});
    await prisma.gradingScale.deleteMany({});
    await prisma.assignmentSubmission.deleteMany({});
    await prisma.assignment.deleteMany({});
    await prisma.studyMaterial.deleteMany({});
    await prisma.notice.deleteMany({});
    await prisma.attendanceRecord.deleteMany({});
    await prisma.attendanceSession.deleteMany({});
    await prisma.routineEntry.deleteMany({});
    await prisma.auditLog.deleteMany({});
    await prisma.teacherAssignment.deleteMany({});
    await prisma.teacherInvitation.deleteMany({});
    await prisma.teacherProfile.deleteMany({});
    await prisma.verificationRequest.deleteMany({});
    await prisma.studentEnrollment.deleteMany({});
    await prisma.studentProfile.deleteMany({});
    await prisma.refreshSession.deleteMany({});
    await prisma.userPermission.deleteMany({});
    await prisma.userRole.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.subjectOffering.deleteMany({});
    await prisma.subject.deleteMany({});
    await prisma.section.deleteMany({});
    await prisma.batch.deleteMany({});
    await prisma.academicTerm.deleteMany({});
    await prisma.academicSession.deleteMany({});

    const seeded = await seedBaselineReferenceData(prisma);
    diplomaProgramId = seeded.diplomaProgramId;

    const [cstDept, superAdminRole, teacherRole, studentRole] = await Promise.all([
      prisma.department.findFirstOrThrow({ where: { programId: diplomaProgramId, code: 'CST' } }),
      prisma.role.findUniqueOrThrow({ where: { code: SYSTEM_ROLES.SUPER_ADMIN } }),
      prisma.role.findUniqueOrThrow({ where: { code: SYSTEM_ROLES.TEACHER } }),
      prisma.role.findUniqueOrThrow({ where: { code: SYSTEM_ROLES.STUDENT } }),
    ]);
    cstDeptId = cstDept.id;

    const session = await prisma.academicSession.create({
      data: {
        programId: diplomaProgramId,
        code: '2026-27',
        name: '2026-27',
        startDateUtc: new Date('2026-01-01T00:00:00.000Z'),
        endDateUtc: new Date('2026-12-31T00:00:00.000Z'),
        isCurrent: true,
        isActive: true,
      },
    });
    const term = await prisma.academicTerm.create({
      data: {
        sessionId: session.id,
        name: '1st Semester',
        sequenceOrder: 1,
        isActive: true,
      },
    });
    termId = term.id;

    const batch = await prisma.batch.create({
      data: {
        departmentId: cstDeptId,
        termId: term.id,
        code: 'CST-26',
        name: 'CST-26',
        isActive: true,
      },
    });
    const [sec1, sec2] = await Promise.all([
      prisma.section.create({
        data: { batchId: batch.id, code: 'A', name: 'Section A', isActive: true },
      }),
      prisma.section.create({
        data: { batchId: batch.id, code: 'B', name: 'Section B', isActive: true },
      }),
    ]);
    section1Id = sec1.id;
    section2Id = sec2.id;

    const [sub1, sub2] = await Promise.all([
      prisma.subject.create({
        data: {
          departmentId: cstDeptId,
          code: 'CST-101',
          name: 'Computer Fundamentals',
          creditHours: 3,
          isActive: true,
        },
      }),
      prisma.subject.create({
        data: {
          departmentId: cstDeptId,
          code: 'CST-102',
          name: 'Structured Programming',
          creditHours: 4,
          isActive: true,
        },
      }),
    ]);
    const [off1, off2] = await Promise.all([
      prisma.subjectOffering.create({
        data: { subjectId: sub1.id, sectionId: section1Id, termId, isActive: true },
      }),
      prisma.subjectOffering.create({
        data: { subjectId: sub2.id, sectionId: section2Id, termId, isActive: true },
      }),
    ]);
    offering1Id = off1.id;
    offering2Id = off2.id;

    const passwordHash = await hasher.hashPassword('Pass1234!Test');
    const [saUser, t1User, t2User, stUser] = await Promise.all([
      prisma.user.create({
        data: {
          email: 'superadmin.p4@saic.edu.example',
          fullName: 'SAIC Super Admin',
          passwordHash,
          accountStatus: AccountStatus.VERIFIED,
          emailVerifiedAtUtc: new Date(),
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: 'teacher1.p4@saic.edu.example',
          fullName: 'Farhana Karim',
          passwordHash,
          accountStatus: AccountStatus.VERIFIED,
          emailVerifiedAtUtc: new Date(),
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: 'teacher2.p4@saic.edu.example',
          fullName: 'Imran Hossain',
          passwordHash,
          accountStatus: AccountStatus.VERIFIED,
          emailVerifiedAtUtc: new Date(),
          isActive: true,
        },
      }),
      prisma.user.create({
        data: {
          email: 'student.p4@saic.edu.example',
          fullName: 'Amina Rahman',
          passwordHash,
          accountStatus: AccountStatus.VERIFIED,
          emailVerifiedAtUtc: new Date(),
          isActive: true,
        },
      }),
    ]);

    await prisma.userRole.createMany({
      data: [
        { userId: saUser.id, roleId: superAdminRole.id },
        { userId: t1User.id, roleId: teacherRole.id },
        { userId: t2User.id, roleId: teacherRole.id },
        { userId: stUser.id, roleId: studentRole.id },
      ],
    });

    const [t1Prof, t2Prof, stProf] = await Promise.all([
      prisma.teacherProfile.create({
        data: { userId: t1User.id, departmentId: cstDeptId, designation: 'Lecturer' },
      }),
      prisma.teacherProfile.create({
        data: { userId: t2User.id, departmentId: cstDeptId, designation: 'Instructor' },
      }),
      prisma.studentProfile.create({
        data: {
          userId: stUser.id,
          institutionId: seeded.institutionId,
          programId: diplomaProgramId,
          departmentId: cstDeptId,
          sessionId: session.id,
          termId,
          batchId: batch.id,
          sectionId: section1Id,
          studentIdNumber: 'SAIC-CST-2601',
          verifiedStudentIdNumber: 'SAIC-CST-2601',
          collegeIdObjectKey: 'test/college-id.png',
          collegeIdMimeType: 'image/png',
          collegeIdSizeBytes: 128,
        },
      }),
    ]);
    teacher1ProfileId = t1Prof.id;
    teacher2ProfileId = t2Prof.id;
    studentProfileId = stProf.id;

    await prisma.studentEnrollment.create({
      data: {
        studentProfileId: stProf.id,
        termId,
        sectionId: section1Id,
        isActive: true,
      },
    });
    await prisma.teacherAssignment.createMany({
      data: [
        { teacherProfileId: t1Prof.id, sectionId: section1Id, subjectOfferingId: offering1Id },
        { teacherProfileId: t2Prof.id, sectionId: section2Id, subjectOfferingId: offering2Id },
      ],
    });

    const login = async (email: string): Promise<string> => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email, password: 'Pass1234!Test' })
        .expect(200);
      return res.body.data.accessToken as string;
    };

    [superAdminToken, teacher1Token, teacher2Token, studentToken] = await Promise.all([
      login('superadmin.p4@saic.edu.example'),
      login('teacher1.p4@saic.edu.example'),
      login('teacher2.p4@saic.edu.example'),
      login('student.p4@saic.edu.example'),
    ]);
  });

  afterAll(async () => {
    if (app) await app.close();
    if (tempRoot) await fsp.rm(tempRoot, { recursive: true, force: true });
    if (prevStorageRoot === undefined) {
      delete process.env.STORAGE_LOCAL_ROOT;
    } else {
      process.env.STORAGE_LOCAL_ROOT = prevStorageRoot;
    }
  });

  it('1. Routine CRUD, conflict detection (409), publish, and student/teacher scoped reads', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/admin/routine')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        subjectOfferingId: offering1Id,
        teacherProfileId: teacher1ProfileId,
        weekday: 'SUNDAY',
        startTime: '09:00',
        endTime: '10:00',
        room: 'Lab-201',
      })
      .expect(201);

    const routineId = createRes.body.data.id as string;

    // Room conflict at overlapping time -> 409
    await request(app.getHttpServer())
      .post('/api/v1/admin/routine')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        subjectOfferingId: offering2Id,
        teacherProfileId: teacher2ProfileId,
        weekday: 'SUNDAY',
        startTime: '09:30',
        endTime: '10:30',
        room: 'Lab-201',
      })
      .expect(409);

    // Draft is not visible to student yet
    const beforePub = await request(app.getHttpServer())
      .get('/api/v1/students/me/routine')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    expect(beforePub.body.data).toHaveLength(0);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/routine/${routineId}/publish`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);

    const [stRoutine, tRoutine] = await Promise.all([
      request(app.getHttpServer())
        .get('/api/v1/students/me/routine')
        .set('Authorization', `Bearer ${studentToken}`)
        .expect(200),
      request(app.getHttpServer())
        .get('/api/v1/teachers/me/routine')
        .set('Authorization', `Bearer ${teacher1Token}`)
        .expect(200),
    ]);
    expect(stRoutine.body.data).toHaveLength(1);
    expect(tRoutine.body.data).toHaveLength(1);
  });

  it('2. Attendance submission, duplicate 409, cross-teacher 403, audited correction, and student summary', async () => {
    const sessRes = await request(app.getHttpServer())
      .post('/api/v1/teachers/me/attendance/sessions')
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({
        subjectOfferingId: offering1Id,
        sessionDate: '2026-11-26',
        records: [{ studentProfileId, status: 'ABSENT' }],
      })
      .expect(201);

    const sessionId = sessRes.body.data.id as string;

    // Duplicate session for same offering & date -> 409
    await request(app.getHttpServer())
      .post('/api/v1/teachers/me/attendance/sessions')
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({
        subjectOfferingId: offering1Id,
        sessionDate: '2026-11-26',
        records: [{ studentProfileId, status: 'PRESENT' }],
      })
      .expect(409);

    // Teacher 2 cannot mark Teacher 1's offering -> 403
    await request(app.getHttpServer())
      .post('/api/v1/teachers/me/attendance/sessions')
      .set('Authorization', `Bearer ${teacher2Token}`)
      .send({
        subjectOfferingId: offering1Id,
        sessionDate: '2026-11-27',
        records: [{ studentProfileId, status: 'PRESENT' }],
      })
      .expect(403);

    // A teacher assigned to this session must not correct attendance for a
    // student whose active enrollment belongs to a different section.
    await prisma.studentEnrollment.updateMany({
      where: { studentProfileId, termId },
      data: { sectionId: section2Id },
    });
    await prisma.studentProfile.update({
      where: { id: studentProfileId },
      data: { sectionId: section2Id },
    });
    try {
      await request(app.getHttpServer())
        .patch(`/api/v1/attendance/sessions/${sessionId}/correct`)
        .set('Authorization', `Bearer ${teacher1Token}`)
        .send({
          reason: 'Attempted cross-section correction',
          records: [{ studentProfileId, status: 'PRESENT' }],
        })
        .expect(400);
    } finally {
      await prisma.studentEnrollment.updateMany({
        where: { studentProfileId, termId },
        data: { sectionId: section1Id },
      });
      await prisma.studentProfile.update({
        where: { id: studentProfileId },
        data: { sectionId: section1Id },
      });
    }

    // Admin audited correction -> PRESENT
    await request(app.getHttpServer())
      .patch(`/api/v1/attendance/sessions/${sessionId}/correct`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        reason: 'Verified lab presence sheet',
        records: [{ studentProfileId, status: 'PRESENT' }],
      })
      .expect(200);

    const summary = await request(app.getHttpServer())
      .get('/api/v1/students/me/attendance')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    expect(summary.body.data.overall.percentage).toBe(100);
  });

  it('3. Notices CRUD, audience targeting, publish, and student/teacher feed scoping', async () => {
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/admin/notices')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        title: 'Campus Holiday Notice',
        body: 'Campus closed on Friday.',
        priority: 'HIGH',
        audienceType: 'INSTITUTION',
      })
      .expect(201);

    const noticeId = createRes.body.data.id as string;

    await request(app.getHttpServer())
      .post(`/api/v1/admin/notices/${noticeId}/publish`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);

    const [stNotices, tNotices] = await Promise.all([
      request(app.getHttpServer())
        .get('/api/v1/students/me/notices')
        .set('Authorization', `Bearer ${studentToken}`)
        .expect(200),
      request(app.getHttpServer())
        .get('/api/v1/teachers/me/notices')
        .set('Authorization', `Bearer ${teacher1Token}`)
        .expect(200),
    ]);
    expect(stNotices.body.data.some((n: { id: string }) => n.id === noticeId)).toBe(true);
    expect(tNotices.body.data.some((n: { id: string }) => n.id === noticeId)).toBe(true);
  });

  it('4. Study materials upload, cross-teacher 403, no objectKey exposure, and signed download', async () => {
    // Unassigned teacher 2 cannot upload to offering 1
    await request(app.getHttpServer())
      .post('/api/v1/teachers/me/materials')
      .set('Authorization', `Bearer ${teacher2Token}`)
      .field('subjectOfferingId', offering1Id)
      .field('title', 'Unauthorized PDF')
      .attach('file', VALID_PDF_BUFFER, { filename: 'notes.pdf', contentType: 'application/pdf' })
      .expect(403);

    const uploadRes = await request(app.getHttpServer())
      .post('/api/v1/teachers/me/materials')
      .set('Authorization', `Bearer ${teacher1Token}`)
      .field('subjectOfferingId', offering1Id)
      .field('title', 'Week 1 Lecture Notes')
      .attach('file', VALID_PDF_BUFFER, { filename: 'week1.pdf', contentType: 'application/pdf' })
      .expect(201);

    const materialId = uploadRes.body.data.id as string;

    const listRes = await request(app.getHttpServer())
      .get('/api/v1/students/me/materials')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.data[0].objectKey).toBeUndefined();

    const dlMeta = await request(app.getHttpServer())
      .get(`/api/v1/materials/${materialId}/download`)
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    const signedPath = dlMeta.body.data.downloadUrl as string;
    expect(signedPath).toContain('/api/v1/storage/download');

    const dlTarget = signedPath.startsWith('http')
      ? `${new URL(signedPath).pathname}${new URL(signedPath).search}`
      : signedPath;
    const fileRes = await request(app.getHttpServer()).get(dlTarget).expect(200);
    expect(fileRes.headers['content-type']).toContain('application/pdf');
  });

  it('5. Assignments create, publish, student submission, and grading bounds enforcement', async () => {
    const asgRes = await request(app.getHttpServer())
      .post('/api/v1/teachers/me/assignments')
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({
        subjectOfferingId: offering1Id,
        title: 'Lab 1',
        instructions: 'Submit PDF report.',
        dueAtUtc: new Date(Date.now() + 86400000).toISOString(),
        maxMarks: 20,
      })
      .expect(201);

    const asgId = asgRes.body.data.id as string;

    await request(app.getHttpServer())
      .post(`/api/v1/teachers/me/assignments/${asgId}/publish`)
      .set('Authorization', `Bearer ${teacher1Token}`)
      .expect(200);

    const subRes = await request(app.getHttpServer())
      .post(`/api/v1/students/me/assignments/${asgId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .field('textContent', 'Lab 1 report attached.')
      .attach('file', VALID_PDF_BUFFER, { filename: 'lab1.pdf', contentType: 'application/pdf' })
      .expect(200);

    const submissionId = subRes.body.data.id as string;

    // Exceeding maxMarks -> 400
    await request(app.getHttpServer())
      .post(`/api/v1/teachers/me/submissions/${submissionId}/grade`)
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({ marksAwarded: 25 })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/v1/teachers/me/submissions/${submissionId}/grade`)
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({ marksAwarded: 18, feedback: 'Well done' })
      .expect(200);
  });

  it('6. Exams & configurable grading: unconfigured scale returns null grades; published exam locks marks', async () => {
    // Exam 1 without gradingScale
    const ex1Res = await request(app.getHttpServer())
      .post('/api/v1/admin/exams')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        subjectOfferingId: offering1Id,
        title: 'Quiz 1',
        components: [{ name: 'Written', maxMarks: 20 }],
      })
      .expect(201);

    const ex1Id = ex1Res.body.data.id as string;
    const comp1Id = ex1Res.body.data.components[0].id as string;

    await request(app.getHttpServer())
      .post(`/api/v1/exams/${ex1Id}/marks`)
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({ marks: [{ examComponentId: comp1Id, studentProfileId, marksObtained: 18 }] })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/exams/${ex1Id}/publish`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);

    // Locked after publish -> 403
    const lockRes = await request(app.getHttpServer())
      .post(`/api/v1/exams/${ex1Id}/marks`)
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({ marks: [{ examComponentId: comp1Id, studentProfileId, marksObtained: 19 }] })
      .expect(403);
    expect(lockRes.body.error.code).toBe('EXAM_LOCKED_PUBLISHED');

    // Configurable grading scale -> Exam 2
    const scaleRes = await request(app.getHttpServer())
      .post('/api/v1/admin/grading-scales')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        programId: diplomaProgramId,
        name: 'BTEB Diploma Grading',
        bands: [
          { minPercentage: 80, maxPercentage: 100, letterGrade: 'A+', gradePoint: 4.0 },
          { minPercentage: 0, maxPercentage: 79.99, letterGrade: 'B', gradePoint: 3.0 },
        ],
      })
      .expect(201);

    const ex2Res = await request(app.getHttpServer())
      .post('/api/v1/admin/exams')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        subjectOfferingId: offering1Id,
        gradingScaleId: scaleRes.body.data.id,
        title: 'Midterm Exam',
        components: [{ name: 'Theory', maxMarks: 100 }],
      })
      .expect(201);

    const ex2Id = ex2Res.body.data.id as string;
    const comp2Id = ex2Res.body.data.components[0].id as string;

    await request(app.getHttpServer())
      .post(`/api/v1/exams/${ex2Id}/marks`)
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({ marks: [{ examComponentId: comp2Id, studentProfileId, marksObtained: 86 }] })
      .expect(200);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/exams/${ex2Id}/publish`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);

    const resultsRes = await request(app.getHttpServer())
      .get('/api/v1/students/me/results')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);

    const ex1Result = resultsRes.body.data.find((r: { examId: string }) => r.examId === ex1Id);
    const ex2Result = resultsRes.body.data.find((r: { examId: string }) => r.examId === ex2Id);

    expect(ex1Result.gradingConfigured).toBe(false);
    expect(ex1Result.letterGrade).toBeNull();
    expect(ex1Result.gradePoint).toBeNull();

    expect(ex2Result.gradingConfigured).toBe(true);
    expect(ex2Result.letterGrade).toBe('A+');
    expect(Number(ex2Result.gradePoint)).toBe(4);
  });

  it('A1: derives LATE_SUBMITTED server-side and enforces UNDER_REVIEW / RETURNED_FOR_REVISION / RESUBMITTED', async () => {
    const pastDue = new Date(Date.now() - 3600 * 1000).toISOString();
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/teachers/me/assignments')
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({
        subjectOfferingId: offering1Id,
        title: 'Late & Revision Assignment',
        instructions: 'Submit PDF or text',
        dueAtUtc: pastDue,
        maxMarks: 50,
        allowResubmission: false,
        status: 'PUBLISHED',
      })
      .expect(201);

    const assignmentId = createRes.body.data.id as string;

    // Server derives LATE_SUBMITTED because dueAtUtc is in the past
    const subRes = await request(app.getHttpServer())
      .post(`/api/v1/students/me/assignments/${assignmentId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ textContent: 'Late initial attempt' })
      .expect(200);
    expect(subRes.body.data.status).toBe('LATE_SUBMITTED');
    const submissionId = subRes.body.data.id as string;

    // Teacher moves to UNDER_REVIEW
    const reviewRes = await request(app.getHttpServer())
      .post(`/api/v1/teachers/me/submissions/${submissionId}/review`)
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({ status: 'UNDER_REVIEW' })
      .expect(200);
    expect(reviewRes.body.data.status).toBe('UNDER_REVIEW');

    // RETURNED_FOR_REVISION requires feedback
    await request(app.getHttpServer())
      .post(`/api/v1/teachers/me/submissions/${submissionId}/review`)
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({ status: 'RETURNED_FOR_REVISION' })
      .expect(400);

    const returnRes = await request(app.getHttpServer())
      .post(`/api/v1/teachers/me/submissions/${submissionId}/review`)
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({ status: 'RETURNED_FOR_REVISION', feedback: 'Please attach diagram' })
      .expect(200);
    expect(returnRes.body.data.status).toBe('RETURNED_FOR_REVISION');

    // Grading while RETURNED_FOR_REVISION is blocked until student resubmits
    await request(app.getHttpServer())
      .post(`/api/v1/teachers/me/submissions/${submissionId}/grade`)
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({ marksAwarded: 40 })
      .expect(409);

    // Student resubmits even though allowResubmission=false because status is RETURNED_FOR_REVISION
    const resubRes = await request(app.getHttpServer())
      .post(`/api/v1/students/me/assignments/${assignmentId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ textContent: 'Revised attempt with diagram' })
      .expect(200);
    expect(resubRes.body.data.status).toBe('RESUBMITTED');
    expect(resubRes.body.data.attemptCount).toBe(2);

    // Teacher grades resubmission
    const gradeRes = await request(app.getHttpServer())
      .post(`/api/v1/teachers/me/submissions/${submissionId}/grade`)
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({ marksAwarded: 45, feedback: 'Well revised' })
      .expect(200);
    expect(gradeRes.body.data.status).toBe('GRADED');

    // Graded submission cannot be moved back to review
    await request(app.getHttpServer())
      .post(`/api/v1/teachers/me/submissions/${submissionId}/review`)
      .set('Authorization', `Bearer ${teacher1Token}`)
      .send({ status: 'UNDER_REVIEW' })
      .expect(409);
  });

  it('A2: uploads notice attachment, enforces audience isolation, and rejects invalid magic bytes', async () => {
    const validPdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF\n');

    // Reject invalid magic bytes
    await request(app.getHttpServer())
      .post('/api/v1/admin/notices')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .field('title', 'Invalid File Notice')
      .field('body', 'Should fail')
      .field('audienceType', 'INSTITUTION')
      .attach('file', Buffer.from('NOT A PDF'), {
        filename: 'fake.pdf',
        contentType: 'application/pdf',
      })
      .expect(415);

    // Create TEACHER-only notice with valid PDF attachment
    const createRes = await request(app.getHttpServer())
      .post('/api/v1/admin/notices')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .field('title', 'Faculty Circular')
      .field('body', 'Teachers only circular')
      .field('audienceType', 'ROLE')
      .field('targetRole', 'TEACHER')
      .attach('file', validPdf, {
        filename: 'circular.pdf',
        contentType: 'application/pdf',
      })
      .expect(201);

    const noticeId = createRes.body.data.id as string;
    expect(createRes.body.data.attachmentFilename).toBe('circular.pdf');

    await request(app.getHttpServer())
      .post(`/api/v1/admin/notices/${noticeId}/publish`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);

    // Teacher can obtain signed download URL
    const teacherDl = await request(app.getHttpServer())
      .get(`/api/v1/notices/${noticeId}/download`)
      .set('Authorization', `Bearer ${teacher1Token}`)
      .expect(200);
    expect(teacherDl.body.data.downloadUrl).toContain('/api/v1/storage/download');

    // Student is NOT in TEACHER audience -> 403
    await request(app.getHttpServer())
      .get(`/api/v1/notices/${noticeId}/download`)
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(403);
  });

  it('A5 & A8: supports exam venue + student exam schedule, routine exceptions, and privacy-safe teacher directory', async () => {
    // A5: Exam with venue (published vs draft)
    const futureDate = new Date(Date.now() + 7 * 86400 * 1000).toISOString();
    const pubExamRes = await request(app.getHttpServer())
      .post('/api/v1/admin/exams')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        subjectOfferingId: offering1Id,
        title: 'Final Exam',
        examDateUtc: futureDate,
        venue: 'Main Auditorium',
        components: [{ name: 'Written', maxMarks: 100 }],
      })
      .expect(201);
    const pubExamId = pubExamRes.body.data.id as string;

    const draftExamRes = await request(app.getHttpServer())
      .post('/api/v1/admin/exams')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        subjectOfferingId: offering1Id,
        title: 'Secret Draft Exam',
        examDateUtc: futureDate,
        venue: 'Room 999',
        components: [{ name: 'Written', maxMarks: 100 }],
      })
      .expect(201);
    const draftExamId = draftExamRes.body.data.id as string;

    await request(app.getHttpServer())
      .post(`/api/v1/admin/exams/${pubExamId}/publish`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);

    const studentExamsRes = await request(app.getHttpServer())
      .get('/api/v1/students/me/exams')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    const examIds = (studentExamsRes.body.data as Array<{ id: string }>).map((e) => e.id);
    expect(examIds).toContain(pubExamId);
    expect(examIds).not.toContain(draftExamId);
    const foundExam = studentExamsRes.body.data.find((e: { id: string }) => e.id === pubExamId);
    expect(foundExam.venue).toBe('Main Auditorium');

    // A8.1: Routine exceptions (CANCELLED & RESCHEDULED)
    const routineList = await request(app.getHttpServer())
      .get('/api/v1/admin/routine')
      .set('Authorization', `Bearer ${superAdminToken}`)
      .expect(200);
    const routineEntryId = routineList.body.data[0].id as string;

    const cancelRes = await request(app.getHttpServer())
      .post(`/api/v1/admin/routine/${routineEntryId}/exceptions`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({
        exceptionDate: '2026-12-10',
        type: 'CANCELLED',
        reason: 'Public Holiday',
      })
      .expect(201);
    expect(cancelRes.body.data.type).toBe('CANCELLED');

    const studentRoutineRes = await request(app.getHttpServer())
      .get('/api/v1/students/me/routine')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    const entry = studentRoutineRes.body.data.find((r: { id: string }) => r.id === routineEntryId);
    expect(entry.exceptions.length).toBeGreaterThanOrEqual(1);

    // A8.2: Student Teacher Directory omits private contact details
    const dirRes = await request(app.getHttpServer())
      .get('/api/v1/students/me/teachers')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(200);
    expect(dirRes.body.data.length).toBeGreaterThanOrEqual(1);
    const firstTeacher = dirRes.body.data[0];
    expect(firstTeacher.fullName).toBeDefined();
    expect(firstTeacher.email).toBeUndefined();
    expect(firstTeacher.phone).toBeUndefined();
    expect(firstTeacher.permissions).toBeUndefined();
  });

  it('A6: allows authenticated phone update and password change with current-password verification', async () => {
    // Reject wrong current password
    await request(app.getHttpServer())
      .post('/api/v1/auth/me/change-password')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ currentPassword: 'WrongPassword123', newPassword: 'NewPassword123!' })
      .expect(401);

    // Update phone
    const phoneRes = await request(app.getHttpServer())
      .patch('/api/v1/auth/me/profile')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ phone: '+8801711223344' })
      .expect(200);
    expect(phoneRes.body.data.user.phone).toBe('+8801711223344');
    expect(phoneRes.body.data.user.passwordHash).toBeUndefined();

    // Change password
    const passRes = await request(app.getHttpServer())
      .post('/api/v1/auth/me/change-password')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ currentPassword: 'Pass1234!Test', newPassword: 'StudentPass456!' })
      .expect(200);
    expect(passRes.body.data.passwordChanged).toBe(true);

    // Password changes invalidate both existing access tokens and refresh sessions.
    await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .expect(401);
  });
});
