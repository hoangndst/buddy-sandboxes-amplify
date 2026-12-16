# Deployment

A pull request from this repo gets an Amplify preview URL on the pull request. GitHub Actions runs the checks. Amplify publishes the site.

`main` is production. Changes go through a pull request. Amplify builds that pull request on `preview` and comments the URL. Closing or merging the pull request removes the URL.

Production push deploys are off until you approve them. Until then, merging to `main` only updates git.

Fork pull requests are not built. A fork would run with this app's environment role.

## Checks

On pull requests and on pushes to `main`, Actions runs:

- `bun install --frozen-lockfile`
- Prettier, ESLint, TypeScript, and `bun run test`
- `bun audit`
- gitleaks on the git history
- `bun run build`, then Playwright on desktop and a phone width, with an axe check on `/login`

Amplify `preview` builds pull requests only. Push deploys on `preview` are off, so a pull request commit is built once. `production` does not build pull requests. It also does not build pushes to `main` until you turn that on.

## Secrets

Set `BUDDY_API_URL` and `SESSION_PASSWORD` on each environment:

```sh
printf %s "$BUDDY_API_URL" | aws amplifygen3 var set BUDDY_API_URL --secret --env preview
printf %s "$SESSION_PASSWORD" | aws amplifygen3 var set SESSION_PASSWORD --secret --env preview
```

Repeat both with `--env production` and the production values. Do not name them `NEXT_PUBLIC_*`. Do not commit them. Do not put them in the Actions workflow.

Use a different API origin and session password on `preview`. A public preview should not call the production API.

If `BUDDY_API_URL` is missing, the server throws `BUDDY_API_URL is required`. The code has no default origin.

## Connect the repo

After `aws amplifygen3 create` has created the app:

```sh
aws amplifygen3 app edit --git . --git-branch main

aws amplifygen3 env edit \
  --env preview \
  --deploy-on-pull-request enable \
  --deploy-on-push disable \
  --deploy-on-fork-pull-request disable
```

When you want a merge to `main` to deploy production:

```sh
aws amplifygen3 env edit \
  --env production \
  --deploy-on-push enable \
  --deploy-on-pull-request disable \
  --deploy-on-fork-pull-request disable
```

Check with `aws amplifygen3 app get`, `aws amplifygen3 env get --env preview`, and `aws amplifygen3 env get --env production`.

## Protect `main`

Require a pull request, the `quality`, `secrets`, and `build` checks, and resolved review threads. After the first preview, also require `Amplify Gen 3: buddy-sandboxes (preview)`. Block force pushes and deletion of `main`. Use squash merges.

## Rollback

`aws amplifygen3 deployment list --env preview` or `--env production`. Ask before promoting an older deployment or rolling production back. Rolling the site back leaves git where it is.

## Spend

Basic plan. One app. Amplify builds `preview` when a pull request opens or gets a new commit. Actions does not upload a second copy of the site. Fork previews are off. A branch with no pull request is not built. A custom Web ACL needs a paid plan, so this app keeps the managed firewall.

## Check a preview

Open the URL from the pull request comment. `/login` should render. The theme menu should switch light and dark. A bad token should show an error. At phone width the sign-in button should still be visible.
