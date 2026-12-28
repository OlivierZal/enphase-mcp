import { GatewayError } from './failures.ts'

/**
 * What reaching the gateway takes, for one call.
 */
export interface GatewayOptions {
  /**
   * What carries a request to the gateway: the Worker's VPC Service, which
   * takes it through the tunnel to the home network.
   */
  readonly fetcher: {
    /**
     * Sends one request.
     * @param input - The address asked for.
     * @param init - What the request carries.
     * @returns The gateway's answer.
     */
    readonly fetch: (input: URL, init: RequestInit) => Promise<Response>
  }
  /**
   * Ends a request when the call's time is out.
   */
  readonly signal: AbortSignal
  /**
   * The token the gateway asks for: its owner's.
   */
  readonly token: string
}

// The VPC Service routes the request by itself, to the address its owner
// gave it: the host written here names nothing on the way, and is what the
// gateway reads as `Host`. `envoy.local` is the name a gateway answers to
// on its own network.
const GATEWAY_ORIGIN = 'https://envoy.local'

const HTTP_UNAUTHORIZED = 401

// A request the signal ended, and one that failed on its way, are told
// apart: the first says the gateway is slow, the second that the way to it
// is cut.
const request = async (
  { fetcher, signal, token }: GatewayOptions,
  path: string,
): Promise<Response> => {
  const url = new URL(path, GATEWAY_ORIGIN)
  const headers = new Headers([
    ['Accept', 'application/json'],
    ['Authorization', `Bearer ${token}`],
  ])
  try {
    return await fetcher.fetch(url, { headers, signal })
  } catch (error) {
    throw new GatewayError(signal.aborted ? 'timedOut' : 'outOfReach', {
      cause: error,
    })
  }
}

const parse = async (
  { signal }: GatewayOptions,
  path: string,
  response: Response,
): Promise<unknown> => {
  try {
    return await response.json()
  } catch (error) {
    throw signal.aborted
      ? new GatewayError('timedOut', { cause: error })
      : new GatewayError('unreadable', { cause: error, detail: path })
  }
}

/**
 * Reads one address of the gateway's local API. The request carries the
 * owner's token and ends with the call's signal; nothing is ever written
 * to the gateway.
 * @param options - What reaching the gateway takes.
 * @param path - The address, from the root of the gateway.
 * @returns What the gateway answered, parsed.
 * @throws A {@link GatewayError} when the gateway is out of reach or too
 * slow, refuses the token, or gives an answer that is not the JSON asked
 * for.
 */
export const readGateway = async (
  options: GatewayOptions,
  path: string,
): Promise<unknown> => {
  const response = await request(options, path)
  if (response.ok) {
    return parse(options, path, response)
  }
  // A body nobody reads is let go, so that the connection it holds is.
  await response.body?.cancel()
  throw response.status === HTTP_UNAUTHORIZED
    ? new GatewayError('tokenRefused')
    : new GatewayError('unreadable', {
        detail: `${path}: status ${String(response.status)}`,
      })
}
