# Buddy Sandboxes

Web console for running sandboxes, tasks, agents, and threads. Sign in with an API token. The token is exchanged for a browser session on the server and is not stored in the browser.

## Develop

```sh
cp .env.example .env.local
```

Set `BUDDY_API_URL` to the API origin and `SESSION_PASSWORD` to at least 32 random characters. Neither value belongs in git.

```sh
bun install --frozen-lockfile
bun run dev
```

## Checks

```sh
bun test
bun run typecheck
bun run lint
bun run format:check
```

Pull requests run these checks in GitHub Actions. Amplify preview setup is in `docs/deployment.md`.
