# Who gets in: the record

The dated record behind `.claude/rules/sign-in.md`. A rule says what holds
now; an entry here says what was measured, and what was refused, on its
day. When the two disagree, the rule is right and this file is history.

**The sibling's sign-in, copied (2026-12-28).** The sign-in was not
written here. It is `melcloud-mcp`'s, taken at its commit `c1c1756`:
`src/auth-handler.ts`, `src/props.ts` and the two Node suites that hold
them (`tests/unit/github.test.ts`, `tests/unit/props.test.ts`) byte for
byte, compared that day; `src/github.ts` but for one line, the name it
gives GitHub as its `User-Agent`; `src/consent.html` but for one line,
its question. What it decides was decided there, with its reasons and
what was measured for each: one GitHub account, named by its numeric id,
checked before a grant is stored and again at every request; no scope,
PKCE, a token kept nowhere; consent asked every time; everything a
client says of itself escaped. The record to read is that repository's
`.claude/decisions/sign-in.md`: restated here, it would age apart from
its source.

**What was verified here.** The worker suite runs the sign-in end to end
inside workerd, on this Worker, in the sibling's own cases: a request
with no token challenged, the discovery documents, the allowed account
let in and served its tool, another account turned away with no grant
stored, the grants stored under the account let in, GitHub out of order
told to the client, consent asked again in the same browser, a consent
posted with no form refused, a refused consent sent back to the client.
None of it was seen on a deployed host (`deployment.md`).

**Two copies, held together by a rule.** No check compares the two
repositories: a change made to one alone parts them, which is why the
rule sends a change there first. The owner raised a package the two
would share (`mcp-core`, 2026-12-28). Nothing is decided. Until it is,
the copies stay identical, which is also what would let a package be cut
from them as they stand.
