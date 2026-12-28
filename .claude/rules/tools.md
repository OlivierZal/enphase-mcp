---
paths:
  - 'src/mcp.ts'
  - 'src/enphase/live-status.ts'
  - 'tests/worker/connector.test.ts'
---

# The tool

The record is `.claude/decisions/tools.md`.

- One tool, `get_live_status`, with no input: what the system does at the
  moment of the call. A widget draws from that one answer.
- Each flow is named by its direction (`importingWatts`,
  `exportingWatts`), and the direction that does not hold reads 0. No
  field has a sign.
- Powers are whole watts. The battery's charge and the energy it holds
  are told as the gateway gives them. Every field says its unit.
- The answer carries no time: the gateway's clock is not to be trusted,
  and a caller knows when it asked.
- `gatewayTokenDaysLeft` rides on every answer: it is how the owner
  learns that the token is about to end, where they look.
- The answer is an open object (`z.looseObject`) at every level, since the
  first deployment: a client may check an answer against the schema it
  listed before the last one. A figure added later is a new field.
- `instructions` holds what no tool's description can say. It names every
  tool, and every way a call fails: the five of the gateway, and the
  connector's own fault.
- The two hints that bear on a read are stated: `readOnlyHint` and
  `openWorldHint`. A tool with no hint is taken to write.
- A call ends within twelve seconds: a widget gives a connector fifteen.
- A failure of the gateway is told in its own text. Any other fault is
  told as a fault of the connector, and no more: its text is not the
  caller's to read.
