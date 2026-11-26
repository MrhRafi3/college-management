class RoutineEntryDto {
  const RoutineEntryDto({
    required this.id,
    required this.weekday,
    required this.startTime,
    required this.endTime,
    required this.room,
    required this.subjectCode,
    required this.subjectName,
    required this.teacherName,
    required this.sectionName,
  });

  final String id;
  final String weekday;
  final String startTime;
  final String endTime;
  final String room;
  final String subjectCode;
  final String subjectName;
  final String teacherName;
  final String sectionName;

  factory RoutineEntryDto.fromJson(Map<String, dynamic> json) {
    final subject =
        json['subject'] as Map<String, dynamic>? ?? const <String, dynamic>{};
    final section =
        json['section'] as Map<String, dynamic>? ?? const <String, dynamic>{};
    final teacher =
        json['teacherProfile'] as Map<String, dynamic>? ??
        const <String, dynamic>{};
    final teacherUser =
        teacher['user'] as Map<String, dynamic>? ?? const <String, dynamic>{};
    return RoutineEntryDto(
      id: (json['id'] as String?) ?? '',
      weekday: (json['weekday'] as String?) ?? '',
      startTime: (json['startTime'] as String?) ?? '',
      endTime: (json['endTime'] as String?) ?? '',
      room: (json['room'] as String?) ?? '',
      subjectCode: (subject['code'] as String?) ?? '',
      subjectName: (subject['name'] as String?) ?? '',
      teacherName: (teacherUser['fullName'] as String?) ?? '',
      sectionName: (section['name'] as String?) ?? '',
    );
  }
}

class StudentSubjectAttendanceDto {
  const StudentSubjectAttendanceDto({
    required this.subjectOfferingId,
    required this.subjectCode,
    required this.subjectName,
    required this.total,
    required this.present,
    required this.late,
    required this.absent,
    required this.excused,
    required this.percentage,
  });

  final String subjectOfferingId;
  final String subjectCode;
  final String subjectName;
  final int total;
  final int present;
  final int late;
  final int absent;
  final int excused;
  final int percentage;

  factory StudentSubjectAttendanceDto.fromJson(Map<String, dynamic> json) {
    return StudentSubjectAttendanceDto(
      subjectOfferingId: (json['subjectOfferingId'] as String?) ?? '',
      subjectCode: (json['subjectCode'] as String?) ?? '',
      subjectName: (json['subjectName'] as String?) ?? '',
      total: (json['total'] as num?)?.toInt() ?? 0,
      present: (json['present'] as num?)?.toInt() ?? 0,
      late: (json['late'] as num?)?.toInt() ?? 0,
      absent: (json['absent'] as num?)?.toInt() ?? 0,
      excused: (json['excused'] as num?)?.toInt() ?? 0,
      percentage: (json['percentage'] as num?)?.toInt() ?? 0,
    );
  }
}

class StudentAttendanceSummaryDto {
  const StudentAttendanceSummaryDto({
    required this.totalSessions,
    required this.attendedSessions,
    required this.percentage,
    required this.subjects,
    required this.recentRecords,
  });

  final int totalSessions;
  final int attendedSessions;
  final int percentage;
  final List<StudentSubjectAttendanceDto> subjects;
  final List<Map<String, dynamic>> recentRecords;

  factory StudentAttendanceSummaryDto.fromJson(Map<String, dynamic> json) {
    final overall =
        json['overall'] as Map<String, dynamic>? ?? const <String, dynamic>{};
    final rawSubjects = json['subjects'] as List<dynamic>? ?? const <dynamic>[];
    final rawRecent =
        json['recentRecords'] as List<dynamic>? ?? const <dynamic>[];
    return StudentAttendanceSummaryDto(
      totalSessions: (overall['totalSessions'] as num?)?.toInt() ?? 0,
      attendedSessions: (overall['attendedSessions'] as num?)?.toInt() ?? 0,
      percentage: (overall['percentage'] as num?)?.toInt() ?? 0,
      subjects: rawSubjects
          .whereType<Map<String, dynamic>>()
          .map(StudentSubjectAttendanceDto.fromJson)
          .toList(),
      recentRecords: rawRecent.whereType<Map<String, dynamic>>().toList(),
    );
  }
}

class NoticeDto {
  const NoticeDto({
    required this.id,
    required this.title,
    required this.body,
    required this.priority,
    required this.audienceType,
    this.publishedAtUtc,
  });

  final String id;
  final String title;
  final String body;
  final String priority;
  final String audienceType;
  final String? publishedAtUtc;

  factory NoticeDto.fromJson(Map<String, dynamic> json) {
    return NoticeDto(
      id: (json['id'] as String?) ?? '',
      title: (json['title'] as String?) ?? '',
      body: (json['body'] as String?) ?? '',
      priority: (json['priority'] as String?) ?? 'NORMAL',
      audienceType: (json['audienceType'] as String?) ?? 'INSTITUTION',
      publishedAtUtc: json['publishedAtUtc'] as String?,
    );
  }
}

class StudyMaterialDto {
  const StudyMaterialDto({
    required this.id,
    required this.subjectOfferingId,
    required this.title,
    required this.originalFilename,
    required this.mimeType,
    required this.sizeBytes,
    required this.subjectCode,
    required this.subjectName,
    this.status = 'PUBLISHED',
    this.description,
  });

  final String id;
  final String subjectOfferingId;
  final String title;
  final String? description;
  final String originalFilename;
  final String mimeType;
  final int sizeBytes;
  final String subjectCode;
  final String subjectName;
  final String status;

  factory StudyMaterialDto.fromJson(Map<String, dynamic> json) {
    final subject =
        json['subject'] as Map<String, dynamic>? ?? const <String, dynamic>{};
    return StudyMaterialDto(
      id: (json['id'] as String?) ?? '',
      subjectOfferingId: (json['subjectOfferingId'] as String?) ?? '',
      title: (json['title'] as String?) ?? '',
      description: json['description'] as String?,
      originalFilename: (json['originalFilename'] as String?) ?? '',
      mimeType: (json['mimeType'] as String?) ?? 'application/octet-stream',
      sizeBytes: (json['sizeBytes'] as num?)?.toInt() ?? 0,
      subjectCode: (subject['code'] as String?) ?? '',
      subjectName: (subject['name'] as String?) ?? '',
      status: (json['status'] as String?) ?? 'PUBLISHED',
    );
  }
}

class AssignmentSubmissionDto {
  const AssignmentSubmissionDto({
    required this.id,
    required this.status,
    required this.attemptCount,
    this.textContent,
    this.attachmentFilename,
    this.marksAwarded,
    this.feedback,
  });

  final String id;
  final String status;
  final int attemptCount;
  final String? textContent;
  final String? attachmentFilename;
  final num? marksAwarded;
  final String? feedback;

  factory AssignmentSubmissionDto.fromJson(Map<String, dynamic> json) {
    final rawMarks = json['marksAwarded'];
    return AssignmentSubmissionDto(
      id: (json['id'] as String?) ?? '',
      status: (json['status'] as String?) ?? 'SUBMITTED',
      attemptCount: (json['attemptCount'] as num?)?.toInt() ?? 1,
      textContent: json['textContent'] as String?,
      attachmentFilename: json['attachmentFilename'] as String?,
      marksAwarded: rawMarks is num
          ? rawMarks
          : num.tryParse('${rawMarks ?? ''}'),
      feedback: json['feedback'] as String?,
    );
  }
}

class StudentAssignmentDto {
  const StudentAssignmentDto({
    required this.id,
    required this.title,
    required this.instructions,
    required this.dueAtUtc,
    required this.maxMarks,
    required this.allowResubmission,
    required this.subjectCode,
    required this.subjectName,
    this.mySubmission,
  });

  final String id;
  final String title;
  final String instructions;
  final String dueAtUtc;
  final num maxMarks;
  final bool allowResubmission;
  final String subjectCode;
  final String subjectName;
  final AssignmentSubmissionDto? mySubmission;

  factory StudentAssignmentDto.fromJson(Map<String, dynamic> json) {
    final offering =
        json['subjectOffering'] as Map<String, dynamic>? ??
        const <String, dynamic>{};
    final subject =
        offering['subject'] as Map<String, dynamic>? ??
        const <String, dynamic>{};
    final rawSub = json['mySubmission'] as Map<String, dynamic>?;
    final rawMax = json['maxMarks'];
    return StudentAssignmentDto(
      id: (json['id'] as String?) ?? '',
      title: (json['title'] as String?) ?? '',
      instructions: (json['instructions'] as String?) ?? '',
      dueAtUtc: (json['dueAtUtc'] as String?) ?? '',
      maxMarks: rawMax is num ? rawMax : (num.tryParse('${rawMax ?? ''}') ?? 0),
      allowResubmission: json['allowResubmission'] == true,
      subjectCode: (subject['code'] as String?) ?? '',
      subjectName: (subject['name'] as String?) ?? '',
      mySubmission: rawSub != null
          ? AssignmentSubmissionDto.fromJson(rawSub)
          : null,
    );
  }
}

class ExamComponentResultDto {
  const ExamComponentResultDto({
    required this.name,
    required this.maxMarks,
    this.marksObtained,
  });

  final String name;
  final num maxMarks;
  final num? marksObtained;

  factory ExamComponentResultDto.fromJson(Map<String, dynamic> json) {
    final rawMax = json['maxMarks'];
    final rawObt = json['marksObtained'];
    return ExamComponentResultDto(
      name: (json['name'] as String?) ?? '',
      maxMarks: rawMax is num ? rawMax : (num.tryParse('${rawMax ?? ''}') ?? 0),
      marksObtained: rawObt is num ? rawObt : num.tryParse('${rawObt ?? ''}'),
    );
  }
}

class StudentExamResultDto {
  const StudentExamResultDto({
    required this.examId,
    required this.title,
    required this.subjectCode,
    required this.subjectName,
    required this.termName,
    required this.totalMaxMarks,
    required this.gradingConfigured,
    required this.components,
    this.totalObtained,
    this.percentage,
    this.letterGrade,
    this.gradePoint,
  });

  final String examId;
  final String title;
  final String subjectCode;
  final String subjectName;
  final String termName;
  final num totalMaxMarks;
  final num? totalObtained;
  final num? percentage;
  final bool gradingConfigured;
  final String? letterGrade;
  final num? gradePoint;
  final List<ExamComponentResultDto> components;

  factory StudentExamResultDto.fromJson(Map<String, dynamic> json) {
    final subject =
        json['subject'] as Map<String, dynamic>? ?? const <String, dynamic>{};
    final term =
        json['term'] as Map<String, dynamic>? ?? const <String, dynamic>{};
    final rawComps = json['components'] as List<dynamic>? ?? const <dynamic>[];
    return StudentExamResultDto(
      examId: (json['examId'] as String?) ?? '',
      title: (json['title'] as String?) ?? '',
      subjectCode: (subject['code'] as String?) ?? '',
      subjectName: (subject['name'] as String?) ?? '',
      termName: (term['name'] as String?) ?? '',
      totalMaxMarks: (json['totalMaxMarks'] as num?) ?? 0,
      totalObtained: json['totalObtained'] as num?,
      percentage: json['percentage'] as num?,
      gradingConfigured: json['gradingConfigured'] == true,
      letterGrade: json['letterGrade'] as String?,
      gradePoint: json['gradePoint'] as num?,
      components: rawComps
          .whereType<Map<String, dynamic>>()
          .map(ExamComponentResultDto.fromJson)
          .toList(),
    );
  }
}
