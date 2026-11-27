import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../core/localization/locale_controller.dart';
import '../features/authentication/application/auth_controller.dart';
import '../features/notifications/application/notifications_controller.dart';
import '../features/notifications/application/push_notification_service.dart';
import '../l10n/app_localizations.dart';
import 'router/app_router.dart';
import 'theme/saic_theme.dart';
import 'theme/theme_controller.dart';

class SaicCampusApp extends ConsumerWidget {
  const SaicCampusApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(appRouterProvider);
    final locale = ref.watch(localeControllerProvider);
    final themeMode = ref.watch(themeControllerProvider);

    ref.listen<AuthState>(authControllerProvider, (prev, next) {
      final user = next.user;
      if (next.status == AuthSessionStatus.authenticated &&
          user != null &&
          user.isVerified &&
          prev?.user?.id != user.id) {
        ref
            .read(pushNotificationServiceProvider)
            .initializeAndSync(
              isTeacher: user.isTeacher,
              onUnreadChanged: () {
                ref.invalidate(unreadNotificationCountProvider);
                ref.invalidate(notificationsListProvider);
              },
              onNavigate: (route) => router.push(route),
            );
      }
    });

    return MaterialApp.router(
      onGenerateTitle: (context) => AppLocalizations.of(context)!.appTitle,
      debugShowCheckedModeBanner: false,
      theme: SaicTheme.light(),
      darkTheme: SaicTheme.dark(),
      themeMode: themeMode,
      locale: locale,
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: const <LocalizationsDelegate<dynamic>>[
        AppLocalizations.delegate,
        ...GlobalMaterialLocalizations.delegates,
      ],
      routerConfig: router,
    );
  }
}
