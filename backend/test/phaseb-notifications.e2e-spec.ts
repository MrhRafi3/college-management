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
import {
  AccountStatus,
  AssignmentStatus,
  NotificationCategory,
} from '../src/generated/prisma/client.js';
import { AssignmentsService } from '../src/assignments/assignments.service.js';
import { NotificationsService } from '../src/notifications/notifications.service.js';
import { SYSTEM_ROLES, seedBaselineReferenceData } from '../src/prisma/baseline-seed.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgresql://postgres:postgres@localhost:5432/saic_campus_test';

describe('Phase B Notifications & Messaging E2E', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let notificationsService: NotificationsService;
  let tempRoot: string;
  let prevStorageRoot: string | undefined;

  let student1Token = '';
  let student2Token = '';
  let adminToken = '';
  let student1UserId = '';
  let student2UserId = '';

  beforeAll(async () => {
    tempRoot = await fsp.mkdtemp(path.join(os.tmpdir(), 'saic-phaseb-e2e-'));
    prevStorageRoot = process.env.STORAGE_LOCAL_ROOT;
    process.env.STORAGE_LOCAL_ROOT = tempRoot;

    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
    notificationsService = app.get(NotificationsService);
    const hasher = app.get(PasswordHasherService);

    await prisma.notificationDelivery.deleteMany({});
    await prisma.notification.deleteMany({});
    await prisma.notificationPreference.deleteMany({});
    await prisma.deviceToken.deleteMany({});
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
    await prisma.routineException.deleteMany({});
    await prisma.routineEntry.deleteMany({});
    await prisma.studentEnrollment.deleteMany({});
    await prisma.verificationRequest.deleteMany({});
    await prisma.studentProfile.deleteMany({});
    await prisma.teacherAssignment.deleteMany({});
    await prisma.teacherInvitation.deleteMany({});
    await prisma.teacherProfile.deleteMany({});
    await prisma.auditLog.deleteMany({});
    await prisma.refreshSession.deleteMany({});
    await prisma.userRole.deleteMany({});
    await prisma.user.deleteMany({});

    await seedBaselineReferenceData(prisma);

    const passwordHash = await hasher.hashPassword('TestPass123!');
    const studentRole = await prisma.role.findUniqueOrThrow({
      where: { code: SYSTEM_ROLES.STUDENT },
    });
    const superAdminRole = await prisma.role.findUniqueOrThrow({
      where: { code: SYSTEM_ROLES.SUPER_ADMIN },
    });

    const diploma = await prisma.program.findFirstOrThrow({ where: { code: 'DIPLOMA' } });
    const institutionId = diploma.institutionId;
    const dept = await prisma.department.findFirstOrThrow({
      where: { programId: diploma.id, code: 'CST' },
    });
    const session = await prisma.academicSession.findFirstOrThrow({
      where: { programId: diploma.id },
    });
    const term = await prisma.academicTerm.findFirstOrThrow({
      where: { sessionId: session.id },
    });
    const batch = await prisma.batch.upsert({
      where: {
        departmentId_termId_code: {
          departmentId: dept.id,
          termId: term.id,
          code: 'B-NOTIF-1',
        },
      },
      create: {
        departmentId: dept.id,
        termId: term.id,
        code: 'B-NOTIF-1',
        name: 'Notification Batch',
      },
      update: {},
    });
    const section = await prisma.section.upsert({
      where: {
        batchId_code: {
          batchId: batch.id,
          code: 'A',
        },
      },
      create: { batchId: batch.id, code: 'A', name: 'Section A' },
      update: {},
    });

    const s1 = await prisma.user.create({
      data: {
        email: 's1.notif@saic.edu.bd',
        fullName: 'Student One',
        passwordHash,
        accountStatus: AccountStatus.VERIFIED,
        isActive: true,
        userRoles: { create: { roleId: studentRole.id } },
        studentProfile: {
          create: {
            programId: diploma.id,
            departmentId: dept.id,
            sessionId: session.id,
            termId: term.id,
            batchId: batch.id,
            sectionId: section.id,
            institutionId,
            studentIdNumber: 'NOTIF-001',
            verifiedStudentIdNumber: 'NOTIF-001',
            collegeIdObjectKey: 'test/college-id-1.png',
            collegeIdMimeType: 'image/png',
            collegeIdSizeBytes: 1024,
          },
        },
      },
    });
    student1UserId = s1.id;

    const s2 = await prisma.user.create({
      data: {
        email: 's2.notif@saic.edu.bd',
        fullName: 'Student Two',
        passwordHash,
        accountStatus: AccountStatus.VERIFIED,
        isActive: true,
        userRoles: { create: { roleId: studentRole.id } },
        studentProfile: {
          create: {
            programId: diploma.id,
            departmentId: dept.id,
            sessionId: session.id,
            termId: term.id,
            batchId: batch.id,
            sectionId: section.id,
            institutionId,
            studentIdNumber: 'NOTIF-002',
            verifiedStudentIdNumber: 'NOTIF-002',
            collegeIdObjectKey: 'test/college-id-2.png',
            collegeIdMimeType: 'image/png',
            collegeIdSizeBytes: 1024,
          },
        },
      },
    });
    student2UserId = s2.id;

    await prisma.user.create({
      data: {
        email: 'admin.notif@saic.edu.bd',
        fullName: 'Admin User',
        passwordHash,
        accountStatus: AccountStatus.VERIFIED,
        isActive: true,
        userRoles: { create: { roleId: superAdminRole.id } },
      },
    });

    const login1 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 's1.notif@saic.edu.bd', password: 'TestPass123!' })
      .expect(200);
    student1Token = login1.body.data.accessToken;

    const login2 = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 's2.notif@saic.edu.bd', password: 'TestPass123!' })
      .expect(200);
    student2Token = login2.body.data.accessToken;

    const loginAdmin = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'admin.notif@saic.edu.bd', password: 'TestPass123!' })
      .expect(200);
    adminToken = loginAdmin.body.data.accessToken;
  });

  afterAll(async () => {
    await app.close();
    if (prevStorageRoot === undefined) {
      delete process.env.STORAGE_LOCAL_ROOT;
    } else {
      process.env.STORAGE_LOCAL_ROOT = prevStorageRoot;
    }
    await fsp.rm(tempRoot, { recursive: true, force: true });
  });

  it('registers multiple devices, masks tokens, and enforces cross-user ownership', async () => {
    const dev1 = await request(app.getHttpServer())
      .post('/api/v1/notifications/devices')
      .set('Authorization', `Bearer ${student1Token}`)
      .send({
        platform: 'ANDROID',
        token: 'android-device-token-alpha-123456',
        deviceLabel: 'Pixel 7',
      })
      .expect(201);

    expect(dev1.body.data.token).toBeUndefined();
    expect(dev1.body.data.tokenPreview).toContain('...');

    await request(app.getHttpServer())
      .post('/api/v1/notifications/devices')
      .set('Authorization', `Bearer ${student1Token}`)
      .send({
        platform: 'IOS',
        token: 'ios-device-token-beta-987654',
        deviceLabel: 'iPhone 15',
      })
      .expect(201);

    const listRes = await request(app.getHttpServer())
      .get('/api/v1/notifications/devices')
      .set('Authorization', `Bearer ${student1Token}`)
      .expect(200);
    expect(listRes.body.data).toHaveLength(2);

    // Student 2 cannot delete Student 1's device
    await request(app.getHttpServer())
      .delete(`/api/v1/notifications/devices/${dev1.body.data.id}`)
      .set('Authorization', `Bearer ${student2Token}`)
      .expect(404);

    // Student 1 can unregister by token on logout
    await request(app.getHttpServer())
      .post('/api/v1/notifications/devices/unregister')
      .set('Authorization', `Bearer ${student1Token}`)
      .send({ token: 'ios-device-token-beta-987654' })
      .expect(200);
  });

  it('manages notification preferences and enforces idempotency + recipient isolation', async () => {
    const prefsRes = await request(app.getHttpServer())
      .get('/api/v1/notifications/preferences')
      .set('Authorization', `Bearer ${student1Token}`)
      .expect(200);
    expect(prefsRes.body.data).toHaveLength(7);

    await request(app.getHttpServer())
      .put('/api/v1/notifications/preferences')
      .set('Authorization', `Bearer ${student1Token}`)
      .send({
        preferences: [
          {
            category: NotificationCategory.NOTICE,
            inAppEnabled: true,
            pushEnabled: false,
          },
        ],
      })
      .expect(200);

    // Publish a notice as admin -> creates notifications for students
    const noticeRes = await request(app.getHttpServer())
      .post('/api/v1/admin/notices')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: 'Phase B Campus Notice',
        body: 'Classes resume at 9 AM.',
        audienceType: 'INSTITUTION',
        priority: 'HIGH',
      })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/admin/notices/${noticeRes.body.data.id}/publish`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    // Wait briefly for async dispatch
    await new Promise((r) => setTimeout(r, 150));

    // Re-dispatch same idempotencyKeyPrefix -> must NOT create duplicate
    const dup = await notificationsService.dispatchToUsers({
      recipientUserIds: [student1UserId],
      category: NotificationCategory.NOTICE,
      type: 'NOTICE_PUBLISHED',
      title: 'Phase B Campus Notice',
      body: 'Classes resume at 9 AM.',
      deepLinkRoute: '/student/notices',
      idempotencyKeyPrefix: `notice:published:${noticeRes.body.data.id}`,
    });
    expect(dup.createdCount).toBe(0);

    const s1Notifs = await request(app.getHttpServer())
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${student1Token}`)
      .expect(200);
    expect(s1Notifs.body.data.items.length).toBeGreaterThanOrEqual(1);
    expect(s1Notifs.body.data.unreadCount).toBeGreaterThanOrEqual(1);

    const notifId = s1Notifs.body.data.items[0].id;

    // Student 2 cannot mark Student 1's notification read
    await request(app.getHttpServer())
      .patch(`/api/v1/notifications/${notifId}/read`)
      .set('Authorization', `Bearer ${student2Token}`)
      .expect(404);

    // Student 1 marks read
    await request(app.getHttpServer())
      .patch(`/api/v1/notifications/${notifId}/read`)
      .set('Authorization', `Bearer ${student1Token}`)
      .expect(200);

    // Student 2 mark-all-read only updates Student 2
    const s2UnreadBefore = await request(app.getHttpServer())
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${student2Token}`)
      .expect(200);
    expect(s2UnreadBefore.body.data.unreadCount).toBeGreaterThanOrEqual(1);

    await request(app.getHttpServer())
      .post('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${student2Token}`)
      .expect(200);

    const s2UnreadAfter = await request(app.getHttpServer())
      .get('/api/v1/notifications/unread-count')
      .set('Authorization', `Bearer ${student2Token}`)
      .expect(200);
    expect(s2UnreadAfter.body.data.unreadCount).toBe(0);
    expect(student2UserId).toBeTruthy();
  });

  it('dispatches notification once when publishing a DRAFT assignment via setAssignmentStatus', async () => {
    const assignmentsService = app.get(AssignmentsService);
    const hasher = app.get(PasswordHasherService);
    const teacherRole = await prisma.role.findUniqueOrThrow({
      where: { code: SYSTEM_ROLES.TEACHER },
    });
    const diploma = await prisma.program.findFirstOrThrow({ where: { code: 'DIPLOMA' } });
    const dept = await prisma.department.findFirstOrThrow({
      where: { programId: diploma.id, code: 'CST' },
    });
    const session = await prisma.academicSession.findFirstOrThrow({
      where: { programId: diploma.id },
    });
    const term = await prisma.academicTerm.findFirstOrThrow({
      where: { sessionId: session.id },
    });
    const batch = await prisma.batch.findFirstOrThrow({
      where: { departmentId: dept.id, termId: term.id, code: 'B-NOTIF-1' },
    });
    const section = await prisma.section.findFirstOrThrow({
      where: { batchId: batch.id, code: 'A' },
    });
    const s1Profile = await prisma.studentProfile.findUniqueOrThrow({
      where: { userId: student1UserId },
    });

    await prisma.studentEnrollment.upsert({
      where: {
        studentProfileId_termId: {
          studentProfileId: s1Profile.id,
          termId: term.id,
        },
      },
      create: {
        studentProfileId: s1Profile.id,
        sectionId: section.id,
        termId: term.id,
        isActive: true,
      },
      update: { isActive: true, sectionId: section.id },
    });

    const subject = await prisma.subject.upsert({
      where: { departmentId_code: { departmentId: dept.id, code: 'CST-NOTIF' } },
      create: {
        departmentId: dept.id,
        code: 'CST-NOTIF',
        name: 'Notification Testing',
        creditHours: 3,
      },
      update: {},
    });
    const offering =
      (await prisma.subjectOffering.findFirst({
        where: { sectionId: section.id, termId: term.id, subjectId: subject.id },
      })) ??
      (await prisma.subjectOffering.create({
        data: {
          sectionId: section.id,
          termId: term.id,
          subjectId: subject.id,
          isActive: true,
        },
      }));

    const passwordHash = await hasher.hashPassword('TestPass123!');
    const teacherUser = await prisma.user.create({
      data: {
        email: 'teacher.notif@saic.edu.bd',
        fullName: 'Teacher Notif',
        passwordHash,
        accountStatus: AccountStatus.VERIFIED,
        isActive: true,
        userRoles: { create: { roleId: teacherRole.id } },
      },
    });
    const teacherProfile = await prisma.teacherProfile.create({
      data: {
        userId: teacherUser.id,
        departmentId: dept.id,
        employeeCode: 'EMP-NOTIF-1',
        designation: 'Lecturer',
        isActive: true,
      },
    });

    await prisma.teacherAssignment.create({
      data: {
        teacherProfileId: teacherProfile.id,
        sectionId: section.id,
        subjectOfferingId: offering.id,
        isActive: true,
      },
    });

    const draft = await assignmentsService.createAssignment(teacherUser.id, {
      subjectOfferingId: offering.id,
      title: 'Draft Lab Assignment',
      instructions: 'Complete exercises 1-3.',
      dueAtUtc: new Date(Date.now() + 86400_000).toISOString(),
      maxMarks: 20,
      status: AssignmentStatus.DRAFT,
    });

    await new Promise((r) => setTimeout(r, 100));
    const countBeforePublish = await prisma.notification.count({
      where: {
        recipientUserId: student1UserId,
        idempotencyKey: `assignment:published:${draft.id}`,
      },
    });
    expect(countBeforePublish).toBe(0);

    await assignmentsService.setAssignmentStatus(
      teacherUser.id,
      draft.id,
      AssignmentStatus.PUBLISHED,
    );
    await new Promise((r) => setTimeout(r, 100));

    // Re-applying PUBLISHED must not duplicate
    await assignmentsService.setAssignmentStatus(
      teacherUser.id,
      draft.id,
      AssignmentStatus.PUBLISHED,
    );
    await new Promise((r) => setTimeout(r, 100));

    const countAfterPublish = await prisma.notification.count({
      where: {
        recipientUserId: student1UserId,
        idempotencyKey: `assignment:published:${draft.id}`,
      },
    });
    expect(countAfterPublish).toBe(1);
  });
});
