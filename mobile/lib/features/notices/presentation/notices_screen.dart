import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

import '../../../app/theme/saic_tokens.dart';
import '../../../core/network/dto/academic_module_dtos.dart';
import '../../../core/widgets/saic_app_bar.dart';
import '../../../core/widgets/saic_cards.dart';
import '../../../core/widgets/saic_states.dart';
import '../../../l10n/app_localizations.dart';
import '../../academic_modules/data/academic_modules_repository.dart';
import '../../authentication/application/auth_controller.dart';

final studentNoticesProvider = FutureProvider<List<NoticeDto>>((ref) async {
  ref.watch(authControllerProvider.select((s) => s.user?.id));
  return ref.read(academicModulesRepositoryProvider).fetchStudentNotices();
}, retry: (retryCount, error) => null);

class NoticesScreen extends ConsumerWidget {
  const NoticesScreen({super.key});

  SaicTone _priorityTone(String priority) {
    switch (priority.toUpperCase()) {
      case 'URGENT':
        return SaicTone.danger;
      case 'HIGH':
        return SaicTone.warning;
      case 'LOW':
        return SaicTone.neutral;
      default:
        return SaicTone.info;
    }
  }

  void _openDetail(BuildContext context, NoticeDto notice) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (sheetCtx) => Padding(
        padding: const EdgeInsets.all(SaicSpacing.lg),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                SaicStatusChip(
                  label: notice.priority,
                  tone: _priorityTone(notice.priority),
                ),
                const SizedBox(width: SaicSpacing.xs),
                SaicStatusChip(label: notice.audienceType),
              ],
            ),
            const SizedBox(height: SaicSpacing.sm),
            Text(
              notice.title,
              style: Theme.of(sheetCtx).textTheme.titleMedium
                  ?.copyWith(fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: SaicSpacing.xs),
            Text(notice.body, style: Theme.of(sheetCtx).textTheme.bodyMedium),
            const SizedBox(height: SaicSpacing.lg),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final authState = ref.watch(authControllerProvider);
    final noticesAsync = ref.watch(studentNoticesProvider);

    return Scaffold(
      appBar: SaicPortalAppBar(
        title: l10n.noticesTitle,
        fullName: authState.user?.fullName,
        onProfilePressed: () => context.go('/student/profile'),
      ),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () => ref.refresh(studentNoticesProvider.future),
          child: noticesAsync.when(
            data: (notices) {
              if (notices.isEmpty) {
                return ListView(
                  padding: const EdgeInsets.all(SaicSpacing.md),
                  children: [
                    SaicEmptyState(
                      icon: Icons.notifications_none_outlined,
                      title: l10n.noticesEmptyTitle,
                      description: l10n.noticesEmptyBody,
                    ),
                  ],
                );
              }
              return ListView.separated(
                padding: const EdgeInsets.all(SaicSpacing.md),
                itemCount: notices.length,
                separatorBuilder: (ctx, i) =>
                    const SizedBox(height: SaicSpacing.xs),
                itemBuilder: (context, index) {
                  final notice = notices[index];
                  final published = notice.publishedAtUtc != null
                      ? DateFormat('d MMM yyyy').format(
                          DateTime.parse(notice.publishedAtUtc!)
                              .toUtc()
                              .add(const Duration(hours: 6)),
                        )
                      : '';
                  return SaicSurfaceCard(
                    onTap: () => _openDetail(context, notice),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            SaicStatusChip(
                              label: notice.priority,
                              tone: _priorityTone(notice.priority),
                            ),
                            const SizedBox(width: SaicSpacing.xs),
                            SaicStatusChip(label: notice.audienceType),
                            const Spacer(),
                            if (published.isNotEmpty)
                              Text(
                                published,
                                style: Theme.of(context).textTheme.labelSmall,
                              ),
                          ],
                        ),
                        const SizedBox(height: SaicSpacing.xs),
                        Text(
                          notice.title,
                          style: Theme.of(context).textTheme.titleSmall
                              ?.copyWith(fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          notice.body,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: Theme.of(context).textTheme.bodySmall
                              ?.copyWith(
                                color: Theme.of(context)
                                    .colorScheme
                                    .onSurfaceVariant,
                              ),
                        ),
                      ],
                    ),
                  );
                },
              );
            },
            loading: () => const SaicLoadingView(),
            error: (err, _) => ListView(
              padding: const EdgeInsets.all(SaicSpacing.md),
              children: [
                SaicErrorState(
                  message: err.toString(),
                  retryLabel: l10n.retryButton,
                  onRetry: () => ref.invalidate(studentNoticesProvider),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
