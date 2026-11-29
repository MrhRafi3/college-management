import 'package:material_ui/material_ui.dart';

import 'saic_tokens.dart';

abstract final class SaicTheme {
  static ThemeData light() {
    final colorScheme =
        ColorScheme.fromSeed(
          seedColor: SaicPalette.sage,
          brightness: Brightness.light,
        ).copyWith(
          primary: SaicPalette.sageDark,
          onPrimary: Colors.white,
          primaryContainer: SaicPalette.sageSoft,
          onPrimaryContainer: SaicPalette.brown,
          secondary: SaicPalette.yellow,
          onSecondary: SaicPalette.brown,
          surface: Colors.white,
          onSurface: SaicPalette.brown,
          onSurfaceVariant: SaicPalette.mutedBrown,
          outline: const Color(0x33756B61),
          outlineVariant: SaicPalette.softBorder,
        );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: SaicPalette.ivory,
      appBarTheme: AppBarTheme(
        backgroundColor: SaicPalette.ivory.withValues(alpha: .92),
        foregroundColor: SaicPalette.brown,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        scrolledUnderElevation: 0,
        centerTitle: false,
        titleTextStyle: const TextStyle(
          color: SaicPalette.brown,
          fontSize: 18,
          fontWeight: FontWeight.w600,
        ),
      ),
      cardTheme: CardThemeData(
        color: Colors.white.withValues(alpha: .9),
        surfaceTintColor: Colors.transparent,
        elevation: 1,
        shadowColor: SaicPalette.brown.withValues(alpha: .06),
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(SaicRadius.lg),
          side: const BorderSide(color: SaicPalette.softBorder),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white.withValues(alpha: .9),
        labelStyle: const TextStyle(color: SaicPalette.mutedBrown),
        hintStyle: const TextStyle(color: Color(0xFF9A9085)),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SaicRadius.md),
          borderSide: const BorderSide(color: SaicPalette.softBorder),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SaicRadius.md),
          borderSide: const BorderSide(color: SaicPalette.softBorder),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SaicRadius.md),
          borderSide: const BorderSide(color: SaicPalette.sageDark, width: 1.5),
        ),
        contentPadding: const EdgeInsets.symmetric(
          horizontal: SaicSpacing.md,
          vertical: SaicSpacing.md,
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(48, 50),
          textStyle: const TextStyle(fontWeight: FontWeight.w600),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(SaicRadius.md),
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size(48, 48),
          foregroundColor: SaicPalette.sageDark,
          side: const BorderSide(color: SaicPalette.softBorder),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(SaicRadius.md),
          ),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        elevation: 0,
        backgroundColor: Colors.white.withValues(alpha: .96),
        indicatorColor: SaicPalette.sageSoft,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
      ),
      navigationRailTheme: NavigationRailThemeData(
        backgroundColor: Colors.white.withValues(alpha: .82),
        indicatorColor: SaicPalette.sageSoft,
        selectedIconTheme: const IconThemeData(color: SaicPalette.sageDark),
        unselectedIconTheme: const IconThemeData(color: SaicPalette.mutedBrown),
        selectedLabelTextStyle: const TextStyle(
          color: SaicPalette.sageDark,
          fontWeight: FontWeight.w600,
        ),
      ),
      dividerColor: SaicPalette.softBorder,
    );
  }

  static ThemeData dark() {
    final colorScheme =
        ColorScheme.fromSeed(
          seedColor: SaicPalette.sage,
          brightness: Brightness.dark,
        ).copyWith(
          primary: const Color(0xFFB2C982),
          onPrimary: const Color(0xFF263215),
          primaryContainer: const Color(0xFF384527),
          onPrimaryContainer: const Color(0xFFE3EDC9),
          secondary: SaicPalette.yellow,
          onSecondary: SaicPalette.brown,
          surface: const Color(0xFF29251F),
          onSurface: const Color(0xFFF7F2E8),
          onSurfaceVariant: const Color(0xFFC4B9AA),
          outlineVariant: const Color(0xFF51483E),
        );

    return ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: const Color(0xFF211E19),
      appBarTheme: AppBarTheme(
        backgroundColor: const Color(0xFF29251F),
        foregroundColor: colorScheme.onSurface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
      ),
      cardTheme: CardThemeData(
        color: colorScheme.surface,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(SaicRadius.lg),
          side: BorderSide(color: colorScheme.outlineVariant),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: colorScheme.surface,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SaicRadius.md),
        ),
        contentPadding: const EdgeInsets.symmetric(
          horizontal: SaicSpacing.md,
          vertical: SaicSpacing.md,
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(48, 50),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(SaicRadius.md),
          ),
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        elevation: 0,
        backgroundColor: colorScheme.surface,
        indicatorColor: colorScheme.primaryContainer,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
      ),
      navigationRailTheme: NavigationRailThemeData(
        backgroundColor: colorScheme.surface,
        indicatorColor: colorScheme.primaryContainer,
      ),
      dividerColor: colorScheme.outlineVariant,
    );
  }
}
