import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

import '../../l10n/app_localizations.dart';
import '../config/app_config.dart';
import '../localization/locale_controller.dart';

class FoundationShellScreen extends ConsumerWidget {
  const FoundationShellScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context)!;
    final currentLocale = ref.watch(localeControllerProvider);

    return Scaffold(
      appBar: AppBar(title: Text(l10n.appTitle)),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                l10n.foundationSubtitle,
                style: Theme.of(context).textTheme.headlineSmall,
              ),
              const SizedBox(height: 12),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        l10n.placeholderThemeNotice,
                        style: Theme.of(context).textTheme.bodyMedium,
                      ),
                      const SizedBox(height: 12),
                      Text(
                        '${l10n.defaultTimezoneLabel} (${AppConfig.defaultTimezone})',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Wrap(
                spacing: 12,
                runSpacing: 8,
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
            ],
          ),
        ),
      ),
    );
  }
}
