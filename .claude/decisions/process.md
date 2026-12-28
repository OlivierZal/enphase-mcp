# The repository and its process: the record

The dated record behind the "Always" and "Process" sections of `CLAUDE.md`.

## The connector and its README

A remote MCP server that gives Claude one tool over an Enphase system:
what it does now, read from the local API of its IQ Gateway. It is ONE
Cloudflare Worker: an OAuth 2.1 authorization server
(`@cloudflare/workers-oauth-provider`) in front of one resource, the MCP
endpoint (`@modelcontextprotocol/server`). The gateway answers inside
the home network alone, and the Worker reaches it through a Cloudflare
Tunnel, as a Workers VPC Service (`deployment.md`). Private and
single-tenant: its owner deploys it on their own Cloudflare account, and
one GitHub account may sign in. ESM only, `erasableSyntaxOnly`.

It exists for a Claude widget on an iPhone, which shows what the system
does now. A widget holds no credential and reaches the outside through
one connector, so the gateway is reached through this one. Both choices
are the owner's: the gateway's local API rather than Enphase's cloud
(2026-12-27), and a connector of their own, as `melcloud-mcp` is
(2026-12-28).

**The twin of `melcloud-mcp`.** Written on 2026-12-28 from that
repository at its commit `c1c1756`: its sign-in and its tooling copied
(`sign-in.md`, `tooling.md`), its shell kept in shape, its MELCloud
layer replaced by the reading of a gateway, its records twinned in form.
Where an entry here rests on the sibling's, it says so, and the measure
is to be read there.

The README speaks to the person who DEPLOYS the connector: what it
gives, what it takes, the steps. It never explains how the connector is
built or why (the family's rule, the sibling's record): the reasons are
`CLAUDE.md`'s and `.claude/`'s. Its steps past the install were written
from Cloudflare's documentation and from the sibling's, and were never
run (`deployment.md`).

Its badges are the sibling's two rows. CodeQL's has nothing behind it
yet: its default setup, read as not configured on 2026-12-28, is the
owner's to turn on. The SonarCloud project exists since that day
(`tooling.md`): what its two badges show before a run on `main` has sent
an analysis was not looked at.

**What is kept out of a public repository.** The connector was built on
the owner's system, and the repository is public. The records hold what
a reader needs to weigh a measure: the gateway's firmware, the kind of
layout, the timings. They leave out what describes one home and serves
no reader: how many panels, which battery and what it held, the powers
read, the gateway's address.

## Process

Public repository, `OlivierZal/enphase-mcp`, created by its owner on
2026-12-28, with the family's process: Conventional Commits PR titles
(the squash commit IS the title), suites green before push, review
before merge, docs updated in the same pull request.

The repository's settings are not the siblings' yet. Read on 2026-12-28,
they were GitHub's defaults: the three ways to merge allowed, no
auto-merge, the head branch kept on merge, no ruleset. Secret scanning
and its push protection were on. The siblings' settings (the sibling's
record lists them: squash alone, the `Protect main` ruleset and its
seven required checks, CodeQL's default setup, Copilot's review) are the
owner's to apply. The three secrets `tooling.md` names came first, set
by the owner that day; read again after them, the settings above had
not moved. Until they do, nothing but the rule keeps a push from `main`,
or a merge from being something other than a squash.

**No version is cut, and `0.1.0` is a constant.** The sibling's reasons
hold here whole (its record, 2026-12-23): what leaves this repository is
a deployment, a client pins nothing, and `SECURITY.md` supports the head
of `main` alone.
