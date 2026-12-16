# Database migrations

The application database uses AWS Amplify Gen 3's PostgreSQL backend. The
ordered SQL files in the root `migrations/` directory are the schema source of
truth and the only files Amplify executes. Amplify records applied filenames
and checksums per environment.

## Create a migration

Create the timestamped file with Amplify, then write and review its SQL:

```bash
aws amplifygen3 local migration create --description "add marketplace field"
```

The CLI creates a timestamped SQL file containing a comment. Add the migration
SQL to that file before running the local stack or applying migrations. Keep
each migration focused and include the grants, row level security policies,
indexes, constraints, functions, and triggers needed by the change. Never edit,
remove, or rename a migration after an environment has applied it. Make later
changes in a new migration.

## Local workflow

```bash
bun run db:check
aws amplifygen3 local run
```

`local run` applies pending migrations. While the local backend is running,
these commands check database lint, regenerate the committed Data API types,
and run the database lifecycle and authorization integration assertions:

```bash
bun run db:lint
bun run db:types
bun run db:types:check
bun run db:integration
bun run db:public-api-check
```

`db:types` writes generated types to `lib/amplify/database.types.ts` using the
Amplify CLI. The check command compares fresh local generation with that file.
Keep user input validation in Zod schemas under `lib/marketplace/`; those
schemas explicitly allow only fields the caller may write. Server-owned
identity, namespace, status, slug, revision, and audit fields are set in
server-side logic or database functions.

`bun run db:reset` asks before deleting local database objects, local users,
and migration history, then replays migration files. Use it only when local
data may be discarded. It does not affect cloud environments.

## CI and deployment

CI validates migration filenames and contents, starts a clean local Amplify
backend, checks database lint and generated types, and exercises migration
authorization and lifecycle behavior, including anonymous catalog and version
history reads. CI does not connect to a cloud database.

Amplify deploys apply pending root `migrations/*.sql` files to the selected
environment. Preview and production keep separate migration histories. Review
the preview deployment and its database behavior before promoting changes.
