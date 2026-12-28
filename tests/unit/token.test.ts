import { Buffer } from 'node:buffer'

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { readTokenDaysLeft } from '../../src/enphase/token.ts'
import { TEST_GATEWAY_TOKEN, TEST_TOKEN_EXPIRY } from '../secrets.ts'

const DAY_SECONDS = 86_400

const toToken = (payload: unknown): string =>
  `header.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.signature`

describe('the token the gateway asks for', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it.each([
    [200.5 * DAY_SECONDS, 200],
    [DAY_SECONDS, 1],
    [DAY_SECONDS - 1, 0],
    [-3 * DAY_SECONDS, 0],
  ])(
    'should count %d seconds before its end as %d whole days',
    (secondsLeft, daysLeft) => {
      vi.setSystemTime((TEST_TOKEN_EXPIRY - secondsLeft) * 1000)

      expect(readTokenDaysLeft(TEST_GATEWAY_TOKEN)).toBe(daysLeft)
    },
  )

  it.each([
    ['a token that is no JWT', 'not-a-token'],
    ['a payload that is no JSON', 'header.not-json.signature'],
    ['a payload that is no object', toToken('exp')],
    ['a payload with no end', toToken({ username: 'someone@example.com' })],
    ['an end that is no number', toToken({ exp: 'tomorrow' })],
    ['an end before the epoch', toToken({ exp: -1 })],
  ])('should say nothing of %s', (_label, token) => {
    vi.setSystemTime(TEST_TOKEN_EXPIRY * 1000)

    expect(readTokenDaysLeft(token)).toBeNull()
  })
})
