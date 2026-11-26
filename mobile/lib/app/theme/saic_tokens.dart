import 'package:material_ui/material_ui.dart';

/// Consistent spacing scale (4dp grid) for mobile and tablet layouts.
abstract final class SaicSpacing {
  static const double xxs = 4;
  static const double xs = 8;
  static const double sm = 12;
  static const double md = 16;
  static const double lg = 20;
  static const double xl = 24;
  static const double xxl = 32;
}

/// Consistent corner radius scale.
abstract final class SaicRadius {
  static const double sm = 8;
  static const double md = 12;
  static const double lg = 16;
  static const double pill = 999;
}

enum SaicTone { neutral, info, success, warning, danger }

@immutable
class SaicToneColors {
  const SaicToneColors({
    required this.background,
    required this.border,
    required this.foreground,
  });

  final Color background;
  final Color border;
  final Color foreground;
}

/// Semantic surface/foreground tokens supporting both light and dark themes
/// while preserving the neutral slate placeholder palette (SRS §10.1).
abstract final class SaicSemanticColors {
  static SaicToneColors resolve(BuildContext context, SaicTone tone) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final scheme = Theme.of(context).colorScheme;

    switch (tone) {
      case SaicTone.neutral:
        return SaicToneColors(
          background: isDark
              ? scheme.surfaceContainerHigh
              : const Color(0xFFF1F5F9),
          border: isDark ? scheme.outlineVariant : const Color(0xFFCBD5E1),
          foreground: isDark ? scheme.onSurface : const Color(0xFF334155),
        );
      case SaicTone.info:
        return SaicToneColors(
          background: isDark
              ? const Color(0xFF0F2942)
              : const Color(0xFFEFF6FF),
          border: isDark ? const Color(0xFF1D4ED8) : const Color(0xFFBFDBFE),
          foreground: isDark
              ? const Color(0xFF93C5FD)
              : const Color(0xFF1E40AF),
        );
      case SaicTone.success:
        return SaicToneColors(
          background: isDark
              ? const Color(0xFF052E1C)
              : const Color(0xFFECFDF5),
          border: isDark ? const Color(0xFF047857) : const Color(0xFFA7F3D0),
          foreground: isDark
              ? const Color(0xFF6EE7B7)
              : const Color(0xFF065F46),
        );
      case SaicTone.warning:
        return SaicToneColors(
          background: isDark
              ? const Color(0xFF3A2305)
              : const Color(0xFFFFFBEB),
          border: isDark ? const Color(0xFFB45309) : const Color(0xFFFDE68A),
          foreground: isDark
              ? const Color(0xFFFCD34D)
              : const Color(0xFF92400E),
        );
      case SaicTone.danger:
        return SaicToneColors(
          background: isDark
              ? const Color(0xFF3E1015)
              : const Color(0xFFFEF2F2),
          border: isDark ? const Color(0xFFB91C1C) : const Color(0xFFFECACA),
          foreground: isDark
              ? const Color(0xFFFCA5A5)
              : const Color(0xFF991B1B),
        );
    }
  }
}
