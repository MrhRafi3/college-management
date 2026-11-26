import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../config/app_config.dart';
import '../storage/secure_token_storage.dart';

class _SingleFlightRefreshCoordinator {
  Completer<bool>? _inFlight;

  Future<bool> refresh(Dio dio, SecureTokenStorage tokenStorage) async {
    final existing = _inFlight;
    if (existing != null) {
      return existing.future;
    }

    final completer = Completer<bool>();
    _inFlight = completer;

    try {
      final refreshToken = await tokenStorage.readRefreshToken();
      if (refreshToken == null || refreshToken.isEmpty) {
        completer.complete(false);
        return false;
      }

      final refreshDio = Dio(
        BaseOptions(
          baseUrl: dio.options.baseUrl,
          connectTimeout: AppConfig.connectTimeout,
          receiveTimeout: AppConfig.receiveTimeout,
          headers: const <String, dynamic>{
            'Accept': 'application/json',
            'Content-Type': 'application/json',
          },
        ),
      );

      final response = await refreshDio.post<Map<String, dynamic>>(
        '/auth/refresh',
        data: <String, dynamic>{'refreshToken': refreshToken},
      );
      final body = response.data;
      final data = body?['data'] as Map<String, dynamic>?;
      final nextAccess = data?['accessToken'] as String?;
      final nextRefresh = data?['refreshToken'] as String?;

      if (body?['success'] == true &&
          nextAccess != null &&
          nextAccess.isNotEmpty &&
          nextRefresh != null &&
          nextRefresh.isNotEmpty) {
        await tokenStorage.saveTokens(
          accessToken: nextAccess,
          refreshToken: nextRefresh,
        );
        completer.complete(true);
        return true;
      }

      await tokenStorage.clearTokens();
      completer.complete(false);
      return false;
    } catch (_) {
      await tokenStorage.clearTokens();
      completer.complete(false);
      return false;
    } finally {
      _inFlight = null;
    }
  }
}

bool _isAuthPublicPath(String path) {
  return path.contains('/auth/login') ||
      path.contains('/auth/refresh') ||
      path.contains('/auth/register/student');
}

Dio createDioClient(SecureTokenStorage tokenStorage) {
  final dio = Dio(
    BaseOptions(
      baseUrl: AppConfig.apiBaseUrl,
      connectTimeout: AppConfig.connectTimeout,
      receiveTimeout: AppConfig.receiveTimeout,
      headers: const <String, dynamic>{'Accept': 'application/json'},
    ),
  );
  final refreshCoordinator = _SingleFlightRefreshCoordinator();

  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) async {
        final token = await tokenStorage.readAccessToken();
        if (token != null &&
            token.isNotEmpty &&
            !_isAuthPublicPath(options.path)) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        handler.next(options);
      },
      onError: (error, handler) async {
        final statusCode = error.response?.statusCode;
        final request = error.requestOptions;
        final alreadyRetried = request.extra['_saicRetried'] == true;

        if (statusCode == 401 &&
            !alreadyRetried &&
            !_isAuthPublicPath(request.path)) {
          final refreshed = await refreshCoordinator.refresh(dio, tokenStorage);
          if (refreshed) {
            final newToken = await tokenStorage.readAccessToken();
            if (newToken != null && newToken.isNotEmpty) {
              request.extra['_saicRetried'] = true;
              request.headers['Authorization'] = 'Bearer $newToken';
              try {
                final retryResponse = await dio.fetch<dynamic>(request);
                handler.resolve(retryResponse);
                return;
              } catch (retryError) {
                if (retryError is DioException) {
                  handler.next(retryError);
                  return;
                }
              }
            }
          }
        }
        handler.next(error);
      },
    ),
  );

  return dio;
}

/// Extracts a structured API error or classifies a [DioException] into a
/// user-safe `(message, code)` pair without exposing raw transport internals.
({String message, String code}) classifyDioException(DioException error) {
  final data = error.response?.data;
  if (data is Map<String, dynamic>) {
    final err = data['error'] as Map<String, dynamic>?;
    final msg = err?['message'] as String?;
    final code = err?['code'] as String? ?? 'REQUEST_FAILED';
    if (msg != null && msg.isNotEmpty) {
      return (message: msg, code: code);
    }
  }

  switch (error.type) {
    case DioExceptionType.connectionTimeout:
      return (
        message: 'Connection timed out while reaching the server.',
        code: 'CONNECTION_TIMEOUT',
      );
    case DioExceptionType.sendTimeout:
      return (
        message: 'Request timed out while sending data.',
        code: 'SEND_TIMEOUT',
      );
    case DioExceptionType.receiveTimeout:
    case DioExceptionType.transformTimeout:
      return (
        message: 'Server took too long to respond.',
        code: 'RECEIVE_TIMEOUT',
      );
    case DioExceptionType.connectionError:
      return (
        message: 'Unable to reach the server. Check network connectivity.',
        code: 'CONNECTION_ERROR',
      );
    case DioExceptionType.badCertificate:
      return (
        message: 'SSL certificate verification failed.',
        code: 'BAD_CERTIFICATE',
      );
    case DioExceptionType.cancel:
      return (message: 'Request was cancelled.', code: 'REQUEST_CANCELLED');
    case DioExceptionType.badResponse:
      final status = error.response?.statusCode;
      return (
        message: status != null
            ? 'Server returned an unexpected response ($status).'
            : 'Server returned an unexpected response.',
        code: 'BAD_RESPONSE',
      );
    case DioExceptionType.unknown:
      return (
        message: error.message ?? 'Network request failed.',
        code: 'NETWORK_ERROR',
      );
  }
}

final dioProvider = Provider<Dio>((ref) {
  final tokenStorage = ref.watch(secureTokenStorageProvider);
  return createDioClient(tokenStorage);
});
