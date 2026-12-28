---
paths:
  - 'tests/**'
  - '/vitest.config.ts'
  - '/sonar-project.properties'
---

# Tests

The record is `.claude/decisions/tests.md`.

- `unit` runs on Node and holds the coverage bar over `src/enphase/`,
  `github.ts` and `props.ts`. `worker` runs inside workerd and covers the
  shell by behaviour, where no coverage is collected.
- `coverage.include` in `vitest.config.ts` and `sonar.coverage.exclusions`
  are two halves of one list: a new source file goes into one of them.
- The reading of the gateway runs as it is, over a stand-in at the level
  of what carries a request (`tests/gateway.ts`). Never mock the reading:
  a mock proves nothing of what it does with an answer.
- The stand-in behaves as `fetch` does: it refuses a request whose signal
  has fired, and listens to the signal while it waits.
- In the `worker` suite the stand-in answers in place of the `GATEWAY`
  binding, which has no local form. `remoteBindings` stays off: on, the
  suite would sign in to Cloudflare and read a real gateway.
- Every figure of a fixture is made up. What a real gateway answered is
  never copied here: it holds serial numbers.
- The tests of a `worker` file share one store: name your own keys.
- `tests/secrets.ts` opens nothing.
- A fix comes with a test that was seen red without it.
