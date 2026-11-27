class AppNotificationDto {
  const AppNotificationDto({
    required this.id,
    required this.category,
    required this.type,
    required this.title,
    required this.body,
    required this.createdAt,
    this.deepLinkRoute,
    this.readAtUtc,
  });

  final String id;
  final String category;
  final String type;
  final String title;
  final String body;
  final String? deepLinkRoute;
  final DateTime? readAtUtc;
  final DateTime createdAt;

  bool get isRead => readAtUtc != null;

  factory AppNotificationDto.fromJson(Map<String, dynamic> json) {
    return AppNotificationDto(
      id: json['id'] as String? ?? '',
      category: json['category'] as String? ?? 'SYSTEM',
      type: json['type'] as String? ?? 'GENERAL',
      title: json['title'] as String? ?? '',
      body: json['body'] as String? ?? '',
      deepLinkRoute: json['deepLinkRoute'] as String?,
      readAtUtc: json['readAtUtc'] != null
          ? DateTime.tryParse(json['readAtUtc'] as String)
          : null,
      createdAt:
          DateTime.tryParse(json['createdAt'] as String? ?? '') ??
          DateTime.now().toUtc(),
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
    'id': id,
    'category': category,
    'type': type,
    'title': title,
    'body': body,
    'deepLinkRoute': deepLinkRoute,
    'readAtUtc': readAtUtc?.toIso8601String(),
    'createdAt': createdAt.toIso8601String(),
  };

  AppNotificationDto copyWith({DateTime? readAtUtc}) {
    return AppNotificationDto(
      id: id,
      category: category,
      type: type,
      title: title,
      body: body,
      deepLinkRoute: deepLinkRoute,
      readAtUtc: readAtUtc ?? this.readAtUtc,
      createdAt: createdAt,
    );
  }
}

class NotificationListResponseDto {
  const NotificationListResponseDto({
    required this.items,
    required this.unreadCount,
    required this.total,
    this.isFromCache = false,
  });

  final List<AppNotificationDto> items;
  final int unreadCount;
  final int total;
  final bool isFromCache;

  factory NotificationListResponseDto.fromJson(Map<String, dynamic> json) {
    final rawItems = json['items'] as List<dynamic>? ?? const <dynamic>[];
    return NotificationListResponseDto(
      items: rawItems
          .whereType<Map<String, dynamic>>()
          .map(AppNotificationDto.fromJson)
          .toList(),
      unreadCount: (json['unreadCount'] as num?)?.toInt() ?? 0,
      total: (json['total'] as num?)?.toInt() ?? 0,
    );
  }
}

class NotificationPreferenceDto {
  const NotificationPreferenceDto({
    required this.category,
    required this.inAppEnabled,
    required this.pushEnabled,
    this.emailEnabled = false,
    this.smsEnabled = false,
  });

  final String category;
  final bool inAppEnabled;
  final bool pushEnabled;
  final bool emailEnabled;
  final bool smsEnabled;

  factory NotificationPreferenceDto.fromJson(Map<String, dynamic> json) {
    return NotificationPreferenceDto(
      category: json['category'] as String? ?? 'SYSTEM',
      inAppEnabled: json['inAppEnabled'] as bool? ?? true,
      pushEnabled: json['pushEnabled'] as bool? ?? true,
      emailEnabled: json['emailEnabled'] as bool? ?? false,
      smsEnabled: json['smsEnabled'] as bool? ?? false,
    );
  }

  Map<String, dynamic> toJson() => <String, dynamic>{
    'category': category,
    'inAppEnabled': inAppEnabled,
    'pushEnabled': pushEnabled,
    'emailEnabled': emailEnabled,
    'smsEnabled': smsEnabled,
  };

  NotificationPreferenceDto copyWith({
    bool? inAppEnabled,
    bool? pushEnabled,
  }) {
    return NotificationPreferenceDto(
      category: category,
      inAppEnabled: inAppEnabled ?? this.inAppEnabled,
      pushEnabled: pushEnabled ?? this.pushEnabled,
      emailEnabled: emailEnabled,
      smsEnabled: smsEnabled,
    );
  }
}

/// Validates notification deep-link destinations against role-scoped app routes.
bool isAllowedNotificationRoute(String? route, {required bool isTeacher}) {
  if (route == null || route.isEmpty) return false;
  if (!route.startsWith('/') || route.contains('://') || route.contains('..')) {
    return false;
  }
  const studentRoutes = <String>{
    '/student',
    '/student/attendance',
    '/student/assignments',
    '/student/results',
    '/student/exams',
    '/student/teachers',
    '/student/routine',
    '/student/materials',
    '/student/notices',
    '/student/notifications',
    '/student/profile',
  };
  const teacherRoutes = <String>{
    '/teacher',
    '/teacher/classes',
    '/teacher/routine',
    '/teacher/exams',
    '/teacher/materials',
    '/teacher/assignments',
    '/teacher/notifications',
    '/teacher/profile',
  };
  return isTeacher
      ? teacherRoutes.contains(route)
      : studentRoutes.contains(route);
}
