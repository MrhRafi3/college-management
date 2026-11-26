import 'package:drift/native.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:saic_campus/core/database/app_database.dart';

void main() {
  test('Drift AppDatabase excludes credential/token columns and persists UTC cache entries', () async {
    final db = AppDatabase(NativeDatabase.memory());
    addTearDown(db.close);

    const forbiddenIdentifiers = <String>[
      'password',
      'token',
      'accesstoken',
      'refreshtoken',
      'secret',
      'otp',
    ];

    for (final table in db.allTables) {
      final tableName = table.actualTableName.toLowerCase();
      for (final forbidden in forbiddenIdentifiers) {
        expect(tableName.contains(forbidden), isFalse);
      }
      for (final column in table.$columns) {
        final colName = column.$name.toLowerCase();
        for (final forbidden in forbiddenIdentifiers) {
          expect(colName.contains(forbidden), isFalse);
        }
      }
    }

    final nowUtc = DateTime.utc(2026, 11, 26, 12, 0, 0);
    await db.upsertCacheEntry(
      cacheKey: 'health_snapshot',
      payloadJson: '{"status":"ok"}',
      cachedAtUtc: nowUtc,
    );

    final loaded = await db.readCacheEntry('health_snapshot');
    expect(loaded, isNotNull);
    expect(loaded!.payloadJson, '{"status":"ok"}');
    expect(loaded.cachedAtUtc.toUtc(), nowUtc);
  });
}
