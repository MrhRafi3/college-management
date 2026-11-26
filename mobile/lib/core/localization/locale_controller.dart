import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:material_ui/material_ui.dart';

class LocaleController extends Notifier<Locale> {
  @override
  Locale build() => const Locale('en');

  void setLocale(Locale locale) {
    if (locale.languageCode == 'en' || locale.languageCode == 'bn') {
      state = locale;
    }
  }

  void toggleLocale() {
    state = state.languageCode == 'en'
        ? const Locale('bn')
        : const Locale('en');
  }
}

final localeControllerProvider = NotifierProvider<LocaleController, Locale>(
  LocaleController.new,
);
