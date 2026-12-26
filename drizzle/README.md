# Faro — Database Migrations (`drizzle/`)

Drizzle Kit SQL migrations and snapshots are stored in this directory.

## Workflow

```bash
# Generate a migration after changing src/db/schema.ts
npm run db:generate

# Apply pending migrations to DATABASE_URL
npm run db:migrate

# View current database state
npm run db:studio
```

## Conventions

- Review and commit generated SQL migrations with the schema changes.
- Test migrations against a staging database before production.
- Use `db:push` only for local development; production changes must use reviewed migrations.
