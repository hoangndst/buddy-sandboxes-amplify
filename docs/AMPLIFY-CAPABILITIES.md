# Amplify

This console is hosted on Amplify Gen 3, Basic plan. The Buddy API stays the system of record. Amplify serves the Next.js app, builds pull requests, and stores server secrets.

## In use

- Next.js hosting through the Amplify Next adapter. Install is `bun install --frozen-lockfile`. Output is `.amplify`.
- `production` tracks `main` and deploys on push. `preview` builds pull requests and does not deploy on push.
- Fork pull requests are not built.
- `BUDDY_API_URL` and `SESSION_PASSWORD` are secrets on each environment. They are not `NEXT_PUBLIC_*` values.
- GitHub is connected. Actions runs checks. Amplify publishes the site.
- The default firewall stays on.

## Available, and not enabled

- Amplify sign-in and its database. The console already exchanges a Buddy API token, or a GitHub handoff, for an encrypted session. A second account system would not replace that.
- A custom domain. Buying a domain is a separate charge.
- A VPC attachment. This app calls the Buddy API over HTTPS. It does not sit inside a private network.
- Paid logging, extra storage, and plan upgrades.

Backend model usage and the Buddy API host are not Amplify charges.
