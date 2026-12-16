# Console capabilities

The console calls the Buddy API. This list is what an operator can do in the app today.

| Area        | API                                                                                                   | In the console                                                                         |
| ----------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Sign in     | `POST /api/v1/auth/sessions`, GitHub transaction and handoff                                          | Token form and Login with GitHub. A new GitHub account waits on the provisioning page. |
| Session     | `GET /api/v1/auth/whoami`, `DELETE /api/v1/auth/sessions/current`                                     | Sidebar identity and sign out.                                                         |
| Namespace   | `GET` and `POST /api/v1/namespaces`, provisioning poll, `X-Buddy-Namespace`                           | Switcher in the sidebar, including create. Membership table under Namespace settings.  |
| Sandboxes   | `GET` and `POST /api/v1/sandboxes`, get, delete, suspend, resume, logs, files, sessions, terminal     | List, create, detail, files, sessions, terminal, suspend, resume, delete, log tail.    |
| Tasks       | `GET` and `POST /api/v1/tasks`, get, cancel, executions                                               | List, create, detail, cancel, attempt table, publish to Explorer.                      |
| Threads     | `GET` and `POST /api/v1/threads`, get, patch, delete. A turn is `POST /api/v1/tasks` with `threadId`. | List, create, conversation, send the next message, archive, delete.                    |
| Agents      | `GET` and `POST /api/v1/agents`                                                                       | List, create, detail, edit, delete.                                                    |
| Credentials | `GET /api/v1/credentials`, put and delete by service, git credentials                                 | List, save, delete.                                                                    |
| Tokens      | `GET` and `DELETE /api/v1/auth/tokens`                                                                | List and revoke.                                                                       |
| Admin       | `GET /api/v1/admin/users`, settings, harnesses, resources, audit                                      | Users, resources, runtimes, settings, audit log.                                       |

## Public lab (no console token)

Stored in Amplify Postgres (`lab_records`). Buddy remains the system of record for work. Amplify stores published snapshots. Writes go through the Next server with a Buddy session (service_role). Anonymous visitors only read `is_public` rows.

| Surface         | Path                            | What it shows                                                                                     |
| --------------- | ------------------------------- | ------------------------------------------------------------------------------------------------- |
| Public Explorer | `/explore`, `/explore/[slug]`   | Published task reports anyone can open.                                                           |
| Agent Arena     | `/arena`, `/arena/[slug]`       | Same prompt across multiple Buddy tasks. Real status, diff, tests, time, cost. No invented score. |
| Evidence Studio | `/evidence`, `/evidence/[slug]` | Repo/workspace signals, diff, tests, duration, and what was not recorded.                         |
| Security Lab    | `/security`, `/security/[slug]` | Control matrix: configured, observed, tested, passed, failed, or untested.                        |

Cloud Amplify database is not created until an explicit yes. Local stack holds the schema for development.
