import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../app/theme/saic_tokens.dart';
import '../../../app/theme/theme_controller.dart';
import '../../../core/config/app_config.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../core/widgets/saic_app_bar.dart';
import '../../../core/widgets/saic_cards.dart';
import '../../../core/widgets/saic_dialogs.dart';
import '../../../core/widgets/saic_states.dart';
import '../../../l10n/app_localizations.dart';
import '../../authentication/application/auth_controller.dart';
import '../../dashboard/presentation/student_home_screen.dart';
import '../../teacher/presentation/teacher_home_screen.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key, required this.isTeacher});

  final bool isTeacher;

  Future<void> _confirmLogout(
    BuildContext context,
    WidgetRef ref,
    AppLocalizations l10n,
  ) async {
    final confirmed = await showSaicConfirmDialog(
      context,
      title: l10n.signOutConfirmTitle,
      message: l10n.signOutConfirmMessage,
      cancelLabel: l10n.cancelButton,
      confirmLabel: l10n.signOutButton,
    );
    if (confirmed) {
      await ref.read(authControllerProvider.notifier).logout();
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final authState = ref.watch(authControllerProvider);
    final currentLocale = ref.watch(localeControllerProvider);
    final currentTheme = ref.watch(themeControllerProvider);
    final user = authState.user;
    final scheme = Theme.of(context).colorScheme;

    return Scaffold(
      appBar: SaicPortalAppBar(
        title: l10n.profileTabLabel,
        fullName: user?.fullName,
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(SaicSpacing.md),
          children: [
            // Identity Header
            SaicSurfaceCard(
              child: Row(
                children: [
                  CircleAvatar(
                    radius: 26,
                    backgroundColor: scheme.primaryContainer,
                    foregroundColor: scheme.onPrimaryContainer,
                    child: Text(
                      (user?.fullName.isNotEmpty ?? false)
                          ? user!.fullName[0].toUpperCase()
                          : 'S',
                      style: Theme.of(context).textTheme.titleLarge
                          ?.copyWith(fontWeight: FontWeight.w700),
                    ),
                  ),
                  const SizedBox(width: SaicSpacing.md),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          user?.fullName ?? '',
                          style: Theme.of(context).textTheme.titleMedium
                              ?.copyWith(fontWeight: FontWeight.w700),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          user?.email ?? '',
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(color: scheme.onSurfaceVariant),
                        ),
                        const SizedBox(height: SaicSpacing.xs),
                        SaicStatusChip(
                          label: user?.accountStatus ?? '',
                          tone: (user?.isVerified ?? false)
                              ? SaicTone.success
                              : SaicTone.warning,
                          icon: Icons.verified_user_outlined,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: SaicSpacing.lg),

            // Academic / Faculty Profile Info (from verified APIs only; zero College ID URLs)
            SaicSectionHeader(title: l10n.academicDetailsTitle),
            const SizedBox(height: SaicSpacing.xs),
            if (isTeacher)
              ref
                  .watch(teacherAssignmentsProvider)
                  .when(
                    data: (data) => SaicSurfaceCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _KeyValueRow(
                            label: l10n.designationLabel,
                            value: data.designation,
                          ),
                          const Divider(height: SaicSpacing.md),
                          _KeyValueRow(
                            label: l10n.departmentLabel,
                            value: data.departmentName,
                          ),
                          const Divider(height: SaicSpacing.md),
                          _KeyValueRow(
                            label: l10n.assignedSubjectsCountLabel,
                            value: '${data.assignments.length}',
                          ),
                        ],
                      ),
                    ),
                    loading: () => const SaicLoadingView(),
                    error: (err, _) => SaicErrorState(
                      message: err.toString(),
                      retryLabel: l10n.retryButton,
                      onRetry: () => ref.invalidate(teacherAssignmentsProvider),
                    ),
                  )
            else ...[
              ref
                  .watch(studentOverviewProvider)
                  .when(
                    data: (overview) => SaicSurfaceCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          _KeyValueRow(
                            label: l10n.studentIdLabel,
                            value:
                                overview.verifiedStudentIdNumber ??
                                overview.studentIdNumber,
                          ),
                          const Divider(height: SaicSpacing.md),
                          _KeyValueRow(
                            label: l10n.programLabel,
                            value: overview.programName,
                          ),
                          const Divider(height: SaicSpacing.md),
                          _KeyValueRow(
                            label: l10n.departmentLabel,
                            value: overview.departmentName,
                          ),
                          const Divider(height: SaicSpacing.md),
                          _KeyValueRow(
                            label: l10n.sessionLabel,
                            value: overview.sessionName,
                          ),
                          const Divider(height: SaicSpacing.md),
                          _KeyValueRow(
                            label: l10n.termLabel,
                            value: overview.termName,
                          ),
                          const Divider(height: SaicSpacing.md),
                          _KeyValueRow(
                            label: l10n.batchLabel,
                            value:
                                '${overview.batchName} (${overview.sectionName})',
                          ),
                        ],
                      ),
                    ),
                    loading: () => const SaicLoadingView(),
                    error: (err, _) => SaicErrorState(
                      message: err.toString(),
                      retryLabel: l10n.retryButton,
                      onRetry: () => ref.invalidate(studentOverviewProvider),
                    ),
                  ),
              const SizedBox(height: SaicSpacing.xs),
              Text(
                l10n.privacyIdNotice,
                style: Theme.of(context).textTheme.bodySmall
                    ?.copyWith(color: scheme.onSurfaceVariant),
              ),
            ],
            const SizedBox(height: SaicSpacing.lg),

            // Account Settings: Language & Theme
            SaicSectionHeader(title: l10n.accountSettingsTitle),
            const SizedBox(height: SaicSpacing.xs),
            SaicSurfaceCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    l10n.languagePreferenceLabel,
                    style: Theme.of(context).textTheme.labelLarge
                        ?.copyWith(fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: SaicSpacing.xs),
                  Wrap(
                    spacing: SaicSpacing.xs,
                    children: [
                      ChoiceChip(
                        label: Text(l10n.languageEnglish),
                        selected: currentLocale.languageCode == 'en',
                        onSelected: (_) => ref
                            .read(localeControllerProvider.notifier)
                            .setLocale(const Locale('en')),
                      ),
                      ChoiceChip(
                        label: Text(l10n.languageBangla),
                        selected: currentLocale.languageCode == 'bn',
                        onSelected: (_) => ref
                            .read(localeControllerProvider.notifier)
                            .setLocale(const Locale('bn')),
                      ),
                    ],
                  ),
                  const Divider(height: SaicSpacing.lg),
                  Text(
                    l10n.themePreferenceLabel,
                    style: Theme.of(context).textTheme.labelLarge
                        ?.copyWith(fontWeight: FontWeight.w600),
                  ),
                  const SizedBox(height: SaicSpacing.xs),
                  SegmentedButton<ThemeMode>(
                    segments: [
                      ButtonSegment<ThemeMode>(
                        value: ThemeMode.system,
                        label: Text(l10n.themeSystemLabel),
                      ),
                      ButtonSegment<ThemeMode>(
                        value: ThemeMode.light,
                        label: Text(l10n.themeLightLabel),
                      ),
                      ButtonSegment<ThemeMode>(
                        value: ThemeMode.dark,
                        label: Text(l10n.themeDarkLabel),
                      ),
                    ],
                    selected: <ThemeMode>{currentTheme},
                    onSelectionChanged: (selection) => ref
                        .read(themeControllerProvider.notifier)
                        .setThemeMode(selection.first),
                  ),
                  const Divider(height: SaicSpacing.lg),
                  _KeyValueRow(
                    label: l10n.defaultTimezoneLabel,
                    value: AppConfig.defaultTimezone,
                  ),
                ],
              ),
            ),
            const SizedBox(height: SaicSpacing.lg),

            OutlinedButton.icon(
              onPressed: () => _confirmLogout(context, ref, l10n),
              icon: const Icon(Icons.logout),
              label: Text(l10n.signOutButton),
            ),
          ],
        ),
      ),
    );
  }
}

class _KeyValueRow extends StatelessWidget {
  const _KeyValueRow({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Expanded(
          flex: 2,
          child: Text(
            label,
            style: Theme.of(context).textTheme.bodySmall
                ?.copyWith(color: scheme.onSurfaceVariant),
          ),
        ),
        const SizedBox(width: SaicSpacing.xs),
        Expanded(
          flex: 3,
          child: Text(
            value,
            textAlign: TextAlign.end,
            style: Theme.of(context).textTheme.bodyMedium
                ?.copyWith(fontWeight: FontWeight.w600),
          ),
        ),
      ],
    );
  }
}
