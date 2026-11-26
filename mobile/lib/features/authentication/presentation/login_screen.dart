import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/config/app_config.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../l10n/app_localizations.dart';
import '../application/auth_controller.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  static const _demoEmails = <String>{
    'admin@saic.local',
    'teacher@saic.local',
    'student@saic.local',
  };

  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _isDemoEmail = false;

  @override
  void initState() {
    super.initState();
    _emailController.addListener(_onEmailChanged);
  }

  void _onEmailChanged() {
    final normalized = _emailController.text.trim().toLowerCase();
    final nextIsDemo = _demoEmails.contains(normalized);
    if (nextIsDemo != _isDemoEmail) {
      setState(() => _isDemoEmail = nextIsDemo);
    }
  }

  @override
  void dispose() {
    _emailController.removeListener(_onEmailChanged);
    _emailController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    await ref
        .read(authControllerProvider.notifier)
        .login(
          email: _emailController.text,
          password: _passwordController.text,
        );
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context)!;
    final authState = ref.watch(authControllerProvider);
    final currentLocale = ref.watch(localeControllerProvider);

    return Scaffold(
      appBar: AppBar(title: Text(l10n.appTitle)),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                l10n.loginTitle,
                style: Theme.of(context).textTheme.headlineSmall,
              ),
              const SizedBox(height: 4),
              Text(
                l10n.loginSubtitle,
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 16),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        l10n.placeholderThemeNotice,
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      const SizedBox(height: 4),
                      Text(
                        '${l10n.defaultTimezoneLabel} (${AppConfig.defaultTimezone})',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 16),
              TextField(
                controller: _emailController,
                keyboardType: TextInputType.emailAddress,
                decoration: InputDecoration(
                  labelText: l10n.emailLabel,
                  border: const OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: _passwordController,
                obscureText: true,
                decoration: InputDecoration(
                  labelText: l10n.passwordLabel,
                  helperText: _isDemoEmail
                      ? 'Local demo: any non-empty password'
                      : null,
                  border: const OutlineInputBorder(),
                ),
              ),
              if (authState.errorMessage != null) ...[
                const SizedBox(height: 12),
                Text(
                  authState.errorMessage!,
                  style: TextStyle(color: Theme.of(context).colorScheme.error),
                ),
              ],
              const SizedBox(height: 16),
              FilledButton(
                onPressed: authState.isBusy ? null : _submit,
                child: Text(l10n.signInButton),
              ),
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: authState.isBusy
                    ? null
                    : () => context.go('/register'),
                child: Text(l10n.registerStudentLink),
              ),
              const SizedBox(height: 20),
              Wrap(
                spacing: 12,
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
