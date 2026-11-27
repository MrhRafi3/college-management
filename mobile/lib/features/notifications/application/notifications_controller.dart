import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/dto/notification_dtos.dart';
import '../../authentication/application/auth_controller.dart';
import '../data/notifications_repository.dart';

final unreadNotificationCountProvider = FutureProvider<int>((ref) async {
  final user = ref.watch(authControllerProvider.select((s) => s.user));
  if (user == null || !user.isVerified) return 0;
  try {
    return await ref.read(notificationsRepositoryProvider).fetchUnreadCount();
  } catch (_) {
    return 0;
  }
}, retry: (retryCount, error) => null);

final notificationsListProvider = FutureProvider<NotificationListResponseDto>((
  ref,
) async {
  final userId = ref.watch(authControllerProvider.select((s) => s.user?.id));
  if (userId == null || userId.isEmpty) {
    return const NotificationListResponseDto(
      items: <AppNotificationDto>[],
      unreadCount: 0,
      total: 0,
    );
  }
  return ref
      .read(notificationsRepositoryProvider)
      .fetchNotifications(userId: userId);
}, retry: (retryCount, error) => null);

final notificationPreferencesProvider =
    FutureProvider<List<NotificationPreferenceDto>>((ref) async {
      ref.watch(authControllerProvider.select((s) => s.user?.id));
      return ref.read(notificationsRepositoryProvider).fetchPreferences();
    }, retry: (retryCount, error) => null);
