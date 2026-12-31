# Tooling and workflows: the record

The dated record behind `.claude/rules/tooling.md`. A rule says what holds
now; an entry here says what was measured, and what was refused, on its
day. When the two disagree, the rule is right and this file is history.

## The sibling's tooling

The tooling was taken from `melcloud-mcp` at its commit `c1c1756`
(2026-12-28). Its record holds the reasons, each measured there: the
generated types left uncommitted and written by `prepare`, by
`typecheck` and by `pretest`; the compiler named by its path; the second
TypeScript program over the declaration files; no reference site.

Identical files, compared that day: `tsconfig.json`,
`tsconfig.declarations.json`, `src/main-module.d.ts`,
`tests/types/main-module.ts`, `.npmrc`, `.nvmrc`, `.gitignore`,
`.github/dependabot.yml`, `.github/zizmor.yml` and the eight workflows.
The manifest keeps the sibling's scripts, development dependencies and
engines.

`.nvmrc` moved from 22.23.0 to 26 on 2026-12-31, here as in the sibling: it
is the Node to develop on, decided in configs, whose record on
dependencies has the reasons. Measured here that day: the full suite is
green on 26.15.1, and the bundle of `npm run deploy -- --dry-run` is the
same to the byte on 22.24.0 and on 26.15.1.

## The owner's folder

`.gitignore` took an entry of its own on 2026-12-31, `/local/`, and
`eslint.config.ts` the same folder in its `ignores`. It is where what
`CLAUDE.md` keeps on the owner's machine lives: an investigation against
a real gateway, what it signs in with and what it was answered. The entry
is about Enphase, so it was made here and not in the sibling first.

Measured that day on Node 22.24.0, with three made-up files in `local/`:
a module that fails the lint, the formatter and the compiler, a `.env`
and a token file. `git status` shows nothing of the folder, and
`git check-ignore -v` names the entry for each of the three. `typecheck`,
`lint`, `format`, `test` and `test:coverage` pass. Without the two
entries, ESLint refuses the module (its project service does not find
it) and prettier reports it. Prettier needs no entry of its own: it skips
what `.gitignore` names. The compiler needs none: `tsconfig.json`
includes by name, and `local/` is not among the names.

## Commands

The sibling's, one for one: `CLAUDE.md` lists them. What they do differs
in three places.

- `npm test` and `npm run test:coverage` sign in nowhere and read no
  gateway, because the worker suite turns the plugin's remote bindings
  off (`tests.md`).
- `npm run dev` does both: the gateway a local Worker reads is the real
  one (`deployment.md`).
- `npm run deploy` is the only way a deployment is made. No build is
  connected to the repository (2026-12-28): a merge to `main` deploys
  nothing.

The family's scripts apply as they are, and pass (2026-12-28):
`bash node_modules/@olivierzal/configs/scripts/check-lock.sh`,
`…/check-declarations.sh` and `…/check-pins.sh`.

## Tooling boundary (@olivierzal/configs)

The family's `library` preset, prettier config, `tsconfig/library` base
and `coverageDefaults`, at the sibling's exact pin (11.0.0). The
overlays are the sibling's, less one, and the `ignores` are the
sibling's, plus one. Re-count this ledger whenever `eslint.config.ts`
changes.

- `ignores`: the sibling's three, read again in its `eslint.config.ts`
  on 2026-12-31 (wrangler's state, the coverage report, the generated
  types), and the owner's `local/` (above).
- `entryPointFiles: ['src/index.ts']`: the runtime loads it by its path.
- Two `wireNamingEntries` on four `wireNamingFiles`: the Worker's
  environment names (UPPER_SNAKE, as wrangler and the OAuth provider
  spell them), and the snake_case names of someone else's vocabulary:
  the OAuth and RFC 9728 parameters, and the gateway's own names for
  what it measures (`agg_p_mw`, `enc_agg_energy`, `last_update`). The
  sibling's third entry, which enumerates MELCloud's names, has no twin:
  the gateway's are snake_case, which the second entry already takes.
  The fourth file is `src/enphase/live-status.ts`, the one module that
  writes the gateway's names.
- `import-x/core-modules: ['cloudflare:workers']`: a module of the
  runtime, with no path on disk, which is what the setting is for.
- `import-x/no-default-export` off on `src/index.ts`: a Worker is its
  module's default export.
- `no-console` with `allow: ['error']` on `src/logger.ts`: `console` is
  the runtime's only log sink, bound in that one module.
- `package-json/require-types` off on the manifest: a Worker is deployed,
  never imported.

The manifest is named `@olivierzal/enphase-mcp` because the preset's
fixer scopes a private manifest; the Worker's own name is wrangler's
(`enphase-mcp`).

**Dependencies.** Three runtime dependencies, at the sibling's exact
pins: the OAuth provider, the MCP server and zod. The sibling's fourth,
its MELCloud client, has no twin: the gateway is read with `fetch` and a
schema. The lock is the sibling's, less that client and the seven
packages it alone brought. Compared entry by entry on 2026-12-28, the
584 packages it locks are the sibling's, each at the same version,
address and digest: no version was chosen here. It passes
`check-lock.sh` (none without a digest, three prereleases, none chosen
by a range).

**The first update (2026-12-28).** Dependabot ran for the first time on
the day `main` got its code, and its pull request #2 moved four pins at
once: the OAuth provider from 1.4.2 to 1.5.0, the MCP server from 2.5.0
to 2.6.0, `@cloudflare/vitest-plugin` from 1.11.3 to 1.13.1 and wrangler
from 4.173.1 to 4.176.1. The sibling had taken the same four earlier
that day (its commit `a911e41`). Compared again entry by entry with
that commit, the 584 packages locked here are still the sibling's, each
at the same version, address and digest; the sibling locks eight more,
its client and the seven that client alone brings. What the records had
measured on the former pins was read again on the new ones:
`deployment.md` for wrangler, `tests.md` for the plugin.

**Built without the family's registry.** The machine this was written on
could not read GitHub Packages. `@olivierzal/configs` 11.0.0 was built
there from its repository at that tag and installed from the tarball,
the lock left as the sibling's: it names the registry's address and
digest, not that tarball. So the first install from the registry itself
was the CI's, and it passed (2026-12-28): the first run of `ci / Check`
found no cache to restore and installed the tree with the token GitHub
gives the workflow, under `packages: read`.

## Workflows and secrets

The eight workflow files are the sibling's stubs over the family's
reusables, pinned as they are there: `ci`, `dependency-review`,
`pr-title`, `zizmor`, the three Claude workflows and the `dependabot`
lane. `sonar-project.properties` names the project
`OlivierZal_enphase-mcp`, with the Worker's shell in
`sonar.coverage.exclusions` for the reason `vitest.config.ts` leaves it
out of `coverage.include`.

Three things hang on the owner. Pull request #1 opened without them and
its first run showed what each costs; the owner set them the same day
(2026-12-28), and the same commit was run again.

- `SONAR_TOKEN` and the SonarCloud project. By the family's design, read
  in `reusable-ci.yml` at 11.0.0, the properties file and the token hold
  together: with the file and no token, `ci / Sonar` failed. With both,
  the scan of `ci / Test (Node 22)` went and the gate held on the pull
  request: `new_violations=0`, `new_duplicated_lines_density=0.0`,
  `new_coverage=100.0`, `new_security_hotspots_reviewed=100.0`. The
  analysis SonarCloud runs by itself on an imported project answered
  neutral on `main`, a README alone that day, and was cancelled eighteen
  seconds in on the pull request.
- `CLAUDE_CODE_OAUTH_TOKEN`, for the three Claude workflows. Without it
  `review / Review` failed; with it the review ran, and found nothing.
- `MY_GITHUB_PERSONAL_TOKEN`, the Dependabot secret
  `.github/dependabot.yml` names: without it, its npm updates cannot
  resolve the tree (the sibling's record). It was seen at work the same
  day: the log of Dependabot's first npm run shows `@olivierzal/configs`
  asked of GitHub Packages with a token and answered (15:07 UTC), and
  that run opened pull request #2.

## The Dependabot lane

**Its first merge waited for nothing (2026-12-28).** The family's lane
arms auto-merge on every Dependabot pull request that is not a major
update (`dependabot.yml` at 11.0.0: `gh pr merge --auto --squash`).
`main` required no check yet, and the merge came at once: opened at
15:07:30 UTC, pull request #2 was merged twenty seconds later, before
`zizmor / Zizmor` and every job of `ci` had ended. They all passed, the
last at 15:08:31. The sibling shows the lane as it is meant: there the
same update, earlier that day, was merged six seconds after the last of
its seven required checks ended (its pull request #27). The owner
applied the sibling's ruleset here ten minutes after the merge
(`process.md`).

**None of the workflows ran on `main` for that merge.** The lane merges
with the token GitHub gives the workflow, and a push made with it starts
no workflow: that is what the nightly run of `ci.yml` is for (the note
in the stub). The whole suite was run by hand on that head the same day,
and passed.

**One alert is open.** The same day Dependabot tried a security update
of `katex` and could not make it. The advisory (GHSA-238p-pmpm-9mq7,
low) is fixed in 0.18.2, and `micromark-extension-math` 3.1.0, its
latest release, holds `katex` at 0.16. `@eslint/markdown` brings it,
under the family's configs: a development dependency, in no deployment.
The sibling locks the same package under the same constraint. No release
lifts it yet (2026-12-28): the alert is the owner's to settle.

## Not verified yet

- The lane waiting for the required checks on this repository. It is
  seen on the sibling: the next Dependabot pull request shows it here.
- The SonarCloud project's own settings, its automatic analysis among
  them: they were not read. What is known is above, as GitHub shows it.
