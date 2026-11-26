import { ProgramLevel, type PrismaClient } from '../generated/prisma/client.js';

export const SYSTEM_ROLES = {
  STUDENT: 'STUDENT',
  TEACHER: 'TEACHER',
  ADMIN: 'ADMIN',
  SUPER_ADMIN: 'SUPER_ADMIN',
} as const;

export const PERMISSIONS = {
  STUDENT_PROFILE_READ: 'student.profile.read',
  STUDENT_VERIFY: 'student.verify',
  TEACHER_MANAGE: 'teacher.manage',
  ACADEMIC_STRUCTURE_MANAGE: 'academic.structure.manage',
  ROUTINE_READ: 'routine.read',
  ROUTINE_MANAGE: 'routine.manage',
  ATTENDANCE_READ: 'attendance.read',
  ATTENDANCE_MANAGE: 'attendance.manage',
  ASSIGNMENT_CREATE: 'assignment.create',
  ASSIGNMENT_GRADE: 'assignment.grade',
  RESOURCE_MANAGE: 'resource.manage',
  NOTICE_PUBLISH: 'notice.publish',
  RESULT_PUBLISH: 'result.publish',
  REPORTS_READ: 'reports.read',
  AUDIT_READ: 'audit.read',
} as const;

export const TEACHER_ASSIGNABLE_PERMISSIONS = new Set<string>([
  PERMISSIONS.ROUTINE_READ,
  PERMISSIONS.ROUTINE_MANAGE,
  PERMISSIONS.ATTENDANCE_READ,
  PERMISSIONS.ATTENDANCE_MANAGE,
  PERMISSIONS.ASSIGNMENT_CREATE,
  PERMISSIONS.ASSIGNMENT_GRADE,
  PERMISSIONS.RESOURCE_MANAGE,
  PERMISSIONS.NOTICE_PUBLISH,
]);

const ROLE_DEFINITIONS: Array<{
  code: string;
  name: string;
  description: string;
  permissions: string[];
}> = [
  {
    code: SYSTEM_ROLES.STUDENT,
    name: 'Student',
    description: 'Verified student with scoped access to personal academic records',
    permissions: [
      PERMISSIONS.STUDENT_PROFILE_READ,
      PERMISSIONS.ROUTINE_READ,
      PERMISSIONS.ATTENDANCE_READ,
    ],
  },
  {
    code: SYSTEM_ROLES.TEACHER,
    name: 'Teacher',
    description: 'Faculty member scoped to assigned classes and subject offerings',
    permissions: [
      PERMISSIONS.ROUTINE_READ,
      PERMISSIONS.ATTENDANCE_READ,
      PERMISSIONS.ATTENDANCE_MANAGE,
      PERMISSIONS.ASSIGNMENT_CREATE,
      PERMISSIONS.ASSIGNMENT_GRADE,
      PERMISSIONS.RESOURCE_MANAGE,
    ],
  },
  {
    code: SYSTEM_ROLES.ADMIN,
    name: 'Admin',
    description: 'Institutional administrator managing academics, verification, and teachers',
    permissions: [
      PERMISSIONS.STUDENT_PROFILE_READ,
      PERMISSIONS.STUDENT_VERIFY,
      PERMISSIONS.TEACHER_MANAGE,
      PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE,
      PERMISSIONS.ROUTINE_READ,
      PERMISSIONS.ROUTINE_MANAGE,
      PERMISSIONS.ATTENDANCE_READ,
      PERMISSIONS.ATTENDANCE_MANAGE,
      PERMISSIONS.ASSIGNMENT_CREATE,
      PERMISSIONS.ASSIGNMENT_GRADE,
      PERMISSIONS.RESOURCE_MANAGE,
      PERMISSIONS.NOTICE_PUBLISH,
      PERMISSIONS.REPORTS_READ,
      PERMISSIONS.AUDIT_READ,
    ],
  },
  {
    code: SYSTEM_ROLES.SUPER_ADMIN,
    name: 'Super Admin',
    description: 'Full institutional system administration including result publication',
    permissions: Object.values(PERMISSIONS),
  },
];

const PERMISSION_DESCRIPTIONS: Record<string, string> = {
  [PERMISSIONS.STUDENT_PROFILE_READ]: 'Read own or authorized student academic profile',
  [PERMISSIONS.STUDENT_VERIFY]: 'Review, approve, or reject student verification requests',
  [PERMISSIONS.TEACHER_MANAGE]: 'Provision teacher accounts, assignments, and permissions',
  [PERMISSIONS.ACADEMIC_STRUCTURE_MANAGE]:
    'Configure programs, departments, sessions, terms, batches, sections, and subjects',
  [PERMISSIONS.ROUTINE_READ]: 'Read authorized class and examination routines',
  [PERMISSIONS.ROUTINE_MANAGE]: 'Create and manage authorized class schedules',
  [PERMISSIONS.ATTENDANCE_READ]: 'View attendance summaries and records',
  [PERMISSIONS.ATTENDANCE_MANAGE]: 'Open and submit attendance for assigned classes',
  [PERMISSIONS.ASSIGNMENT_CREATE]: 'Create and publish assignments for assigned cohorts',
  [PERMISSIONS.ASSIGNMENT_GRADE]: 'Review and grade student assignment submissions',
  [PERMISSIONS.RESOURCE_MANAGE]: 'Upload and manage study resources',
  [PERMISSIONS.NOTICE_PUBLISH]: 'Publish institutional or authorized notices',
  [PERMISSIONS.RESULT_PUBLISH]: 'Approve and publish official academic results',
  [PERMISSIONS.REPORTS_READ]: 'Read institutional reports',
  [PERMISSIONS.AUDIT_READ]: 'Inspect sensitive administrative audit logs',
};

const DIPLOMA_DEPARTMENTS = [
  { code: 'CST', name: 'Computer Science & Technology' },
  { code: 'CT', name: 'Civil Technology' },
  { code: 'ET', name: 'Electrical Technology' },
  { code: 'MT', name: 'Mechanical Technology' },
  { code: 'ENT', name: 'Electronics Technology' },
  { code: 'AT', name: 'Architecture Technology' },
  { code: 'AMT', name: 'Automobile Technology' },
  { code: 'RAC', name: 'Refrigeration & Air Conditioning' },
  { code: 'FT', name: 'Food Technology' },
  { code: 'TT', name: 'Telecommunication Technology' },
  { code: 'EMT', name: 'Electromedical Technology' },
  { code: 'MRT', name: 'Marine Technology' },
] as const;

const BSC_DEPARTMENTS = [
  { code: 'CSE', name: 'Computer Science & Engineering' },
  { code: 'EEE', name: 'Electrical & Electronic Engineering' },
  { code: 'CE', name: 'Civil Engineering' },
  { code: 'ME', name: 'Mechanical Engineering' },
  { code: 'ECE', name: 'Electronics & Communication Engineering' },
] as const;

export async function seedBaselineReferenceData(prisma: PrismaClient): Promise<{
  institutionId: string;
  diplomaProgramId: string;
  bscProgramId: string;
}> {
  // 1. Seed Permissions & Roles
  const permissionIdByCode = new Map<string, string>();
  for (const [code, description] of Object.entries(PERMISSION_DESCRIPTIONS)) {
    const perm = await prisma.permission.upsert({
      where: { code },
      update: { description },
      create: { code, description },
    });
    permissionIdByCode.set(code, perm.id);
  }

  for (const roleDef of ROLE_DEFINITIONS) {
    const role = await prisma.role.upsert({
      where: { code: roleDef.code },
      update: { name: roleDef.name, description: roleDef.description, isSystem: true },
      create: {
        code: roleDef.code,
        name: roleDef.name,
        description: roleDef.description,
        isSystem: true,
      },
    });

    for (const permCode of roleDef.permissions) {
      const permissionId = permissionIdByCode.get(permCode);
      if (!permissionId) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId } },
        update: {},
        create: { roleId: role.id, permissionId },
      });
    }
  }

  // 2. Seed Institution & Initial Programs + 17 SRS Departments
  const institution = await prisma.institution.upsert({
    where: { code: 'SAIC' },
    update: {
      name: 'SAIC Institute of Management and Technology',
      shortName: 'SAIC',
      timezone: 'Asia/Dhaka',
      isActive: true,
    },
    create: {
      code: 'SAIC',
      name: 'SAIC Institute of Management and Technology',
      shortName: 'SAIC',
      timezone: 'Asia/Dhaka',
      isActive: true,
    },
  });

  const diplomaProgram = await prisma.program.upsert({
    where: { institutionId_code: { institutionId: institution.id, code: 'DIPLOMA' } },
    update: { name: 'Diploma Engineering', degreeLevel: ProgramLevel.DIPLOMA, durationTerms: 8 },
    create: {
      institutionId: institution.id,
      code: 'DIPLOMA',
      name: 'Diploma Engineering',
      degreeLevel: ProgramLevel.DIPLOMA,
      durationTerms: 8,
    },
  });

  const bscProgram = await prisma.program.upsert({
    where: { institutionId_code: { institutionId: institution.id, code: 'BSC' } },
    update: { name: 'BSc Engineering', degreeLevel: ProgramLevel.BSC, durationTerms: 8 },
    create: {
      institutionId: institution.id,
      code: 'BSC',
      name: 'BSc Engineering',
      degreeLevel: ProgramLevel.BSC,
      durationTerms: 8,
    },
  });

  for (const dept of DIPLOMA_DEPARTMENTS) {
    await prisma.department.upsert({
      where: { programId_code: { programId: diplomaProgram.id, code: dept.code } },
      update: { name: dept.name },
      create: { programId: diplomaProgram.id, code: dept.code, name: dept.name },
    });
  }

  for (const dept of BSC_DEPARTMENTS) {
    await prisma.department.upsert({
      where: { programId_code: { programId: bscProgram.id, code: dept.code } },
      update: { name: dept.name },
      create: { programId: bscProgram.id, code: dept.code, name: dept.name },
    });
  }

  return {
    institutionId: institution.id,
    diplomaProgramId: diplomaProgram.id,
    bscProgramId: bscProgram.id,
  };
}
