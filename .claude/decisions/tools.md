# The tool: the record

The dated record behind `.claude/rules/tools.md`. A rule says what holds
now; an entry here says what was measured, and what was refused, on its
day. When the two disagree, the rule is right and this file is history.

**One tool, no input** (2026-12-28). The connector exists for a widget
that draws one screen: what the panels produce, what the home uses, what
the grid and the battery give or take, how full the battery is. One read
of the gateway holds all of it (`gateway.md`), so one tool answers all of
it, and takes nothing a caller could get wrong. A tool per figure would
cost a widget one call each for figures that belong to the same second.

**Directions, not signs.** The gateway gives the grid and the battery one
signed power each, counted toward the home. A caller would have to know
that convention, and a widget to carry it in its own code, where nothing
checks it. The answer tells each direction apart instead
(`importingWatts`, `exportingWatts`, `chargingWatts`,
`dischargingWatts`), and the one that does not hold reads 0. The two
flows that run one way, the panels' and the home's, read 0 for a power
that runs against them: nothing produces into a panel.

**Whole watts.** The gateway writes milliwatts. Nobody draws them, and a
power told to the milliwatt claims more than a meter knows. The powers
are rounded to the watt; the battery's charge and its energy are told as
the gateway gives them. Each field says its unit, in its name or in its
description, and the instructions say them once for all.

**No time in the answer.** A widget knows when it asked. The one time the
connector could add is the gateway's stamp, on a clock that ran 19 s
ahead when it was read (`gateway.md`): told to a caller, it would be held
against the caller's own.

**How long the token holds rides on every answer.** The gateway's token
ends, and the Worker cannot renew it (`gateway.md`). Nothing warns of it
but the gateway's refusal on the day. So every answer says how many whole
days are left (`gatewayTokenDaysLeft`), where the owner looks: a widget
can say so when few are left. It reads 0 on the last day and past it, and
`null` for a token that carries no date, which is told apart from a token
about to end.

**The answer is an open object, at every level.** A client may check an
answer against the tools it listed before the last deployment, as the
protocol recommends, and a schema closed on its fields then refuses one
that gained a field. The sibling met it (its record, 2026-12-22): a field
added over closed schemas, and Claude Code refused every read within
minutes. Its answers having gone out closed, it has since asked for each
new field by an input. This one is open from its first commit
(`z.looseObject`, for the answer and each of its four groups), so a
figure added later is a new field and no more. The suite holds what a
client lists: `additionalProperties` at the root and in each group, and a
description on each of the nine figures, one added without a word turning
a test red.

**The server says once what it is over.** What a client is told when it
initializes (`instructions`) holds what the tool's description cannot:
what the connector reads, the units, that it changes nothing, and how a
call fails without the system being gone. It names each tool, and the
suite holds that it does. A widget calls the tool itself and reads none
of it.

As first written, its sentence on failures named two of them, a gateway
out of reach and a token to renew, as if they were all: a client was
told nothing of figures that stand still, nor of an answer that cannot
be read. The review of pull request #1 found it (2026-12-28). The
sentence now names the five ways of `failures.ts` and the connector's
own fault, and the README's list, which had four, names the five. No
test holds either list whole: they are prose, and a rule keeps them.

**Both hints are stated.** A tool with no hint is taken to write, to
destroy and not to bear a repeat (the protocol's defaults), and an iPhone
takes from a connector's hints whether a tool reads, writes or destroys,
one with no hint counting as one that destroys (the sibling's record,
2026-12-23, quoting the guide Claude builds a widget from). The tool
says `readOnlyHint`, a widget's refresh being a read and nothing else,
and `openWorldHint`: it reaches a gateway, which is outside the
connector. The two others bear on a tool that writes alone. The suite
holds the set whole, so that a hint nobody named does not pass.

**Twelve seconds.** A widget gives a connector fifteen (the sibling's
record). A call ends its own requests at twelve (`CALL_TIMEOUT_MS`), so
that what the caller gets is the connector's words, not a silence. The
reading itself takes a little over a second when the gateway renews its
figures, and at most four reads and three seconds of waiting when it
does not.

**A failure is an answer.** The tool answers a failure of the gateway as
an error result, in the failure's own text (`gateway.md`), and logs it. A
fault that is not the gateway's is the connector's: its text was written
for nobody, so the caller is told that the connector failed, and the log
holds the rest. The suite holds both, the second with an answer whose
reading throws.

**Not verified yet:** the tool as a Claude client lists it; the answer as
Claude checks it against its schema; a call made by a widget, its hints
read by an iPhone. The worker suite stands for all three inside workerd,
with requests of its own.
