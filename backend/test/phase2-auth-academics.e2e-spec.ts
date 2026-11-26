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

const VALID_PNG_BUFFER = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
  'hex',
);

describe('Phase 2 Academic Hierarchy, Auth, RBAC, Verification & Teacher E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let tempRoot: string;
  let prevStorageRoot: string | undefined;

  const adminEmail = `admin.phase2.${Date.now()}@saic.edu.example`;
  const adminPassword = 'AdminPhase2Password!2026';
  let adminAccessToken = '';
  let adminRefreshToken = '';

  let diplomaProgramId = '';
  let bscProgramId = '';
  let cstDeptId = '';
  let eeeDeptId = '';

  let cstSectionId = '';
  let eeeSectionId = '';
  let cstOfferingId = '';
  let eeeOfferingId = '';

  let cstSessionId = '';
  let cstTermId = '';
  let cstBatchId = '';

  beforeAll(async () => {
    tempRoot = await fsp.mkdtemp(path.join(os.tmpdir(), 'saic-phase2-e2e-'));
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

    // Clean test-only dynamic records in reverse FK order while keeping migrations intact.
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
    bscProgramId = seeded.bscProgramId;

    const [cstDept, eeeDept, adminRole] = await Promise.all([
      prisma.department.findFirstOrThrow({ where: { programId: diplomaProgramId, code: 'CST' } }),
      prisma.department.findFirstOrThrow({ where: { programId: bscProgramId, code: 'EEE' } }),
      prisma.role.findUniqueOrThrow({ where: { code: SYSTEM_ROLES.ADMIN } }),
    ]);
    cstDeptId = cstDept.id;
    eeeDeptId = eeeDept.id;

    const adminUser = await prisma.user.create({
      data: {
        email: adminEmail,
        fullName: 'Phase 2 Admin',
        passwordHash: await hasher.hashPassword(adminPassword),
        accountStatus: AccountStatus.VERIFIED,
        emailVerifiedAtUtc: new Date(),
        isActive: true,
      },
    });
    await prisma.userRole.create({
      data: { userId: adminUser.id, roleId: adminRole.id },
    });
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (tempRoot) {
      await fsp.rm(tempRoot, { recursive: true, force: true });
    }
    if (prevStorageRoot === undefined) {
      delete process.env.STORAGE_LOCAL_ROOT;
    } else {
      process.env.STORAGE_LOCAL_ROOT = prevStorageRoot;
    }
  });

  it('1. Public catalog exposes seeded Institution, Diploma (12 depts), and BSc (5 depts)', async () => {
    const res = await request(app.getHttpServer()).get('/api/v1/academics/catalog').expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.programs).toHaveLength(2);
    expect(res.body.data.departments).toHaveLength(17);
  });

  it('2. Auth login, refresh rotation, reuse family revocation, and admin academic structure creation', async () => {
    // Unauthenticated access to admin routes fails with 401
    await request(app.getHttpServer()).get('/api/v1/admin/academics/overview').expect(401);

    const badLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: adminEmail, password: 'WrongPassword123' })
      .expect(401);
    expect(badLogin.body.success).toBe(false);

    const loginRes = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: adminEmail, password: adminPassword })
      .expect(200);

    expect(loginRes.body.data.expiresInSeconds).toBe(900);
    expect(loginRes.body.data.user.roles).toContain('ADMIN');
    expect(loginRes.body.data.user.permissions).toContain('student.verify');
    adminAccessToken = loginRes.body.data.accessToken;
    const rt1 = loginRes.body.data.refreshToken;

    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt1 })
      .expect(200);
    const rt2 = refreshRes.body.data.refreshToken;
    adminRefreshToken = rt2;
    expect(rt2).not.toBe(rt1);

    // Reusing already-rotated rt1 revokes the entire session family!
    const reuseRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt1 })
      .expect(401);
    expect(reuseRes.body.error.code).toBe('REFRESH_TOKEN_REUSED');

    // Now rt2 from the compromised family is also rejected!
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt2 })
      .expect(401);

    // Log in cleanly again for subsequent admin actions
    const freshLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: adminEmail, password: adminPassword })
      .expect(200);
    adminAccessToken = freshLogin.body.data.accessToken;
    adminRefreshToken = freshLogin.body.data.refreshToken;

    // Build Diploma CST hierarchy: Session -> Term -> Batch -> Section -> Subject -> Offering
    const cstSession = await request(app.getHttpServer())
      .post('/api/v1/admin/academics/sessions')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        programId: diplomaProgramId,
        code: 'DIP-25-26',
        name: 'Diploma 2025-2026',
        isCurrent: true,
      })
      .expect(201);
    cstSessionId = cstSession.body.data.id;

    const cstTerm = await request(app.getHttpServer())
      .post('/api/v1/admin/academics/terms')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ sessionId: cstSessionId, name: '1st Semester', sequenceOrder: 1 })
      .expect(201);
    cstTermId = cstTerm.body.data.id;

    const cstBatch = await request(app.getHttpServer())
      .post('/api/v1/admin/academics/batches')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ departmentId: cstDeptId, termId: cstTermId, code: 'CST-25', name: 'CST Batch 25' })
      .expect(201);
    cstBatchId = cstBatch.body.data.id;

    const cstSection = await request(app.getHttpServer())
      .post('/api/v1/admin/academics/sections')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ batchId: cstBatchId, code: 'A', name: 'CST Section A', capacity: 50 })
      .expect(201);
    cstSectionId = cstSection.body.data.id;

    const cstSubject = await request(app.getHttpServer())
      .post('/api/v1/admin/academics/subjects')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        departmentId: cstDeptId,
        code: 'CST-101',
        name: 'Computer Fundamentals',
        creditHours: 3,
      })
      .expect(201);

    const cstOffering = await request(app.getHttpServer())
      .post('/api/v1/admin/academics/offerings')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ subjectId: cstSubject.body.data.id, termId: cstTermId, sectionId: cstSectionId })
      .expect(201);
    cstOfferingId = cstOffering.body.data.id;

    // Build separate BSc EEE hierarchy for cross-department isolation checks
    const eeeSession = await request(app.getHttpServer())
      .post('/api/v1/admin/academics/sessions')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ programId: bscProgramId, code: 'BSC-25-26', name: 'BSc 2025-2026', isCurrent: true })
      .expect(201);
    const eeeTerm = await request(app.getHttpServer())
      .post('/api/v1/admin/academics/terms')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ sessionId: eeeSession.body.data.id, name: '1st Semester', sequenceOrder: 1 })
      .expect(201);
    const eeeBatch = await request(app.getHttpServer())
      .post('/api/v1/admin/academics/batches')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        departmentId: eeeDeptId,
        termId: eeeTerm.body.data.id,
        code: 'EEE-25',
        name: 'EEE Batch 25',
      })
      .expect(201);
    const eeeSection = await request(app.getHttpServer())
      .post('/api/v1/admin/academics/sections')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ batchId: eeeBatch.body.data.id, code: 'A', name: 'EEE Section A' })
      .expect(201);
    eeeSectionId = eeeSection.body.data.id;
    const eeeSubject = await request(app.getHttpServer())
      .post('/api/v1/admin/academics/subjects')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ departmentId: eeeDeptId, code: 'EEE-101', name: 'Circuit Analysis' })
      .expect(201);
    const eeeOffering = await request(app.getHttpServer())
      .post('/api/v1/admin/academics/offerings')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        subjectId: eeeSubject.body.data.id,
        termId: eeeTerm.body.data.id,
        sectionId: eeeSectionId,
      })
      .expect(201);
    eeeOfferingId = eeeOffering.body.data.id;
  });

  it('3. Student registration, private College ID download, duplicate ID rejection, rejection/resubmit, and Verified guard', async () => {
    const studentEmail = 'student.a@saic.edu.example';
    const studentPass = 'StudentPass!2026';

    const regA = await request(app.getHttpServer())
      .post('/api/v1/auth/register/student')
      .field('fullName', 'Student One')
      .field('email', studentEmail)
      .field('phone', '+8801711111111')
      .field('password', studentPass)
      .field('studentIdNumber', 'SAIC-CST-2501')
      .field('programId', diplomaProgramId)
      .field('departmentId', cstDeptId)
      .field('sessionId', cstSessionId)
      .field('termId', cstTermId)
      .field('batchId', cstBatchId)
      .field('sectionId', cstSectionId)
      .attach('collegeIdImage', VALID_PNG_BUFFER, 'college-id.png')
      .expect(201);

    expect(regA.body.data.verificationStatus).toBe('PENDING_VERIFICATION');
    const reqAId = regA.body.data.verificationRequestId;

    // Duplicate Student ID while pending is blocked (409)
    const dupReg = await request(app.getHttpServer())
      .post('/api/v1/auth/register/student')
      .field('fullName', 'Duplicate Student')
      .field('email', 'dup.student@saic.edu.example')
      .field('phone', '+8801722222222')
      .field('password', studentPass)
      .field('studentIdNumber', 'SAIC-CST-2501')
      .field('programId', diplomaProgramId)
      .field('departmentId', cstDeptId)
      .field('sessionId', cstSessionId)
      .field('termId', cstTermId)
      .field('batchId', cstBatchId)
      .field('sectionId', cstSectionId)
      .attach('collegeIdImage', VALID_PNG_BUFFER, 'college-id.png')
      .expect(409);
    expect(dupReg.body.error.code).toBe('DUPLICATE_STUDENT_ID');

    // Pending student logs in, sees status + signed College ID URL, but CANNOT access verified academic route or admin routes
    const loginA = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: studentEmail, password: studentPass })
      .expect(200);
    const studentAToken = loginA.body.data.accessToken;

    const statusRes = await request(app.getHttpServer())
      .get('/api/v1/verification/status')
      .set('Authorization', `Bearer ${studentAToken}`)
      .expect(200);
    expect(statusRes.body.data.accountStatus).toBe('PENDING_VERIFICATION');
    expect(statusRes.body.data.collegeIdSignedUrl).toContain('/api/v1/storage/download?');

    // Signed URL streams raw image bytes privately
    await request(app.getHttpServer()).get(statusRes.body.data.collegeIdSignedUrl).expect(200);

    // Pending student blocked from protected academic route (403 ACCOUNT_NOT_VERIFIED)
    const blockedAcademic = await request(app.getHttpServer())
      .get('/api/v1/students/me/academic')
      .set('Authorization', `Bearer ${studentAToken}`)
      .expect(403);
    expect(blockedAcademic.body.error.code).toBe('ACCOUNT_NOT_VERIFIED');

    // Student cannot self-approve or access admin verification queue
    await request(app.getHttpServer())
      .post(`/api/v1/admin/verifications/${reqAId}/approve`)
      .set('Authorization', `Bearer ${studentAToken}`)
      .send({})
      .expect(403);

    // Admin rejects Student B, requiring reason, then Student B resubmits with corrected ID and gets approved
    const studentBEmail = 'student.b@saic.edu.example';
    const regB = await request(app.getHttpServer())
      .post('/api/v1/auth/register/student')
      .field('fullName', 'Student Two')
      .field('email', studentBEmail)
      .field('phone', '+8801733333333')
      .field('password', studentPass)
      .field('studentIdNumber', 'SAIC-CST-BAD')
      .field('programId', diplomaProgramId)
      .field('departmentId', cstDeptId)
      .field('sessionId', cstSessionId)
      .field('termId', cstTermId)
      .field('batchId', cstBatchId)
      .field('sectionId', cstSectionId)
      .attach('collegeIdImage', VALID_PNG_BUFFER, 'id-b.png')
      .expect(201);
    const reqBId = regB.body.data.verificationRequestId;

    // Empty rejection reason fails validation
    await request(app.getHttpServer())
      .post(`/api/v1/admin/verifications/${reqBId}/reject`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ rejectionReason: 'no' })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/verifications/${reqBId}/reject`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ rejectionReason: 'College ID photo is blurry; please upload a clear scan.' })
      .expect(200);

    const loginB = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: studentBEmail, password: studentPass })
      .expect(200);
    const studentBToken = loginB.body.data.accessToken;

    const resubmitB = await request(app.getHttpServer())
      .post('/api/v1/verification/resubmit')
      .set('Authorization', `Bearer ${studentBToken}`)
      .field('studentIdNumber', 'SAIC-CST-2502')
      .attach('collegeIdImage', VALID_PNG_BUFFER, 'id-b-clear.png')
      .expect(200);
    expect(resubmitB.body.data.attemptNumber).toBe(2);

    // Admin approves Student A
    await request(app.getHttpServer())
      .post(`/api/v1/admin/verifications/${reqAId}/approve`)
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ reviewNotes: 'Verified against registrar sheet' })
      .expect(200);

    // Now Verified Student A accesses their own CST academic profile (never seeing BSc EEE offerings)
    const academicRes = await request(app.getHttpServer())
      .get('/api/v1/students/me/academic')
      .set('Authorization', `Bearer ${studentAToken}`)
      .expect(200);
    expect(academicRes.body.data.verifiedStudentIdNumber).toBe('SAIC-CST-2501');
    expect(academicRes.body.data.department.code).toBe('CST');
    expect(academicRes.body.data.section.subjectOfferings).toHaveLength(1);
    expect(academicRes.body.data.section.subjectOfferings[0].subject.code).toBe('CST-101');
  });

  it('4. Teacher invite provisioning, scoped assigned-class access, unassigned-class 403, and logout revocation', async () => {
    const teacherEmail = 'teacher.cst@saic.edu.example';
    const teacherPassword = 'TeacherSecurePass!2026';

    // Admin cannot assign admin-only permissions to a teacher
    await request(app.getHttpServer())
      .post('/api/v1/admin/teachers')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        fullName: 'Bad Perm Teacher',
        email: 'badperm@saic.edu.example',
        departmentId: cstDeptId,
        designation: 'Lecturer',
        permissionCodes: ['student.verify'],
      })
      .expect(400);

    const provRes = await request(app.getHttpServer())
      .post('/api/v1/admin/teachers')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({
        fullName: 'Farhana Karim',
        email: teacherEmail,
        departmentId: cstDeptId,
        designation: 'Lecturer',
        employeeCode: 'T-CST-01',
        mode: 'invite',
        subjectOfferingIds: [cstOfferingId],
        permissionCodes: ['routine.manage'],
      })
      .expect(201);

    const inviteToken = provRes.body.data.inviteToken as string;
    expect(typeof inviteToken).toBe('string');

    await request(app.getHttpServer())
      .post('/api/v1/auth/accept-teacher-invite')
      .send({
        token: inviteToken,
        password: teacherPassword,
        qualification: 'MSc in CSE',
      })
      .expect(200);

    const teacherLogin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: teacherEmail, password: teacherPassword })
      .expect(200);
    const teacherToken = teacherLogin.body.data.accessToken;
    expect(teacherLogin.body.data.user.permissions).toContain('routine.manage');

    const myAssignments = await request(app.getHttpServer())
      .get('/api/v1/teachers/me/assignments')
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(200);
    expect(myAssignments.body.data.assignments).toHaveLength(1);
    expect(myAssignments.body.data.assignments[0].subject.code).toBe('CST-101');

    // Assigned section returns verified students in that section
    const assignedStudents = await request(app.getHttpServer())
      .get(`/api/v1/teachers/me/classes/${cstSectionId}`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(200);
    expect(assignedStudents.body.data.students).toHaveLength(1);
    expect(assignedStudents.body.data.students[0].studentIdNumber).toBe('SAIC-CST-2501');

    // Unassigned BSc EEE section is strictly forbidden (403 UNASSIGNED_CLASS)
    expect(eeeOfferingId).toBeTruthy();
    const unassignedRes = await request(app.getHttpServer())
      .get(`/api/v1/teachers/me/classes/${eeeSectionId}`)
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(403);
    expect(unassignedRes.body.error.code).toBe('UNASSIGNED_CLASS');

    // Audit logs record sensitive admin actions
    const auditRes = await request(app.getHttpServer())
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);
    expect(auditRes.body.data.length).toBeGreaterThan(0);

    // Admin student directory returns paginated student metadata without exposing private object keys
    const adminStudentsRes = await request(app.getHttpServer())
      .get('/api/v1/admin/students?search=SAIC-CST-2501')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .expect(200);
    expect(adminStudentsRes.body.data.items).toHaveLength(1);
    expect(adminStudentsRes.body.data.items[0].verifiedStudentIdNumber).toBe('SAIC-CST-2501');
    expect(adminStudentsRes.body.data.items[0].collegeIdObjectKey).toBeUndefined();
    expect(adminStudentsRes.body.data.summary.verified).toBeGreaterThanOrEqual(1);

    // Teacher without student.verify cannot list admin student directory
    await request(app.getHttpServer())
      .get('/api/v1/admin/students')
      .set('Authorization', `Bearer ${teacherToken}`)
      .expect(403);

    // Logout revokes admin refresh session
    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send({ refreshToken: adminRefreshToken })
      .expect(200);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: adminRefreshToken })
      .expect(401);
  });
});
