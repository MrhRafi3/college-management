# PostgreSQL 17 Backup & Recovery Runbook (RELY-01)

## Backup (Custom Format, Compressed)
```bash
/opt/homebrew/opt/postgresql@17/bin/pg_dump -U postgres -Fc -d saic_campus_prod -f saic_campus_$(date +%Y%m%d_%H%M%S).dump
```

## Integrity Verification
```bash
/opt/homebrew/opt/postgresql@17/bin/pg_restore --list saic_campus_<timestamp>.dump | head -n 20
```

## Isolated Restore Verification
```bash
/opt/homebrew/opt/postgresql@17/bin/createdb -U postgres saic_campus_restore_drill
/opt/homebrew/opt/postgresql@17/bin/pg_restore -U postgres -d saic_campus_restore_drill --no-owner --no-privileges saic_campus_<timestamp>.dump
```
Verify row counts in `programs`, `departments`, `roles`, and `_prisma_migrations` match source, then drop the drill database.
