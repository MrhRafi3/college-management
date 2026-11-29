import 'dart:ui';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:material_ui/material_ui.dart';

import '../../../core/config/app_config.dart';
import '../../../core/localization/locale_controller.dart';
import '../../../l10n/app_localizations.dart';
import '../../../app/theme/saic_tokens.dart';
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
  bool _showPassword = false;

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
    final textTheme = Theme.of(context).textTheme;
    final screenSize = MediaQuery.sizeOf(context);
    final isWide = screenSize.width >= 760;
    final isCompactHeight = screenSize.height < 700;

    return Scaffold(
      body: Stack(
        children: [
          const Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                  colors: [Color(0xFFFBF8ED), Color(0xFFF4F1E6)],
                ),
              ),
            ),
          ),
          Positioned(
            top: -90,
            left: -70,
            child: _GlowOrb(
              color: SaicPalette.sage.withValues(alpha: .15),
              size: 260,
            ),
          ),
          Positioned(
            bottom: -100,
            right: -75,
            child: _GlowOrb(
              color: SaicPalette.yellow.withValues(alpha: .22),
              size: 300,
            ),
          ),
          SafeArea(
            child: LayoutBuilder(
              builder: (context, constraints) => SingleChildScrollView(
                padding: EdgeInsets.symmetric(
                  horizontal: isWide ? 36 : 22,
                  vertical: isCompactHeight ? 12 : 24,
                ),
                child: ConstrainedBox(
                  constraints: BoxConstraints(
                    minHeight:
                        constraints.maxHeight - (isCompactHeight ? 24 : 48),
                  ),
                  child: Center(
                    child: ConstrainedBox(
                      constraints: const BoxConstraints(maxWidth: 460),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Container(
                                width: 48,
                                height: 48,
                                decoration: BoxDecoration(
                                  color: SaicPalette.sageDark,
                                  borderRadius: BorderRadius.circular(16),
                                  boxShadow: [
                                    BoxShadow(
                                      color: SaicPalette.sageDark.withValues(
                                        alpha: .22,
                                      ),
                                      blurRadius: 20,
                                      offset: const Offset(0, 8),
                                    ),
                                  ],
                                ),
                                child: const Icon(
                                  Icons.school_rounded,
                                  color: Colors.white,
                                ),
                              ),
                              const SizedBox(width: 12),
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    l10n.appTitle.toUpperCase(),
                                    style: textTheme.titleSmall?.copyWith(
                                      letterSpacing: 1.6,
                                      fontWeight: FontWeight.w700,
                                      color: SaicPalette.brown,
                                    ),
                                  ),
                                  Text(
                                    'Academic portal',
                                    style: textTheme.bodySmall?.copyWith(
                                      color: SaicPalette.mutedBrown,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                          SizedBox(height: isCompactHeight ? 16 : 30),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(28),
                            child: BackdropFilter(
                              filter: ImageFilter.blur(sigmaX: 16, sigmaY: 16),
                              child: Container(
                                padding: EdgeInsets.all(
                                  isWide && !isCompactHeight ? 32 : 20,
                                ),
                                decoration: BoxDecoration(
                                  color: Colors.white.withValues(alpha: .77),
                                  borderRadius: BorderRadius.circular(28),
                                  border: Border.all(
                                    color: Colors.white.withValues(alpha: .88),
                                  ),
                                  boxShadow: [
                                    BoxShadow(
                                      color: SaicPalette.brown.withValues(
                                        alpha: .09,
                                      ),
                                      blurRadius: 36,
                                      offset: const Offset(0, 16),
                                    ),
                                  ],
                                ),
                                child: Column(
                                  crossAxisAlignment:
                                      CrossAxisAlignment.stretch,
                                  children: [
                                    Container(
                                      alignment: Alignment.center,
                                      padding: const EdgeInsets.symmetric(
                                        vertical: 6,
                                      ),
                                      child: Text(
                                        l10n.loginTitle,
                                        textAlign: TextAlign.center,
                                        style: textTheme.headlineSmall
                                            ?.copyWith(
                                              fontWeight: FontWeight.w700,
                                              color: SaicPalette.brown,
                                            ),
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      l10n.loginSubtitle,
                                      textAlign: TextAlign.center,
                                      style: textTheme.bodyMedium?.copyWith(
                                        color: SaicPalette.mutedBrown,
                                      ),
                                    ),
                                    SizedBox(height: isCompactHeight ? 18 : 26),
                                    TextField(
                                      controller: _emailController,
                                      keyboardType: TextInputType.emailAddress,
                                      textInputAction: TextInputAction.next,
                                      autofillHints: const [
                                        AutofillHints.username,
                                        AutofillHints.email,
                                      ],
                                      decoration: InputDecoration(
                                        labelText: l10n.emailLabel,
                                        prefixIcon: const Icon(
                                          Icons.alternate_email_rounded,
                                        ),
                                      ),
                                    ),
                                    SizedBox(height: isCompactHeight ? 10 : 14),
                                    TextField(
                                      controller: _passwordController,
                                      obscureText: !_showPassword,
                                      textInputAction: TextInputAction.done,
                                      onSubmitted: authState.isBusy
                                          ? null
                                          : (_) => _submit(),
                                      autofillHints: const [
                                        AutofillHints.password,
                                      ],
                                      decoration: InputDecoration(
                                        labelText: l10n.passwordLabel,
                                        helperText: _isDemoEmail
                                            ? 'Local demo: any non-empty password'
                                            : null,
                                        prefixIcon: const Icon(
                                          Icons.lock_outline_rounded,
                                        ),
                                        suffixIcon: IconButton(
                                          tooltip: _showPassword
                                              ? 'Hide password'
                                              : 'Show password',
                                          onPressed: () => setState(
                                            () =>
                                                _showPassword = !_showPassword,
                                          ),
                                          icon: Icon(
                                            _showPassword
                                                ? Icons.visibility_off_outlined
                                                : Icons.visibility_outlined,
                                          ),
                                        ),
                                      ),
                                    ),
                                    if (authState.errorMessage != null) ...[
                                      const SizedBox(height: 14),
                                      Container(
                                        padding: const EdgeInsets.all(12),
                                        decoration: BoxDecoration(
                                          color: Theme.of(context)
                                              .colorScheme
                                              .errorContainer,
                                          borderRadius: BorderRadius.circular(
                                            12,
                                          ),
                                        ),
                                        child: Text(
                                          authState.errorMessage!,
                                          style: TextStyle(
                                            color: Theme.of(context)
                                                .colorScheme
                                                .onErrorContainer,
                                          ),
                                        ),
                                      ),
                                    ],
                                    SizedBox(height: isCompactHeight ? 16 : 22),
                                    FilledButton(
                                      onPressed: authState.isBusy
                                          ? null
                                          : _submit,
                                      child: authState.isBusy
                                          ? const SizedBox.square(
                                              dimension: 20,
                                              child: CircularProgressIndicator(
                                                strokeWidth: 2,
                                              ),
                                            )
                                          : Text(l10n.signInButton),
                                    ),
                                    const SizedBox(height: 8),
                                    OutlinedButton(
                                      onPressed: authState.isBusy
                                          ? null
                                          : () => context.go('/register'),
                                      child: Text(l10n.registerStudentLink),
                                    ),
                                    SizedBox(height: isCompactHeight ? 8 : 16),
                                    Text(
                                      '${l10n.defaultTimezoneLabel} (${AppConfig.defaultTimezone})',
                                      textAlign: TextAlign.center,
                                      style: textTheme.labelSmall?.copyWith(
                                        color: SaicPalette.mutedBrown,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                          SizedBox(height: isCompactHeight ? 10 : 20),
                          Wrap(
                            alignment: WrapAlignment.center,
                            spacing: 10,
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
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _GlowOrb extends StatelessWidget {
  const _GlowOrb({required this.color, required this.size});

  final Color color;
  final double size;

  @override
  Widget build(BuildContext context) => ImageFiltered(
    imageFilter: ImageFilter.blur(sigmaX: 35, sigmaY: 35),
    child: Container(
      width: size,
      height: size,
      decoration: BoxDecoration(color: color, shape: BoxShape.circle),
    ),
  );
}
