import 'package:material_ui/material_ui.dart';

import '../../l10n/app_localizations.dart';

class SaicPortalAppBar extends StatelessWidget implements PreferredSizeWidget {
  const SaicPortalAppBar({
    super.key,
    required this.title,
    this.fullName,
    this.onNotificationsPressed,
    this.unreadNotificationsCount = 0,
    this.onProfilePressed,
    this.extraActions = const <Widget>[],
  });

  final String title;
  final String? fullName;
  final VoidCallback? onNotificationsPressed;
  final int unreadNotificationsCount;
  final VoidCallback? onProfilePressed;
  final List<Widget> extraActions;

  String _initials(String? name) {
    final trimmed = name?.trim() ?? '';
    if (trimmed.isEmpty) return 'SC';
    final parts = trimmed
        .split(RegExp(r'\s+'))
        .where((p) => p.isNotEmpty)
        .toList();
    if (parts.length == 1) return parts.first[0].toUpperCase();
    return '${parts.first[0]}${parts.last[0]}'.toUpperCase();
  }

  @override
  Size get preferredSize => const Size.fromHeight(kToolbarHeight);

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final scheme = Theme.of(context).colorScheme;

    return AppBar(
      title: Text(title, maxLines: 1, overflow: TextOverflow.ellipsis),
      actions: [
        ...extraActions,
        if (onNotificationsPressed != null)
          IconButton(
            tooltip: l10n.notificationsTooltip,
            onPressed: onNotificationsPressed,
            icon: Badge.count(
              count: unreadNotificationsCount,
              isLabelVisible: unreadNotificationsCount > 0,
              child: const Icon(Icons.notifications_outlined),
            ),
          ),
        if (onProfilePressed != null)
          Padding(
            padding: const EdgeInsets.only(right: 8),
            child: IconButton(
              tooltip: l10n.profileTabLabel,
              onPressed: onProfilePressed,
              icon: CircleAvatar(
                radius: 15,
                backgroundColor: scheme.primaryContainer,
                foregroundColor: scheme.onPrimaryContainer,
                child: Text(
                  _initials(fullName),
                  style: Theme.of(context).textTheme.labelSmall
                      ?.copyWith(fontWeight: FontWeight.w700),
                ),
              ),
            ),
          ),
      ],
    );
  }
}
