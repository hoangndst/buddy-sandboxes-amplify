# Amplify cost

The target is no additional Amplify charge. The app stays on the Basic plan.

A merge to `main` deploys production. A pull request deploys one preview. Fork previews stay off so a fork does not spend a build.

Do not add a domain, a second database, Amplify sign-in, a VPC, or a paid log store without an explicit decision. Those are the changes that add cost.

The Buddy API and any model the agent calls are billed outside Amplify. This file does not cover them.

If preview builds start to crowd the free quota, stop optional previews before touching production.
