import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:material_ui/material_ui.dart';

import '../../../app/theme/saic_tokens.dart';
import '../../../core/config/app_config.dart';
import '../../../core/network/dto/academic_module_dtos.dart';
import '../../../core/widgets/saic_app_bar.dart';
import '../../../core/widgets/saic_cards.dart';
import '../../../core/widgets/saic_states.dart';
import '../../../l10n/app_localizations.dart';
import '../../academic_modules/data/academic_modules_repository.dart';
import '../../authentication/application/auth_controller.dart';
import '../../dashboard/presentation/student_home_screen.dart';
import '../../teacher/presentation/teacher_home_screen.dart';

enum _RoutineViewMode { daily, weekly }

final studentRoutineProvider = FutureProvider<List<RoutineEntryDto>>((
  ref,
) async {
  ref.watch(authControllerProvider.select((s) => s.user?.id));
  return ref.read(academicModulesRepositoryProvider).fetchStudentRoutine();
}, retry: (retryCount, error) => null);

final teacherRoutineProvider = FutureProvider<List<RoutineEntryDto>>((
  ref,
) async {
  ref.watch(authControllerProvider.select((s) => s.user?.id));
  return ref.read(academicModulesRepositoryProvider).fetchTeacherRoutine();
}, retry: (retryCount, error) => null);

String _weekdayEnumFor(DateTime dt) {
  switch (dt.weekday) {
    case DateTime.saturday:
      return 'SATURDAY';
    case DateTime.sunday:
      return 'SUNDAY';
    case DateTime.monday:
      return 'MONDAY';
    case DateTime.tuesday:
      return 'TUESDAY';
    case DateTime.wednesday:
      return 'WEDNESDAY';
    case DateTime.thursday:
      return 'THURSDAY';
    default:
      return 'FRIDAY';
  }
}

class RoutineScreen extends ConsumerStatefulWidget {
  const RoutineScreen({super.key, required this.isTeacher});

  final bool isTeacher;

  @override
  ConsumerState<RoutineScreen> createState() => _RoutineScreenState();
}

class _RoutineScreenState extends ConsumerState<RoutineScreen> {
  _RoutineViewMode _mode = _RoutineViewMode.daily;
  DateTime _selectedDate = DateTime.now();

  void _shiftDate(int days) {
    setState(() {
      _selectedDate = _selectedDate.add(Duration(days: days));
    });
  }

  void _resetToday() {
    setState(() {
      _selectedDate = DateTime.now();
    });
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final authState = ref.watch(authControllerProvider);
    final localeCode = Localizations.localeOf(context).languageCode;
    final formattedDate = DateFormat(
      'EEE, d MMM yyyy',
      localeCode,
    ).format(_selectedDate);
    final profileRoute = widget.isTeacher
        ? '/teacher/profile'
        : '/student/profile';
    final routineAsync = widget.isTeacher
        ? ref.watch(teacherRoutineProvider)
        : ref.watch(studentRoutineProvider);
    final selectedWeekday = _weekdayEnumFor(_selectedDate);
    final todayWeekday = _weekdayEnumFor(DateTime.now());

    return Scaffold(
      appBar: SaicPortalAppBar(
        title: l10n.routineTabLabel,
        fullName: authState.user?.fullName,
        onNotificationsPressed: widget.isTeacher
            ? null
            : () => context.go('/student/notices'),
        onProfilePressed: () => context.go(profileRoute),
      ),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () => widget.isTeacher
              ? ref.refresh(teacherRoutineProvider.future)
              : ref.refresh(studentRoutineProvider.future),
          child: ListView(
            padding: const EdgeInsets.all(SaicSpacing.md),
            children: [
              SegmentedButton<_RoutineViewMode>(
                segments: [
                  ButtonSegment<_RoutineViewMode>(
                    value: _RoutineViewMode.daily,
                    icon: const Icon(Icons.today_outlined),
                    label: Text(l10n.dailyViewLabel),
                  ),
                  ButtonSegment<_RoutineViewMode>(
                    value: _RoutineViewMode.weekly,
                    icon: const Icon(Icons.view_week_outlined),
                    label: Text(l10n.weeklyViewLabel),
                  ),
                ],
                selected: <_RoutineViewMode>{_mode},
                onSelectionChanged: (selection) {
                  setState(() => _mode = selection.first);
                },
              ),
              const SizedBox(height: SaicSpacing.sm),

              SaicSurfaceCard(
                padding: const EdgeInsets.symmetric(
                  horizontal: SaicSpacing.xs,
                  vertical: SaicSpacing.xxs,
                ),
                child: Row(
                  children: [
                    IconButton(
                      tooltip: '-',
                      onPressed: () =>
                          _shiftDate(_mode == _RoutineViewMode.daily ? -1 : -7),
                      icon: const Icon(Icons.chevron_left),
                    ),
                    Expanded(
                      child: Column(
                        children: [
                          Text(
                            formattedDate,
                            textAlign: TextAlign.center,
                            style: Theme.of(context).textTheme.titleSmall
                                ?.copyWith(fontWeight: FontWeight.w600),
                          ),
                          Text(
                            AppConfig.defaultTimezone,
                            style: Theme.of(context).textTheme.labelSmall
                                ?.copyWith(
                                  color: Theme.of(context)
                                      .colorScheme
                                      .onSurfaceVariant,
                                ),
                          ),
                        ],
                      ),
                    ),
                    TextButton(
                      onPressed: _resetToday,
                      child: Text(l10n.todayButtonLabel),
                    ),
                    IconButton(
                      tooltip: '+',
                      onPressed: () =>
                          _shiftDate(_mode == _RoutineViewMode.daily ? 1 : 7),
                      icon: const Icon(Icons.chevron_right),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: SaicSpacing.md),

              routineAsync.when(
                data: (entries) {
                  final visible = _mode == _RoutineViewMode.daily
                      ? entries
                            .where((e) => e.weekday == selectedWeekday)
                            .toList()
                      : entries;

                  if (visible.isEmpty) {
                    return SaicEmptyState(
                      icon: Icons.event_note_outlined,
                      title: l10n.routineEmptyTitle,
                      description: widget.isTeacher
                          ? l10n.teacherRoutineEmptyBody
                          : l10n.routineEmptyBody,
                    );
                  }

                  return Column(
                    children: visible
                        .map(
                          (entry) => Padding(
                            padding: const EdgeInsets.only(
                              bottom: SaicSpacing.xs,
                            ),
                            child: SaicSurfaceCard(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      SaicStatusChip(
                                        label:
                                            '${entry.startTime} – ${entry.endTime}',
                                        tone: entry.weekday == todayWeekday
                                            ? SaicTone.success
                                            : SaicTone.info,
                                      ),
                                      const SizedBox(width: SaicSpacing.xs),
                                      SaicStatusChip(label: entry.weekday),
                                    ],
                                  ),
                                  const SizedBox(height: SaicSpacing.xs),
                                  Text(
                                    '${entry.subjectCode} — ${entry.subjectName}',
                                    style: Theme.of(context)
                                        .textTheme
                                        .titleSmall
                                        ?.copyWith(fontWeight: FontWeight.w600),
                                  ),
                                  const SizedBox(height: 2),
                                  Text(
                                    '${entry.room} • ${widget.isTeacher ? entry.sectionName : entry.teacherName}',
                                    style: Theme.of(context).textTheme.bodySmall
                                        ?.copyWith(
                                          color: Theme.of(context)
                                              .colorScheme
                                              .onSurfaceVariant,
                                        ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        )
                        .toList(),
                  );
                },
                loading: () => const SaicLoadingView(),
                error: (err, _) => SaicErrorState(
                  message: err.toString(),
                  retryLabel: l10n.retryButton,
                  onRetry: () => ref.invalidate(
                    widget.isTeacher
                        ? teacherRoutineProvider
                        : studentRoutineProvider,
                  ),
                ),
              ),
              const SizedBox(height: SaicSpacing.lg),

              SaicSectionHeader(
                title: widget.isTeacher
                    ? l10n.assignedSubjectsCountLabel
                    : l10n.enrolledSubjectsTitle,
              ),
              const SizedBox(height: SaicSpacing.xs),
              if (widget.isTeacher)
                ref
                    .watch(teacherAssignmentsProvider)
                    .when(
                      data: (data) => data.assignments.isEmpty
                          ? SaicSurfaceCard(child: Text(l10n.noClassesAssigned))
                          : Column(
                              children: data.assignments
                                  .map(
                                    (a) => Padding(
                                      padding: const EdgeInsets.only(
                                        bottom: SaicSpacing.xs,
                                      ),
                                      child: SaicSurfaceCard(
                                        child: ListTile(
                                          contentPadding: EdgeInsets.zero,
                                          title: Text(
                                            '${a.subjectCode} — ${a.subjectName}',
                                          ),
                                          subtitle: Text(
                                            '${a.sectionName} • ${a.termName}',
                                          ),
                                        ),
                                      ),
                                    ),
                                  )
                                  .toList(),
                            ),
                      loading: () => const SaicLoadingView(),
                      error: (err, _) => SaicErrorState(
                        message: err.toString(),
                        retryLabel: l10n.retryButton,
                        onRetry: () =>
                            ref.invalidate(teacherAssignmentsProvider),
                      ),
                    )
              else
                ref
                    .watch(studentOverviewProvider)
                    .when(
                      data: (overview) => overview.subjectOfferings.isEmpty
                          ? SaicSurfaceCard(
                              child: Text(l10n.noEnrolledSubjectsBody),
                            )
                          : Column(
                              children: overview.subjectOfferings
                                  .map(
                                    (s) => Padding(
                                      padding: const EdgeInsets.only(
                                        bottom: SaicSpacing.xs,
                                      ),
                                      child: SaicSurfaceCard(
                                        child: ListTile(
                                          contentPadding: EdgeInsets.zero,
                                          title: Text(
                                            '${s.subjectCode} — ${s.subjectName}',
                                          ),
                                          subtitle: Text(
                                            '${overview.sectionName} • ${overview.termName}',
                                          ),
                                        ),
                                      ),
                                    ),
                                  )
                                  .toList(),
                            ),
                      loading: () => const SaicLoadingView(),
                      error: (err, _) => SaicErrorState(
                        message: err.toString(),
                        retryLabel: l10n.retryButton,
                        onRetry: () => ref.invalidate(studentOverviewProvider),
                      ),
                    ),
            ],
          ),
        ),
      ),
    );
  }
}
