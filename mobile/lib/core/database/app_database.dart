import 'package:drift/drift.dart';
import 'package:drift_flutter/drift_flutter.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

part 'app_database.g.dart';

/// Non-credential metadata/cache table only (SRS §6.2: zero passwords or auth tokens in Drift).
class CacheEntries extends Table {
  TextColumn get cacheKey => text()();
  TextColumn get payloadJson => text()();
  DateTimeColumn get cachedAtUtc => dateTime()();

  @override
  Set<Column<Object>> get primaryKey => {cacheKey};
}

@DriftDatabase(tables: [CacheEntries])
class AppDatabase extends _$AppDatabase {
  AppDatabase([QueryExecutor? executor])
    : super(executor ?? driftDatabase(name: 'saic_campus_cache'));

  @override
  int get schemaVersion => 1;

  Future<void> upsertCacheEntry({
    required String cacheKey,
    required String payloadJson,
    required DateTime cachedAtUtc,
  }) async {
    await into(cacheEntries).insertOnConflictUpdate(
      CacheEntriesCompanion.insert(
        cacheKey: cacheKey,
        payloadJson: payloadJson,
        cachedAtUtc: cachedAtUtc.toUtc(),
      ),
    );
  }

  Future<CacheEntry?> readCacheEntry(String cacheKey) {
    return (select(
      cacheEntries,
    )..where((tbl) => tbl.cacheKey.equals(cacheKey))).getSingleOrNull();
  }
}

final appDatabaseProvider = Provider<AppDatabase>((ref) {
  final db = AppDatabase();
  ref.onDispose(db.close);
  return db;
});
