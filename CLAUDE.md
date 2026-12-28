# CLAUDE.md

A remote MCP server that gives Claude one tool over an Enphase system:
what it does now, read from the local API of its IQ Gateway. It is one
Cloudflare Worker: an OAuth 2.1 server in front of one resource, the MCP
endpoint. The gateway answers inside the home network alone, and the
Worker reaches it through a Cloudflare Tunnel, as a Workers VPC Service.
Private and for one person: its owner deploys it on their own account, and
one GitHub account may sign in. It exists for a Claude widget, which holds
no credential.

It is the twin of `melcloud-mcp`. The sign-in is that repository's, file
for file: a change to it is made there first.

ESM only, `erasableSyntaxOnly`.

**Nothing is deployed yet**, and no build is connected to the repository
(2026-12-28): a merge to `main` publishes nothing. `deployment.md` says
what the first deployment has to verify.

## Commands

Run the full suite before any push. Read the exit codes: never judge a
check through `tail` or `grep`.

- `npm run typecheck`: writes `worker-configuration.d.ts` first, which the
  typed lint reads. In a fresh tree, run it before the lint.
- `npm run lint`, `npm run lint:fix`
- `npm run format`, `npm run format:fix`: Prettier, which ESLint does not
  cover.
- `npm test`: both suites, on Node and inside workerd.
- `npm run test:coverage`: the Node suite, 100 % on the four axes.
- `npm run dev`: a local Worker, with its own environment and a local
  store. The gateway it reads is the real one.
- `npm run deploy -- --dry-run --outdir <dir>`: the production bundle,
  deployed nowhere.
- One suite: `npx vitest run --project unit tests/unit/live-status.test.ts`.

`npm run deploy` publishes to the owner's account. Never run it without
their go.

The scripts name the compiler by its path,
`node ./node_modules/@typescript/native/bin/tsc`. Never shorten it to
`tsc`: two installed packages declare that bin, and the path says which
one is meant.

## Always

- The gateway's token exists as a Worker secret and nowhere else: not in
  a store, a log, a fixture or an answer. Its payload names the owner's
  Enphase account: only its end date is read.
- The connector reads. It sends the gateway nothing but a `GET`, and
  switches nothing on it, its live stream included.
- A log line is a failure: what the caller was told, and what was thrown
  under it. A read that worked leaves no line. Never log a request: its
  header is the token.
- An investigation against a real gateway reads, prints no serial number
  and no account name, and is never a test. A fixture is made up: what a
  real gateway answered stays on its owner's machine.
- State no fact about a gateway, Cloudflare or a Claude client without
  what it rests on: a dated measurement, their documentation, or "not
  verified".
- README.md speaks to the person who deploys the connector: what it gives,
  what it takes, the steps. How it is built, and why, goes under
  `.claude/`; the workflow, in CONTRIBUTING.md.
- No version is cut: `0.1.0` is a constant.

## Process

- `main` takes pull requests only, squashed. The title is the commit that
  lands, so it follows Conventional Commits.
- A change updates its companion docs in the same pull request: README.md,
  CONTRIBUTING.md, SECURITY.md and the doctrine files below.
- After a push, follow the pipelines to their end and act on the result:
  rerun an infrastructure failure, fix a real one.
- Every review thread, Copilot's or a person's, ends resolved: a code
  change when the point holds, a reasoned reply when it does not. Check a
  claim against its source before acting on it either way.
- Merge by hand, on the final head, once every check is green, Sonar
  shows no open issue and no duplicated line, on the new code and on the
  whole project alike, and every thread is settled. Never arm auto-merge
  on an authored pull request: only the Dependabot lane does.
- A rule about lint, tsconfig or the shared workflows changes in
  `@olivierzal/configs` and arrives here as a reviewed pin bump.

## Where the rest lives

`.claude/rules/` holds the rules of one area each. A file there loads by
itself when a file its `paths` name is read. Read it yourself before
planning or reviewing a change in its area.

- `gateway.md`: what is read of the gateway, and how a read fails.
- `tools.md`: the tool, its answer, its hints.
- `sign-in.md`: who gets in, and the consent page.
- `deployment.md`: `wrangler.jsonc`, the tunnel, secrets, logs, limits.
- `tests.md`: the two suites and their stand-in for the gateway.
- `tooling.md`: the generated types, the overlays, the workflows.

`.claude/decisions/` is the dated record behind them, under the same
names, with `process.md` for this file. Nothing loads it: read the entry
before questioning or changing the rule it stands behind.

A change to a rule edits its line in `.claude/rules/` and adds its dated
entry to the record, in the same pull request. This file keeps what every
session needs, under 200 lines.
