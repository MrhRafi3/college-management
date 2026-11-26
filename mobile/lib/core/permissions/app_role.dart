enum AppRole { student, teacher }

/// Canonical permission identifiers matching SRS §9.1.
abstract final class AppPermissions {
  static const String studentProfileRead = 'student.profile.read';
  static const String routineRead = 'routine.read';
  static const String routineManage = 'routine.manage';
  static const String attendanceRead = 'attendance.read';
  static const String attendanceManage = 'attendance.manage';
  static const String assignmentCreate = 'assignment.create';
  static const String assignmentGrade = 'assignment.grade';
  static const String resourceManage = 'resource.manage';
  static const String noticePublish = 'notice.publish';
}
