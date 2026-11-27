import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/dto/auth_dtos.dart';
import '../../notifications/application/push_notification_service.dart';
import '../data/auth_repository.dart';

enum AuthSessionStatus { unauthenticated, authenticated }

@immutable
class AuthState {
  const AuthState({
    required this.status,
    this.user,
    this.verificationStatus,
    this.isBusy = false,
    this.errorMessage,
  });

  const AuthState.unauthenticated({String? errorMessage, bool isBusy = false})
    : this(
        status: AuthSessionStatus.unauthenticated,
        errorMessage: errorMessage,
        isBusy: isBusy,
      );

  const AuthState.authenticated({
    required UserSummaryDto user,
    VerificationStatusDto? verificationStatus,
    bool isBusy = false,
    String? errorMessage,
  }) : this(
         status: AuthSessionStatus.authenticated,
         user: user,
         verificationStatus: verificationStatus,
         isBusy: isBusy,
         errorMessage: errorMessage,
       );

  final AuthSessionStatus status;
  final UserSummaryDto? user;
  final VerificationStatusDto? verificationStatus;
  final bool isBusy;
  final String? errorMessage;

  AuthState copyWith({
    AuthSessionStatus? status,
    UserSummaryDto? user,
    VerificationStatusDto? verificationStatus,
    bool? isBusy,
    String? errorMessage,
  }) {
    return AuthState(
      status: status ?? this.status,
      user: user ?? this.user,
      verificationStatus: verificationStatus ?? this.verificationStatus,
      isBusy: isBusy ?? this.isBusy,
      errorMessage: errorMessage,
    );
  }
}

class AuthController extends Notifier<AuthState> {
  bool _restoreScheduled = false;

  @override
  AuthState build() {
    if (!_restoreScheduled) {
      _restoreScheduled = true;
      Future.microtask(restoreSession);
    }
    return const AuthState.unauthenticated();
  }

  AuthRepository get _repo => ref.read(authRepositoryProvider);

  Future<void> restoreSession() async {
    final user = await _repo.restoreSession();
    if (!ref.mounted || user == null) {
      return;
    }

    VerificationStatusDto? verStatus;
    if (user.isStudent) {
      try {
        verStatus = await _repo.fetchVerificationStatus();
      } catch (_) {
        verStatus = null;
      }
    }

    if (!ref.mounted) return;
    state = AuthState.authenticated(user: user, verificationStatus: verStatus);
  }

  Future<bool> login({required String email, required String password}) async {
    state = state.copyWith(isBusy: true, errorMessage: null);
    try {
      final user = await _repo.login(email: email, password: password);
      VerificationStatusDto? verStatus;
      if (user.isStudent) {
        try {
          verStatus = await _repo.fetchVerificationStatus();
        } catch (_) {
          verStatus = null;
        }
      }
      state = AuthState.authenticated(
        user: user,
        verificationStatus: verStatus,
      );
      return true;
    } on AuthFailure catch (failure) {
      state = AuthState.unauthenticated(errorMessage: failure.message);
      return false;
    } catch (_) {
      state = const AuthState.unauthenticated(
        errorMessage: 'Unable to complete sign-in. Check network connectivity.',
      );
      return false;
    }
  }

  Future<bool> registerStudent(StudentRegistrationInput input) async {
    state = state.copyWith(isBusy: true, errorMessage: null);
    try {
      await _repo.registerStudent(input);
      final user = await _repo.login(
        email: input.email,
        password: input.password,
      );
      VerificationStatusDto? verStatus;
      try {
        verStatus = await _repo.fetchVerificationStatus();
      } catch (_) {
        verStatus = null;
      }
      state = AuthState.authenticated(
        user: user,
        verificationStatus: verStatus,
      );
      return true;
    } on AuthFailure catch (failure) {
      state = state.copyWith(isBusy: false, errorMessage: failure.message);
      return false;
    } catch (_) {
      state = state.copyWith(
        isBusy: false,
        errorMessage: 'Student registration failed.',
      );
      return false;
    }
  }

  Future<void> refreshVerificationStatus() async {
    final currentUser = state.user;
    if (currentUser == null) return;
    state = state.copyWith(isBusy: true, errorMessage: null);
    try {
      final restored = await _repo.restoreSession();
      final verStatus = currentUser.isStudent
          ? await _repo.fetchVerificationStatus()
          : null;
      state = AuthState.authenticated(
        user: restored ?? currentUser,
        verificationStatus: verStatus,
      );
    } on AuthFailure catch (failure) {
      state = state.copyWith(isBusy: false, errorMessage: failure.message);
    } catch (_) {
      state = state.copyWith(
        isBusy: false,
        errorMessage: 'Failed to refresh status.',
      );
    }
  }

  Future<bool> resubmitVerification({
    String? studentIdNumber,
    Uint8List? collegeIdBytes,
    String? filename,
  }) async {
    final currentUser = state.user;
    if (currentUser == null) return false;
    state = state.copyWith(isBusy: true, errorMessage: null);
    try {
      final verStatus = await _repo.resubmitVerification(
        studentIdNumber: studentIdNumber,
        collegeIdBytes: collegeIdBytes,
        filename: filename,
      );
      final restored = await _repo.restoreSession();
      state = AuthState.authenticated(
        user: restored ?? currentUser,
        verificationStatus: verStatus,
      );
      return true;
    } on AuthFailure catch (failure) {
      state = state.copyWith(isBusy: false, errorMessage: failure.message);
      return false;
    } catch (_) {
      state = state.copyWith(
        isBusy: false,
        errorMessage: 'Resubmission failed.',
      );
      return false;
    }
  }

  Future<void> logout() async {
    await ref.read(pushNotificationServiceProvider).unregisterOnLogout();
    await _repo.logout();
    state = const AuthState.unauthenticated();
  }
}

final authControllerProvider = NotifierProvider<AuthController, AuthState>(
  AuthController.new,
);
