import { describe, expect, it } from 'vitest'

import { readTokenDaysLeft } from '../../src/enphase/token.ts'
import { TEST_GATEWAY_TOKEN } from '../secrets.ts'

// What the connector asks of its runtime beyond the web platform, held to
// the runtime it is deployed on.
describe('the runtime of the connector', () => {
  // The payload of the gateway's token is base64url, which Node's Buffer
  // decodes: the runtime has it under `nodejs_compat`.
  it('should read when a token ends, with the Buffer of Node', () => {
    expect(readTokenDaysLeft(TEST_GATEWAY_TOKEN)).toBeTypeOf('number')
  })
})
