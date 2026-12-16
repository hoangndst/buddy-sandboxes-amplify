# Buddy Sandboxes

Buddy Sandboxes is a web console for operating sandboxes, tasks, agents, and
threads. It also provides views for executions, credentials, namespaces, and
account settings.

The console sends API requests through its server. Set `BUDDY_API_URL` to the
Buddy API origin. Users can sign in with GitHub or an API token. The server
exchanges the credential for a session and keeps the API token out of browser
storage.

## Run locally

You need Bun and access to a Buddy API instance.

Copy the example environment file and set the API origin and session password:

```sh
cp .env.example .env.local
```

Set `BUDDY_API_URL` to the API origin. Set `SESSION_PASSWORD` to a random value
with at least 32 characters. Keep both values out of git. The session password
encrypts the browser session cookie; changing it invalidates existing sessions.

Install dependencies and start the development server:

```sh
bun install --frozen-lockfile
bun run dev
```

Open the local URL printed by Next.js. The login page accepts a GitHub sign-in
or a Buddy API token.

## Checks

Run the checks before opening a pull request:

```sh
bun test
bun run typecheck
bun run lint
bun run format:check
```

Pull requests also run the repository's GitHub Actions checks. See
[`docs/deployment.md`](docs/deployment.md) for Amplify preview and production
setup.
