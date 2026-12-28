# Tests: the record

The dated record behind `.claude/rules/tests.md`. A rule says what holds
now; an entry here says what was measured, and what was refused, on its
day. When the two disagree, the rule is right and this file is history.

Two vitest projects (`vitest.config.ts`), the sibling's two: 49 tests on
Node and 19 inside workerd (2026-12-28).

- `unit` runs on Node and holds the family's 100 % bar over
  `src/enphase/**`, `src/github.ts` and `src/props.ts`. The reading of
  the gateway is handed what carries its requests, and the suite hands
  it a stand-in for the gateway at that level (`tests/gateway.ts`): the
  reading that runs is the real one, over answers shaped as a gateway's.
  A mock of the reading would prove nothing of what it does with an
  answer. The stand-in refuses a request whose signal has fired, as
  `fetch` does, and ends a silent one on the signal's own reason. It can
  be out of reach, stay silent, begin an answer whose body never comes,
  refuse the token, answer a page in place of live data, answer live
  data the connector does not read, hold its stamp still or move it
  back, and measure something else at each read. A token that is not the
  suites' is answered `401`, an address that is not the one read `404`.
- `worker` runs inside workerd, the runtime the connector is deployed
  on: the OAuth flow end to end (registration, consent, a stand-in for
  GitHub, the token), then the tool over the same stand-in, and what the
  reading of the token's end date asks of its runtime (`Buffer`). The
  Worker's shell (`index.ts`, `auth-handler.ts`, `mcp.ts`,
  `environment.ts`, `logger.ts`) is covered there by behaviour and is
  outside the coverage bar: the family's v8 coverage does not run inside
  workerd (the sibling's record). Its KV is shared by the tests of a
  file: an assertion on what is stored names its own keys.

The suites' secrets (`tests/secrets.ts`) open nothing: the token is
shaped as a gateway's, signed by nobody, and names an account at
`example.com`. Every figure of the stand-in is made up, its stamps
included. What the real gateway answered is copied nowhere
(`gateway.md`).

**The binding has no local form (2026-12-28).** The gateway's binding is
a VPC Service. With the plugin's `remoteBindings` left on, its default
(`@cloudflare/vitest-plugin` 1.11.3), a run of the worker suite tries to
open a session to Cloudflare for that binding and fails for want of a
sign-in: on, the suite would need the owner's account and would read a
real gateway. Off, the binding is there and its `fetch` throws (`Binding
GATEWAY needs to be run remotely`). The suite answers in its place, with
`vi.spyOn(env.GATEWAY, 'fetch')` handed the stand-in's `fetch`: the
Worker under test then reaches the stand-in, whose requests the suite
asserts. That holds because the Worker names `env.GATEWAY` at each call
and keeps nothing of it. The plugin warns that a VPC Service binding
always reaches the real service, and names what stops the warning:
`"remote": true` on the binding, which `wrangler.jsonc` carries
(`deployment.md`). Both ends were tried again the same day on 1.13.1,
the pin of Dependabot's first update (`tooling.md`): left on, the run
stops for want of a sign-in before a test starts; off, the binding
throws the same message.

**Time is run, not waited for.** The reading waits a second before each
read after its first, three times at most. The Node suite runs those
timers at once (vitest's fake timers), and its clock stands 120 days and
a half before the suites' token ends, so that the days it counts do not
hang on the day it runs. The worker suite runs on real time: its one
call that reads live data to the end takes its second, and it takes the
days left as a number, whatever the day.

**Seen red (2026-12-28).** Seven changes were made to the source one at
a time, each turning tests red, then undone. In the reading of live
data: answering the first read without a second, asking of a stamp that
it grow where it need only differ, one read fewer before giving up, the
two directions of a flow swapped, powers left unrounded. In the reading
of the gateway: a failure that keeps the headers of its request, and one
that names the token. The last two are what holds the rule on logs: a
test prints each kind of failure with all that was thrown under it, as
deep as it goes (`inspect` of `node:util`), and looks for the token.

## Not verified yet

- What the real binding throws. The suite's failures are thrown by the
  stand-in: a deployment's log line may hold what the suite never saw
  (`deployment.md`).
- An independent review. The sibling's record shows what six of them
  found there; this suite has had none.
