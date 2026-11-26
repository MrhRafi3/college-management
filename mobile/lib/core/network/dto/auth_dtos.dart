class UserSummaryDto {
  const UserSummaryDto({
    required this.id,
    required this.email,
    required this.fullName,
    required this.accountStatus,
    required this.roles,
    required this.permissions,
  });

  final String id;
  final String email;
  final String fullName;
  final String accountStatus;
  final List<String> roles;
  final List<String> permissions;

  bool get isVerified => accountStatus == 'VERIFIED';
  bool get isTeacher => roles.contains('TEACHER');
  bool get isStudent => roles.contains('STUDENT');

  factory UserSummaryDto.fromJson(Map<String, dynamic> json) {
    return UserSummaryDto(
      id: json['id'] as String,
      email: json['email'] as String,
      fullName: json['fullName'] as String,
      accountStatus: json['accountStatus'] as String,
      roles: ((json['roles'] as List<dynamic>?) ?? const <dynamic>[])
          .map((e) => e as String)
          .toList(),
      permissions:
          ((json['permissions'] as List<dynamic>?) ?? const <dynamic>[])
              .map((e) => e as String)
              .toList(),
    );
  }
}

class AuthLoginResponseDto {
  const AuthLoginResponseDto({
    required this.accessToken,
    required this.refreshToken,
    required this.expiresInSeconds,
    required this.user,
  });

  final String accessToken;
  final String refreshToken;
  final int expiresInSeconds;
  final UserSummaryDto user;

  factory AuthLoginResponseDto.fromJson(Map<String, dynamic> json) {
    return AuthLoginResponseDto(
      accessToken: json['accessToken'] as String,
      refreshToken: json['refreshToken'] as String,
      expiresInSeconds: (json['expiresInSeconds'] as num).toInt(),
      user: UserSummaryDto.fromJson(json['user'] as Map<String, dynamic>),
    );
  }
}

class AcademicNodeDto {
  const AcademicNodeDto({
    required this.id,
    required this.name,
    this.code,
    this.programId,
    this.departmentId,
    this.sessionId,
    this.batchId,
  });

  final String id;
  final String name;
  final String? code;
  final String? programId;
  final String? departmentId;
  final String? sessionId;
  final String? batchId;

  String get displayLabel =>
      code != null && code!.isNotEmpty ? '$code — $name' : name;

  factory AcademicNodeDto.fromJson(Map<String, dynamic> json) {
    return AcademicNodeDto(
      id: json['id'] as String,
      name: json['name'] as String,
      code: json['code'] as String?,
      programId: json['programId'] as String?,
      departmentId: json['departmentId'] as String?,
      sessionId: json['sessionId'] as String?,
      batchId: json['batchId'] as String?,
    );
  }
}

class AcademicCatalogDto {
  const AcademicCatalogDto({
    required this.programs,
    required this.departments,
    required this.sessions,
    required this.terms,
    required this.batches,
    required this.sections,
  });

  final List<AcademicNodeDto> programs;
  final List<AcademicNodeDto> departments;
  final List<AcademicNodeDto> sessions;
  final List<AcademicNodeDto> terms;
  final List<AcademicNodeDto> batches;
  final List<AcademicNodeDto> sections;

  factory AcademicCatalogDto.fromJson(Map<String, dynamic> json) {
    List<AcademicNodeDto> parseList(String key) {
      final raw = json[key] as List<dynamic>? ?? const <dynamic>[];
      return raw
          .map((item) => AcademicNodeDto.fromJson(item as Map<String, dynamic>))
          .toList();
    }

    return AcademicCatalogDto(
      programs: parseList('programs'),
      departments: parseList('departments'),
      sessions: parseList('sessions'),
      terms: parseList('terms'),
      batches: parseList('batches'),
      sections: parseList('sections'),
    );
  }
}

class VerificationStatusDto {
  const VerificationStatusDto({
    required this.accountStatus,
    this.studentIdNumber,
    this.verifiedStudentIdNumber,
    this.latestRequestId,
    this.latestStatus,
    this.attemptNumber,
    this.rejectionReason,
  });

  final String accountStatus;
  final String? studentIdNumber;
  final String? verifiedStudentIdNumber;
  final String? latestRequestId;
  final String? latestStatus;
  final int? attemptNumber;
  final String? rejectionReason;

  factory VerificationStatusDto.fromJson(Map<String, dynamic> json) {
    final latest = json['latestRequest'] as Map<String, dynamic>?;
    return VerificationStatusDto(
      accountStatus: json['accountStatus'] as String,
      studentIdNumber: json['studentIdNumber'] as String?,
      verifiedStudentIdNumber: json['verifiedStudentIdNumber'] as String?,
      latestRequestId: latest?['id'] as String?,
      latestStatus: latest?['status'] as String?,
      attemptNumber: (latest?['attemptNumber'] as num?)?.toInt(),
      rejectionReason: latest?['rejectionReason'] as String?,
    );
  }
}

class StudentSubjectOfferingDto {
  const StudentSubjectOfferingDto({
    required this.id,
    required this.subjectCode,
    required this.subjectName,
    required this.creditHours,
  });

  final String id;
  final String subjectCode;
  final String subjectName;
  final int creditHours;

  factory StudentSubjectOfferingDto.fromJson(Map<String, dynamic> json) {
    final subject =
        json['subject'] as Map<String, dynamic>? ?? const <String, dynamic>{};
    return StudentSubjectOfferingDto(
      id: (json['id'] as String?) ?? '',
      subjectCode: (subject['code'] as String?) ?? '',
      subjectName: (subject['name'] as String?) ?? '',
      creditHours: (subject['creditHours'] as num?)?.toInt() ?? 0,
    );
  }
}

class StudentAcademicOverviewDto {
  const StudentAcademicOverviewDto({
    required this.studentIdNumber,
    required this.programName,
    required this.departmentName,
    required this.sessionName,
    required this.termName,
    required this.batchName,
    required this.sectionName,
    this.verifiedStudentIdNumber,
    this.subjectOfferings = const <StudentSubjectOfferingDto>[],
  });

  final String studentIdNumber;

  /// The verified (admin-confirmed) student ID, present only after verification.
  final String? verifiedStudentIdNumber;
  final String programName;
  final String departmentName;
  final String sessionName;
  final String termName;
  final String batchName;
  final String sectionName;
  final List<StudentSubjectOfferingDto> subjectOfferings;

  /// Parses the flat `GET /students/me/academic` response.
  ///
  /// The backend returns a raw studentProfile Prisma select:
  /// `{ studentIdNumber, verifiedStudentIdNumber, program:{name,...},
  ///    department:{name,...}, session:{name,...}, term:{name,...},
  ///    batch:{name,...}, section:{name,..., subjectOfferings:[...]} }`
  /// There is no wrapping `academic` key and no `accountStatus` field.
  /// The caller should use `AuthState.user.accountStatus` for account status.
  factory StudentAcademicOverviewDto.fromJson(Map<String, dynamic> json) {
    String readName(String key) {
      final node = json[key] as Map<String, dynamic>?;
      if (node == null) {
        // The key is absent — this is a structural contract violation.
        // Return empty string so callers can detect and report it.
        assert(
          false,
          'StudentAcademicOverviewDto: missing expected key "$key" in backend response',
        );
      }
      return (node?['name'] as String?) ?? '';
    }

    final sectionNode = json['section'] as Map<String, dynamic>?;
    final rawOfferings =
        sectionNode?['subjectOfferings'] as List<dynamic>? ?? const <dynamic>[];

    return StudentAcademicOverviewDto(
      studentIdNumber: (json['studentIdNumber'] as String?) ?? '',
      verifiedStudentIdNumber: json['verifiedStudentIdNumber'] as String?,
      programName: readName('program'),
      departmentName: readName('department'),
      sessionName: readName('session'),
      termName: readName('term'),
      batchName: readName('batch'),
      sectionName: readName('section'),
      subjectOfferings: rawOfferings
          .whereType<Map<String, dynamic>>()
          .map(StudentSubjectOfferingDto.fromJson)
          .toList(),
    );
  }
}

class TeacherAssignmentItemDto {
  const TeacherAssignmentItemDto({
    required this.id,
    required this.sectionId,
    required this.sectionName,
    required this.subjectCode,
    required this.subjectName,
    required this.termName,
    this.sectionCode = '',
    this.batchName = '',
  });

  final String id;
  final String sectionId;
  final String sectionName;
  final String sectionCode;
  final String batchName;
  final String subjectCode;
  final String subjectName;
  final String termName;

  factory TeacherAssignmentItemDto.fromJson(Map<String, dynamic> json) {
    final section =
        json['section'] as Map<String, dynamic>? ?? const <String, dynamic>{};
    final batch =
        section['batch'] as Map<String, dynamic>? ?? const <String, dynamic>{};
    final subject =
        json['subject'] as Map<String, dynamic>? ?? const <String, dynamic>{};
    final term =
        json['term'] as Map<String, dynamic>? ?? const <String, dynamic>{};
    return TeacherAssignmentItemDto(
      id: json['id'] as String,
      sectionId: (section['id'] as String?) ?? '',
      sectionName: (section['name'] as String?) ?? '',
      sectionCode: (section['code'] as String?) ?? '',
      batchName: (batch['name'] as String?) ?? (batch['code'] as String?) ?? '',
      subjectCode: (subject['code'] as String?) ?? '',
      subjectName: (subject['name'] as String?) ?? '',
      termName: (term['name'] as String?) ?? '',
    );
  }
}

class TeacherAssignmentsResponseDto {
  const TeacherAssignmentsResponseDto({
    required this.designation,
    required this.departmentName,
    required this.assignments,
  });

  final String designation;
  final String departmentName;
  final List<TeacherAssignmentItemDto> assignments;

  factory TeacherAssignmentsResponseDto.fromJson(Map<String, dynamic> json) {
    final profile =
        json['teacherProfile'] as Map<String, dynamic>? ??
        const <String, dynamic>{};
    final dept =
        profile['department'] as Map<String, dynamic>? ??
        const <String, dynamic>{};
    final rawAssignments =
        json['assignments'] as List<dynamic>? ?? const <dynamic>[];
    return TeacherAssignmentsResponseDto(
      designation: (profile['designation'] as String?) ?? '',
      departmentName: (dept['name'] as String?) ?? '',
      assignments: rawAssignments
          .map(
            (item) =>
                TeacherAssignmentItemDto.fromJson(item as Map<String, dynamic>),
          )
          .toList(),
    );
  }
}
