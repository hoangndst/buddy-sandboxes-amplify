# Console capabilities

The console calls the Buddy API. This list is what an operator can do in the app today.

| Area        | API                                                                                                   | In the console                                                                         |
| ----------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Sign in     | `POST /api/v1/auth/sessions`, GitHub transaction and handoff                                          | Token form and Login with GitHub. A new GitHub account waits on the provisioning page. |
| Session     | `GET /api/v1/auth/whoami`, `DELETE /api/v1/auth/sessions/current`                                     | Sidebar identity and sign out.                                                         |
| Namespace   | `GET` and `POST /api/v1/namespaces`, provisioning poll, `X-Buddy-Namespace`                           | Switcher in the sidebar, including create. Membership table under Namespace settings.  |
| Sandboxes   | `GET` and `POST /api/v1/sandboxes`, get, delete, suspend, resume, logs                                | List, create, detail, suspend, resume, delete, log tail.                               |
| Tasks       | `GET` and `POST /api/v1/tasks`, get, cancel, executions                                               | List, create, detail, cancel, attempt table.                                           |
| Threads     | `GET` and `POST /api/v1/threads`, get, patch, delete. A turn is `POST /api/v1/tasks` with `threadId`. | List, create, conversation, send the next message, archive, delete.                    |
| Agents      | `GET` and `POST /api/v1/agents`                                                                       | List and create.                                                                       |
| Credentials | `GET /api/v1/credentials`, put and delete by service, git credentials                                 | List, save, delete.                                                                    |
| Tokens      | `GET` and `DELETE /api/v1/auth/tokens`                                                                | List and revoke.                                                                       |
| Admin       | `GET /api/v1/admin/users`, settings, harnesses                                                        | Read-only tables for an admin.                                                         |

Not in the console yet: sandbox terminal, sessions, file upload and download, execution logs, namespace members and invitations, and admin writes. The comparison of two agents on one task is not built yet. Scores are not invented.

Sandbox detail shows the runtime class when the API returns one. It does not claim an isolation mode that payload omitted. Network limits are sent on create and are not repeated as a status on the detail page yet.
