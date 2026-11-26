import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:saic_campus/core/network/dto/api_envelope.dart';
import 'package:saic_campus/core/network/dto/auth_dtos.dart';

void main() {
  test('ApiSuccessEnvelope parses /api/v1/health OpenAPI contract payload', () {
    const rawJson = '''
    {
      "success": true,
      "data": {
        "status": "ok",
        "database": "up",
        "timestampUtc": "2026-11-26T12:00:00.000Z",
        "storageDriver": "local"
      },
      "message": "Operation completed successfully"
    }
    ''';

    final envelope = ApiSuccessEnvelope<HealthStatusDto>.fromJson(
      jsonDecode(rawJson) as Map<String, dynamic>,
      (raw) => HealthStatusDto.fromJson(raw as Map<String, dynamic>),
    );

    expect(envelope.success, isTrue);
    expect(envelope.data.status, 'ok');
    expect(envelope.data.database, 'up');
    expect(envelope.data.storageDriver, 'local');
    expect(
      envelope.data.timestampUtc.toIso8601String(),
      '2026-11-26T12:00:00.000Z',
    );
  });

  test('ApiErrorEnvelope parses /api/v1 error contract payload', () {
    const rawJson = '''
    {
      "success": false,
      "error": {
        "code": "FORBIDDEN",
        "message": "Invalid or expired signed storage token"
      }
    }
    ''';

    final envelope = ApiErrorEnvelope.fromJson(
      jsonDecode(rawJson) as Map<String, dynamic>,
    );

    expect(envelope.success, isFalse);
    expect(envelope.error.code, 'FORBIDDEN');
    expect(envelope.error.message, 'Invalid or expired signed storage token');
  });

  test(
    'Phase 2 Auth, Catalog, Verification, and Teacher DTOs parse cleanly',
    () {
      final login = AuthLoginResponseDto.fromJson(const <String, dynamic>{
        'accessToken': 'acc-1',
        'refreshToken': 'ref-1',
        'expiresInSeconds': 900,
        'user': <String, dynamic>{
          'id': 'u-1',
          'email': 'student@saic.edu.example',
          'fullName': 'Amina Rahman',
          'accountStatus': 'VERIFIED',
          'roles': <String>['STUDENT'],
          'permissions': <String>['student.profile.read'],
        },
      });
      expect(login.user.isStudent, isTrue);
      expect(login.user.isVerified, isTrue);

      final verification = VerificationStatusDto.fromJson(
        const <String, dynamic>{
          'accountStatus': 'REJECTED',
          'studentIdNumber': 'CST-101',
          'latestRequest': <String, dynamic>{
            'id': 'vr-1',
            'status': 'REJECTED',
            'attemptNumber': 1,
            'rejectionReason': 'Blurry photo',
          },
        },
      );
      expect(verification.accountStatus, 'REJECTED');
      expect(verification.rejectionReason, 'Blurry photo');

      final teacher = TeacherAssignmentsResponseDto.fromJson(
        const <String, dynamic>{
          'teacherProfile': <String, dynamic>{
            'designation': 'Lecturer',
            'department': <String, dynamic>{
              'name': 'Computer Science & Technology',
            },
          },
          'assignments': <Map<String, dynamic>>[
            <String, dynamic>{
              'id': 'as-1',
              'section': <String, dynamic>{'id': 'sec-1', 'name': 'Section A'},
              'subject': <String, dynamic>{
                'code': 'CST-101',
                'name': 'Programming',
              },
              'term': <String, dynamic>{'name': '1st Semester'},
            },
          ],
        },
      );
      expect(teacher.assignments.single.subjectCode, 'CST-101');
    },
  );

  // Regression test for B-1: StudentAcademicOverviewDto must parse the actual
  // flat backend response from GET /students/me/academic, which returns a raw
  // studentProfile Prisma select with no wrapping `academic` key and no
  // `accountStatus` field.
  test('StudentAcademicOverviewDto parses flat backend studentProfile response (B-1 regression)', () {
    // This is the exact shape returned by StudentsController.getOwnAcademic()
    // after the UniformResponseInterceptor wraps it in {success:true, data:{...}}.
    // The Flutter client reads res.data['data'] and passes the inner object here.
    final dto = StudentAcademicOverviewDto.fromJson(const <String, dynamic>{
      'id': 'prof-1',
      'studentIdNumber': 'SAIC-2026-100',
      'verifiedStudentIdNumber': 'SAIC-2026-100',
      'program': <String, dynamic>{
        'id': 'p-1',
        'code': 'DIPL',
        'name': 'Diploma in Engineering',
        'degreeLevel': 'DIPLOMA',
      },
      'department': <String, dynamic>{
        'id': 'd-1',
        'code': 'CST',
        'name': 'Computer Science & Technology',
      },
      'session': <String, dynamic>{
        'id': 's-1',
        'code': '2025-26',
        'name': 'Session 2025-26',
      },
      'term': <String, dynamic>{
        'id': 't-1',
        'name': '1st Semester',
        'sequenceOrder': 1,
      },
      'batch': <String, dynamic>{
        'id': 'b-1',
        'code': 'CST-25',
        'name': 'CST Batch 2025',
      },
      'section': <String, dynamic>{
        'id': 'sec-1',
        'code': 'A',
        'name': 'Section A',
        'subjectOfferings': <dynamic>[],
      },
    });

    expect(dto.studentIdNumber, 'SAIC-2026-100');
    expect(dto.verifiedStudentIdNumber, 'SAIC-2026-100');
    expect(dto.programName, 'Diploma in Engineering');
    expect(dto.departmentName, 'Computer Science & Technology');
    expect(dto.sessionName, 'Session 2025-26');
    expect(dto.termName, '1st Semester');
    expect(dto.batchName, 'CST Batch 2025');
    expect(dto.sectionName, 'Section A');
    // accountStatus is NOT part of this DTO; callers use AuthState.user.accountStatus.
  });

  test('StudentAcademicOverviewDto handles missing optional verifiedStudentIdNumber gracefully', () {
    final dto = StudentAcademicOverviewDto.fromJson(const <String, dynamic>{
      'studentIdNumber': 'SAIC-2026-101',
      'program': <String, dynamic>{'name': 'BSc Engineering'},
      'department': <String, dynamic>{'name': 'Civil Engineering'},
      'session': <String, dynamic>{'name': 'Session 2026-27'},
      'term': <String, dynamic>{'name': '2nd Semester'},
      'batch': <String, dynamic>{'name': 'CE-26'},
      'section': <String, dynamic>{
        'name': 'Section B',
        'subjectOfferings': <dynamic>[],
      },
    });

    expect(dto.verifiedStudentIdNumber, isNull);
    expect(dto.studentIdNumber, 'SAIC-2026-101');
    expect(dto.programName, 'BSc Engineering');
  });
}
