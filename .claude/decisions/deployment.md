# The deployment: the record

The dated record behind `.claude/rules/deployment.md`. A rule says what holds
now; an entry here says what was measured, and what was refused, on its
day. When the two disagree, the rule is right and this file is history.

## Nothing is deployed

The connector has never been deployed (2026-12-28). What stands below
rests on three things, each named where it is used: the sibling's
deployment (`melcloud-mcp`, its own record), Cloudflare's documentation
read on that day, and the pinned wrangler (4.173.1) read or run on a
development machine. The first deployment is where each entry is
verified: the last section says what it has to settle.

**Read again on wrangler 4.176.1 (2026-12-28).** Dependabot moved the
pin the day the connector landed (`tooling.md`). What the entries below
read in 4.173.1 was read again in 4.176.1, and none of it had moved:
the flags of `vpc service create` and `update` that the README writes,
`secret put` and its `--env`, the three keys of the binding in the
configuration's schema, `connectivity:admin` among the scopes
`wrangler login` asks for by default, and an update sent as the whole
configuration, built from the command's flags alone.

## The way to the gateway

**A tunnel and a service.** The gateway answers on the home network
alone, under a certificate it signs itself, and a Worker's `fetch`
reaches public addresses. Cloudflare's Workers VPC carries a Worker's
request through a Cloudflare Tunnel, `cloudflared` run on a machine of
the home network, to one host and port registered as a VPC Service. It
is in beta, "available for free to all Workers plans" while it lasts. By
its documentation: the service decides where a request goes, the host
and the port written in `fetch()` routing nothing, the host being what
the gateway is given as `Host` and as the name of the TLS handshake;
`fetch()` throws when no connection is made; the tunnel runs
`cloudflared` 2025.7.0 or later over QUIC, which takes outbound UDP on
port 7844; and a service exposes its one host, not the network behind
the tunnel. `src/enphase/gateway.ts` writes `https://envoy.local`, the
name a gateway answers to on its own network, and reaches the gateway
through the `GATEWAY` binding alone.

**The certificate is not checked.** The tunnel checks a service's
certificate against the public authorities unless the service says
otherwise, and the gateway's is its own: the service is created with
`--cert-verification-mode disabled`. So between the tunnel's machine and
the gateway, the token travels under an encryption nobody authenticated:
a device of the home network that answered at the gateway's address
would be handed it. Every local reader of a gateway is in that place.
Not tried: giving the service the gateway's certificate as an authority
of its own (`--certificate-authority`, `verify_ca`), which would pin it.
Whether Cloudflare takes a self-signed certificate there, and what a
firmware update does to it, are not known.

**A fixed address.** The service names the gateway by an IPv4 address,
which the deployer reserves in their router. A name was left:
`envoy.local` is answered on the home network by mDNS, and whether
`cloudflared` resolves such a name is not verified. A gateway whose
address changed is told as out of reach, and the service is given the
new one (`wrangler vpc service update`, which takes the whole
configuration again and clears an option left out: read in 4.173.1).

## The configuration

**One value of the file is the deployer's.** The sibling's
`wrangler.jsonc` names nothing of the account it is deployed to:
everything a deployment sets is a secret. This one cannot follow it
whole. Cloudflare binds a VPC Service by its id: the schema of wrangler
4.173.1 gives the binding three keys (`binding`, `service_id`,
`remote`), the id required, and no reference by a name or through a
secret. So the id stands in the file, twice, for the deployment and for
`env.dev`. It is no secret: it names a service of
one account, and binding it takes a role on that account. Until
2026-12-31 the file shipped zeros in its place, which name no service,
and whether the owner's id went to `main` was the owner's call, left
open on 2026-12-28.

**The owner's id is on `main` (2026-12-31).** The owner created their
service that day and made the call: its id is committed, in both places,
and Cloudflare is to build the connector from `main`, as it builds the
sibling (read on the owner's account that day: a build on `main`, by
`npm run deploy`). Left as zeros, nothing builds from `main`: every
deployment is made by hand, from a file that differs from the branch.
Who deploys a copy writes their own id over the owner's, which names a
service of the owner's account and opens nothing in another: one value
to change, as before. The id of the store stays out of the file (the
rule on the store). Connecting the build is the owner's step in the
dashboard, the README's optional section: from then on a merge to `main`
goes live, the Dependabot lane's included.

**Signing in to deploy.** `wrangler login` asks for `connectivity:admin`
among its default scopes (read in the bundle of 4.173.1): a deployer
signed in that way may create the service and bind it, their role on the
account allowing. A token is another matter. The one Cloudflare creates
for Workers Builds carries Account Settings, Workers Scripts, KV, R2 and
Routes, and nothing of the connectivity directory; a deploy by
credentials that may not bind ends on error 10196; and binding takes
`Connectivity Directory Bind` (all three by the documentation). Hence the
README's line on the build's token. Not tried.

**The rest is the sibling's.** `preview_urls: false` beside
`workers_dev: true`, the store with no id, `secrets.required` and its
twin list in `env.dev`, `MCP_RESOURCE` as the deployed address exactly,
the query string redacted in the logs and the traces off by name: each
is the sibling's decision, measured there on its day, and copied with
its compatibility date. Two flags: `nodejs_compat`, for `node:buffer` in
the GitHub sign-in and in the reading of the token's date (held inside
workerd by `tests/worker/runtime.test.ts`), and
`global_fetch_strictly_public`, which the OAuth provider needs to fetch
a client's identity document. The name of the store a first deploy
creates, `enphase-mcp-oauth-kv`, is read off the sibling's, whose two
were named that way by the same wrangler.

**`npm run dev` reads the real gateway.** A VPC Service has no local
form: the binding says `remote`, which is how Cloudflare's documentation
writes one, and a Worker run on a machine then reaches the service
through the deployer's account. So a local Worker needs a deployment's
service, a sign-in to Cloudflare, and the home's gateway behind them.
Not tried. The suites never do: `tests.md`.

## Logs, cost and limits

**Logs keep failures only.** A failed call writes one line: `The gateway
was not read:`, then the failure and what was thrown under it. A read
that worked writes nothing. No line holds the token: a failure is made
of an address, a status and the names of fields (`gateway.md`), which
the suite holds, with all that the stand-in throws under it. What the
real binding throws has not been seen.

**The CPU limit is borrowed.** `limits.cpu_ms` is the sibling's two
seconds, which stand fourteen times above the most its calls were seen
to take (its record, 2026-12-22). Nothing was measured for this
connector, which does less at each call: it reads two short answers,
where the sibling opens two accounts. A limit needs the Workers Paid
plan (the sibling's record), which is why the README asks for it.
Whether a call would hold in the ten milliseconds the free plan allows
is not measured.

**The bundle** is 1.5 MiB, 286 KiB compressed
(`npm run deploy -- --dry-run`, 2026-12-28, on the pins of Dependabot's
first update; 280 KiB on the former ones).

## Not verified yet

What the first deployment has to settle, the owner's:

- Every step of the README from the tunnel on. They are written from
  Cloudflare's documentation and the sibling's steps, and were never run.
- `cloudflared` on a machine of the home reaching the gateway, and which
  machine that is.
- The gateway answering a request made under the name `envoy.local`, from
  the tunnel's machine.
- What a deploy answers to a `service_id` that is not the deployer's: the
  zeros the file shipped until 2026-12-31, the owner's id since.
- A build by Cloudflare binding the service, its token given the
  permission.
- What the binding throws when the tunnel is down, and when the gateway
  is.
- The CPU time of a call and of a sign-in.
- The discovery documents on the deployed host, Claude adding the
  connector, a widget calling the tool. They were verified for the
  sibling, whose sign-in this is, not for this Worker.
- `npm run dev` against a deployment's service.
