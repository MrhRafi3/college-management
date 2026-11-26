import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../../app/theme/saic_tokens.dart';
import '../../../core/network/dto/academic_module_dtos.dart';
import '../../../core/widgets/saic_cards.dart';
import '../../../core/widgets/saic_states.dart';
import '../../../l10n/app_localizations.dart';
import '../../academic_modules/data/academic_modules_repository.dart';
import '../../authentication/application/auth_controller.dart';

final studentResultsProvider = FutureProvider<List<StudentExamResultDto>>((
  ref,
) async {
  ref.watch(authControllerProvider.select((s) => s.user?.id));
  return ref.read(academicModulesRepositoryProvider).fetchStudentResults();
}, retry: (retryCount, error) => null);

class StudentResultsScreen extends ConsumerWidget {
  const StudentResultsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final resultsAsync = ref.watch(studentResultsProvider);

    return Scaffold(
      appBar: AppBar(title: Text(l10n.examResultsTitle)),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () => ref.refresh(studentResultsProvider.future),
          child: resultsAsync.when(
            data: (results) {
              if (results.isEmpty) {
                return ListView(
                  padding: const EdgeInsets.all(SaicSpacing.md),
                  children: [
                    SaicEmptyState(
                      icon: Icons.grading_outlined,
                      title: l10n.examResultsTitle,
                      description: l10n.noResultsPublishedBody,
                    ),
                  ],
                );
              }
              return ListView.separated(
                padding: const EdgeInsets.all(SaicSpacing.md),
                itemCount: results.length,
                separatorBuilder: (ctx, i) =>
                    const SizedBox(height: SaicSpacing.xs),
                itemBuilder: (context, index) {
                  final res = results[index];
                  return SaicSurfaceCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                '${res.subjectCode} — ${res.title}',
                                style: Theme.of(context).textTheme.titleSmall
                                    ?.copyWith(fontWeight: FontWeight.w600),
                              ),
                            ),
                            if (res.gradingConfigured &&
                                res.letterGrade != null)
                              SaicStatusChip(
                                label:
                                    '${res.letterGrade} (${res.gradePoint ?? ''})',
                                tone: SaicTone.success,
                              ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        ...res.components.map(
                          (c) => Text(
                            '${c.name}: ${c.marksObtained ?? '—'} / ${c.maxMarks}',
                            style: Theme.of(context).textTheme.bodySmall,
                          ),
                        ),
                        const Divider(height: SaicSpacing.sm),
                        Text(
                          'Total: ${res.totalObtained ?? '—'} / ${res.totalMaxMarks}${res.percentage != null ? ' (${res.percentage}%)' : ''}',
                          style: Theme.of(context).textTheme.bodyMedium
                              ?.copyWith(fontWeight: FontWeight.w600),
                        ),
                        if (!res.gradingConfigured)
                          Text(
                            l10n.gradingNotConfiguredLabel,
                            style: Theme.of(context).textTheme.labelSmall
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
                  onRetry: () => ref.invalidate(studentResultsProvider),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
