import { Buffer } from 'node:buffer'

import { z } from 'zod'

const MILLISECONDS_PER_DAY = 86_400_000

const MILLISECONDS_PER_SECOND = 1000

// The two parts of a JWT that come before its signature.
const HEADER_AND_PAYLOAD = 2

// What the connector reads of the token's payload: when it ends, in
// seconds since the epoch. The rest of it, the account's name included, is
// never read.
const payloadSchema = z.object({ exp: z.number().positive() })

const parse = (payload: string): unknown => {
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString())
  } catch {
    return null
  }
}

/**
 * How long the gateway's token still holds, as the token itself says. The
 * token is a JWT Enphase signs: its date is read, its signature is not
 * checked, the gateway alone being the judge of a token.
 * @param token - The token the connector holds for the gateway.
 * @returns The whole days left, 0 once the token has ended, or `null` when
 * the token does not say when it ends.
 */
export const readTokenDaysLeft = (token: string): number | null => {
  const [, payload = ''] = token.split('.', HEADER_AND_PAYLOAD)
  const expiry = payloadSchema.safeParse(parse(payload))
  return expiry.success
    ? Math.max(
        Math.floor(
          (expiry.data.exp * MILLISECONDS_PER_SECOND - Date.now()) /
            MILLISECONDS_PER_DAY,
        ),
        0,
      )
    : null
}
