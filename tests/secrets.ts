// What the suites hand the connector as its secrets and variables: values
// that open nothing.

const toSegment = (value: object): string =>
  btoa(JSON.stringify(value))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')

/**
 * When the suites' gateway token ends, in seconds since the epoch.
 */
export const TEST_TOKEN_EXPIRY = 1_830_000_000

/**
 * A token shaped as the gateway's: a JWT whose payload says when it ends.
 * Nobody signed it.
 */
export const TEST_GATEWAY_TOKEN: string = [
  toSegment({ alg: 'ES256', typ: 'JWT' }),
  toSegment({ exp: TEST_TOKEN_EXPIRY, username: 'someone@example.com' }),
  'signature',
].join('.')

/**
 * The bindings of the Worker under test (`vitest.config.ts`).
 */
export const TEST_BINDINGS: Readonly<Record<string, string>> = {
  ALLOWED_GITHUB_USER_ID: '4242',
  GATEWAY_TOKEN: TEST_GATEWAY_TOKEN,
  GITHUB_CLIENT_ID: 'github-client-id',
  GITHUB_CLIENT_SECRET: 'github-client-secret',
  MCP_RESOURCE: 'https://enphase-mcp.example.workers.dev/mcp',
}
