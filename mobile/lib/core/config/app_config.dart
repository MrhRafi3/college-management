import 'package:flutter/foundation.dart';

abstract final class AppConfig {
  static const String _envApiBaseUrl = String.fromEnvironment('API_BASE_URL');

  /// Resolves the API base URL from `--dart-define=API_BASE_URL=...` when
  /// provided, falling back to the platform-appropriate local dev host.
  static String get apiBaseUrl {
    if (_envApiBaseUrl.isNotEmpty) {
      return _envApiBaseUrl;
    }
    if (!kIsWeb && defaultTargetPlatform == TargetPlatform.android) {
      return 'http://10.0.2.2:3001/api/v1';
    }
    return 'http://localhost:3001/api/v1';
  }

  static const String defaultTimezone = 'Asia/Dhaka';
  static const Duration connectTimeout = Duration(seconds: 15);
  static const Duration receiveTimeout = Duration(seconds: 20);
}
