---
paths:
  - 'src/enphase/**'
  - 'tests/gateway.ts'
  - 'tests/unit/{gateway,live-status,token}.test.ts'
---

# Reading the gateway

The record is `.claude/decisions/gateway.md`. Every fact below was
measured on one gateway, on its day: the record says which, and lists what
is not verified yet.

## What is read

- One address, `/ivp/livedata/status`, with a `GET`: it holds the four
  powers, the battery's charge and the energy it holds. Nothing else is
  asked of the gateway.
- Never write to the gateway, and never switch its live stream. The
  figures are fresh without it, and the one time it was switched off, the
  battery discharged in bursts nobody explained.
- The gateway counts every power toward the home, in milliwatts: the
  grid's is positive when the home imports, the battery's when the battery
  gives. An answer tells each direction apart, in whole watts.
- What the home uses is the gateway's own figure, which it computes from
  the three others. It can be wrong for a moment, and is told as read.
- No daily total: the counters the gateway keeps for a day read wrong.

## Fresh or nothing

- Read twice, a second apart, and answer the second read only when its
  stamp (`last_update`) is no longer the first's. Read again, three times
  at most, then say that the figures stand still.
- A stamp is held against a stamp, never against a clock: the gateway's
  runs apart from every other.
- A stamp that moved says the gateway is renewing its figures, not that
  each of them changed.

## Failures

- A read fails in five ways and no other (`failures.ts`): out of reach,
  too slow, figures that stand still, a token refused, an answer that
  cannot be read. Each has one text, written for whoever relays it.
- The first three say that nothing is gone. The refused token names who
  can act, and on what.
- An answer that cannot be read is named by its address, then by its
  status or by the fields that were missed. Never by a value.
- A request the call's signal ended is told apart from one that failed on
  its way.
- The five are named again where they are read first: in the server's
  `instructions` (`tools.md`) and in the README. A way added to
  `failures.ts` is added to both.

## The token

- It is read for its end date alone, to tell how many days are left. Its
  signature is not checked: the gateway is the judge of a token.
- A token that does not say when it ends reads `null`, and the read goes
  on.
