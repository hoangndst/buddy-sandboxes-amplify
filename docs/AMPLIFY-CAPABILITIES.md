# Amplify

This console is hosted on Amplify Gen 3, Basic plan. The Buddy API stays the system of record. Amplify serves the Next.js app, builds pull requests, and stores server secrets.

## In use

- Next.js hosting through the Amplify Next adapter. Install is `bun install --frozen-lockfile`. Output is `.amplify`.
- `production` tracks `main` and deploys on push. `preview` builds pull requests and does not deploy on push.
- Fork pull requests are not built.
- `BUDDY_API_URL` and `SESSION_PASSWORD` are secrets on each environment. They are not `NEXT_PUBLIC_*` values.
- GitHub is connected. Actions runs checks. Amplify publishes the site.
- The default firewall stays on.

## Lab storage (local first)

- `lab_records` in Amplify Postgres holds Public Explorer, Arena, Evidence, and Security Lab snapshots.
- Anonymous visitors may select public rows. Writes use service_role on the Next server after a Buddy session check.
- Amplify email sign-in is not used as a second login. Buddy remains the account system.
- Cloud database is not created until an explicit yes. Local `aws amplifygen3 local` applies migrations for development.

## Available, and not enabled

- Amplify sign-in as the console login. The console already exchanges a Buddy API token, or a GitHub handoff, for an encrypted session. A second account system would not replace that.
- A custom domain. Buying a domain is a separate charge.
- A VPC attachment. This app calls the Buddy API over HTTPS. It does not sit inside a private network.
- Paid logging, extra storage, and plan upgrades.

Backend model usage and the Buddy API host are not Amplify charges.
