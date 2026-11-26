import 'dart:typed_data';

import 'package:drift/native.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:saic_campus/app/app.dart';
import 'package:saic_campus/core/database/app_database.dart';
import 'package:saic_campus/core/network/dto/auth_dtos.dart';
import 'package:saic_campus/features/authentication/data/auth_repository.dart';

class _IdleAuthRepository implements AuthRepository {
  @override
  Future<UserSummaryDto?> restoreSession() async => null;

  @override
  Future<UserSummaryDto> login({
    required String email,
    required String password,
  }) {
    throw UnimplementedError();
  }

  @override
  Future<void> logout() async {}

  @override
  Future<AcademicCatalogDto> fetchAcademicCatalog() {
    throw UnimplementedError();
  }

  @override
  Future<void> registerStudent(StudentRegistrationInput input) {
    throw UnimplementedError();
  }

  @override
  Future<VerificationStatusDto> fetchVerificationStatus() {
    throw UnimplementedError();
  }

  @override
  Future<VerificationStatusDto> resubmitVerification({
    String? studentIdNumber,
    Uint8List? collegeIdBytes,
    String? filename,
  }) {
    throw UnimplementedError();
  }

  @override
  Future<StudentAcademicOverviewDto> fetchStudentAcademicOverview() {
    throw UnimplementedError();
  }

  @override
  Future<TeacherAssignmentsResponseDto> fetchTeacherAssignments() {
    throw UnimplementedError();
  }

  @override
  Future<List<Map<String, dynamic>>> fetchTeacherClassRoster(String sectionId) {
    throw UnimplementedError();
  }
}

void main() {
  testWidgets(
    'SaicCampusApp boots with ProviderScope, GoRouter, SaicTheme, and bilingual l10n',
    (tester) async {
      final memoryDb = AppDatabase(NativeDatabase.memory());
      addTearDown(memoryDb.close);

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            appDatabaseProvider.overrideWithValue(memoryDb),
            authRepositoryProvider.overrideWithValue(_IdleAuthRepository()),
          ],
          child: const SaicCampusApp(),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('SAIC CAMPUS'), findsOneWidget);
      expect(find.text('Sign In'), findsWidgets);
      expect(find.textContaining('Asia/Dhaka'), findsOneWidget);

      await tester.tap(find.text('বাংলা'));
      await tester.pumpAndSettle();

      expect(find.text('সাইক ক্যাম্পাস'), findsOneWidget);
      expect(find.text('সাইন ইন করুন'), findsOneWidget);
    },
  );
}
