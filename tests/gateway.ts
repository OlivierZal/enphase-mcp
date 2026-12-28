import { TEST_GATEWAY_TOKEN } from './secrets.ts'

type FetchInput = string | Request | URL

// A stand-in for the IQ Gateway's local API, at the level of what carries
// a request to it: the reading under test is the real one, over answers
// shaped like the gateway's. Every figure here is made up.
// What the gateway measures at one read, as it writes it: powers in
// milliwatts, counted toward the home.
interface GatewayFigures {
  readonly batteryMilliwatts: number
  readonly gridMilliwatts: number
  readonly percent: number
  readonly solarMilliwatts: number
  readonly storedWattHours: number
}

// A request the stand-in received.
interface GatewayRequest {
  readonly accept: string | null
  readonly authorization: string | null
  readonly method: string
  readonly url: string
}

/**
 * What a scenario changes on the stand-in's answers.
 */
export interface GatewayScenario {
  /**
   * What each read in turn measures beyond the stand-in's own figures,
   * the last standing for every read past it.
   */
  readonly figures?: readonly Partial<GatewayFigures>[]
  /**
   * The gateway no longer takes the token it is shown.
   */
  readonly hasEndedToken?: boolean
  /**
   * The answer begins and its body never comes: the request ends when it
   * is given up.
   */
  readonly isCutShort?: boolean
  /**
   * Live data in a shape the connector does not read: the battery's power
   * is gone from it, and how full the battery is has become a word.
   */
  readonly isDrifted?: boolean
  /**
   * The way to the gateway is cut: a request fails before any answer.
   */
  readonly isOutOfReach?: boolean
  /**
   * The gateway takes a request and never answers it.
   */
  readonly isSilent?: boolean
  /**
   * What every read is answered with in place of live data.
   */
  readonly page?: { readonly body: string | null; readonly status: number }
  /**
   * The stamp of each read in turn, the last standing for every read past
   * it. Left out, the stamp moves one second at each read.
   */
  readonly stamps?: readonly number[]
}

/**
 * The gateway stand-in of one test: what answers in the gateway's place,
 * and the requests it received, in order, as they come.
 */
export interface StagedGateway {
  readonly requests: GatewayRequest[]
  readonly fetch: (input: FetchInput, init?: RequestInit) => Promise<Response>
}

/**
 * The stamp of the stand-in's first read, in seconds since the epoch.
 */
export const FIRST_STAMP = 1_800_000_000

const LIVE_DATA_PATH = '/ivp/livedata/status'

const HTTP_NOT_FOUND = 404

const HTTP_UNAUTHORIZED = 401

// A sunny hour: the panels cover the home, charge the battery and send
// the rest to the grid.
const FIGURES: GatewayFigures = {
  batteryMilliwatts: -600_000,
  gridMilliwatts: -320_400,
  percent: 64,
  solarMilliwatts: 1_500_250,
  storedWattHours: 3200,
}

// What stands for a read: its own entry, or the last one for a read past
// the list.
const toEntry = <T>(entries: readonly T[], read: number): T | undefined =>
  entries[Math.min(read, entries.length - 1)]

const toPower = (
  milliwatts: number,
): { readonly agg_p_mw: number; readonly agg_s_mva: number } => ({
  agg_p_mw: milliwatts,
  agg_s_mva: Math.abs(milliwatts),
})

// The gateway's live data, reduced to what the connector reads and a few
// of the fields it leaves. What the home uses is the sum of the three
// other powers, as on the gateway.
const toLiveData = (
  read: number,
  { figures = [], isDrifted = false, stamps }: GatewayScenario,
): Record<string, unknown> => {
  const {
    batteryMilliwatts,
    gridMilliwatts,
    percent,
    solarMilliwatts,
    storedWattHours,
  } = { ...FIGURES, ...toEntry(figures, read) }
  return {
    connection: {
      auth_state: 'ok',
      mqtt_state: 'connected',
      prov_state: 'configured',
      sc_debug: 'disabled',
      sc_stream: 'disabled',
    },
    meters: {
      enc_agg_energy: storedWattHours,
      enc_agg_soc: percent,
      grid: toPower(gridMilliwatts),
      last_update:
        stamps === undefined ? FIRST_STAMP + read : toEntry(stamps, read),
      load: toPower(solarMilliwatts + gridMilliwatts + batteryMilliwatts),
      phase_count: 1,
      pv: toPower(solarMilliwatts),
      ...(isDrifted
        ? { soc: 'full' }
        : { soc: percent, storage: toPower(batteryMilliwatts) }),
    },
  }
}

const untilFired = async (signal: AbortSignal): Promise<void> => {
  const { promise, resolve } = Promise.withResolvers<undefined>()
  if (signal.aborted) {
    resolve(undefined)
  }
  signal.addEventListener(
    'abort',
    () => {
      resolve(undefined)
    },
    { once: true },
  )
  await promise
}

// A gateway that never answers: the request ends when it is given up, on
// the reason it is given up for, as `fetch` ends it.
const untilAborted = async (signal: AbortSignal): Promise<Response> => {
  await untilFired(signal)
  signal.throwIfAborted()
  // Never reached: a signal that fired has just thrown its reason.
  return Response.error()
}

// A body that never comes, and fails when the request is given up, on the
// reason it is given up for.
const toPendingBody = (signal: AbortSignal): ReadableStream<Uint8Array> =>
  new ReadableStream({
    start: async (controller): Promise<void> => {
      await untilFired(signal)
      controller.error(signal.reason)
    },
  })

// The request a call makes, its signal being the one the call was given,
// which is what `fetch` listens to: the signal a Request makes of its own
// follows that one through a weak reference, which a runtime may let go
// while the answer is awaited.
const toRequest = (input: FetchInput, init?: RequestInit): Request => {
  const request = new Request(input, init)
  return Object.defineProperty(request, 'signal', {
    value: init?.signal ?? request.signal,
  })
}

const answer = (
  request: Request,
  read: number,
  scenario: GatewayScenario,
): Response => {
  const { hasEndedToken = false, isCutShort = false, page } = scenario
  if (
    hasEndedToken ||
    request.headers.get('Authorization') !== `Bearer ${TEST_GATEWAY_TOKEN}`
  ) {
    return new Response('Unauthorized', { status: HTTP_UNAUTHORIZED })
  }
  if (page !== undefined) {
    return new Response(page.body, { status: page.status })
  }
  const { pathname } = new URL(request.url)
  if (pathname !== LIVE_DATA_PATH) {
    return new Response('Not found', { status: HTTP_NOT_FOUND })
  }
  return isCutShort
    ? new Response(toPendingBody(request.signal))
    : Response.json(toLiveData(read, scenario))
}

/**
 * Stages a gateway for the test that runs: what its `fetch` is handed to
 * reaches the stand-in, as a request through the tunnel reaches the
 * gateway.
 * @param scenario - What this scenario changes on the answers.
 * @returns The stand-in's `fetch`, and the requests it received.
 */
export const stageGateway = (scenario: GatewayScenario = {}): StagedGateway => {
  const requests: GatewayRequest[] = []
  const fetch = async (
    input: FetchInput,
    init?: RequestInit,
  ): Promise<Response> => {
    const request = toRequest(input, init)
    // As `fetch` does: a request whose signal has fired is not sent.
    request.signal.throwIfAborted()
    const read = requests.length
    requests.push({
      accept: request.headers.get('Accept'),
      authorization: request.headers.get('Authorization'),
      method: request.method,
      url: request.url,
    })
    await Promise.resolve()
    if (scenario.isOutOfReach === true) {
      throw new TypeError('Network connection lost')
    }
    return scenario.isSilent === true
      ? untilAborted(request.signal)
      : answer(request, read, scenario)
  }
  return { fetch, requests }
}
