import { inspect } from 'node:util'

import { describe, expect, it } from 'vitest'

import { type GatewayOptions, readGateway } from '../../src/enphase/gateway.ts'
import {
  type GatewayScenario,
  type StagedGateway,
  FIRST_STAMP,
  stageGateway,
} from '../gateway.ts'
import { TEST_GATEWAY_TOKEN } from '../secrets.ts'

const LIVE_DATA_PATH = '/ivp/livedata/status'

// The signal of a call whose time never runs out.
const { signal: UNENDING } = new AbortController()

const toOptions = (
  gateway: StagedGateway,
  { signal = UNENDING, token = TEST_GATEWAY_TOKEN } = {},
): GatewayOptions => ({ fetcher: gateway, signal, token })

// What ends a call whose time is out, as `AbortSignal.timeout` words it.
const toTimeout = (): DOMException =>
  new DOMException('The operation timed out', 'TimeoutError')

// A read the call's time runs out on, while the gateway holds it.
const readPastTime = async (scenario: GatewayScenario): Promise<unknown> => {
  const controller = new AbortController()
  const reading = readGateway(
    toOptions(stageGateway(scenario), { signal: controller.signal }),
    LIVE_DATA_PATH,
  )
  controller.abort(toTimeout())
  return reading
}

// A read of live data that fails. A gateway that stays silent is given
// up, as a call whose time is out gives it up.
const readFailing = async (scenario: GatewayScenario): Promise<unknown> =>
  scenario.isSilent === true
    ? readPastTime(scenario)
    : readGateway(toOptions(stageGateway(scenario)), LIVE_DATA_PATH)

// A failed read as a log line would print it: the failure, and everything
// thrown under it.
const toLogged = async (reading: Promise<unknown>): Promise<string> => {
  const [outcome] = await Promise.allSettled([reading])
  return inspect(outcome, { depth: Infinity })
}

describe('a read of the gateway', () => {
  it('should ask for JSON with the token of the owner, and nothing else', async () => {
    const gateway = stageGateway()

    await expect(
      readGateway(toOptions(gateway), LIVE_DATA_PATH),
    ).resolves.toMatchObject({ meters: { last_update: FIRST_STAMP } })
    expect(gateway.requests).toStrictEqual([
      {
        accept: 'application/json',
        authorization: `Bearer ${TEST_GATEWAY_TOKEN}`,
        method: 'GET',
        url: `https://envoy.local${LIVE_DATA_PATH}`,
      },
    ])
  })

  it('should say that the gateway is out of reach when the request fails on its way', async () => {
    const gateway = stageGateway({ isOutOfReach: true })

    await expect(
      readGateway(toOptions(gateway), LIVE_DATA_PATH),
    ).rejects.toMatchObject({
      cause: new TypeError('Network connection lost'),
      failure: 'outOfReach',
      message:
        'The Enphase gateway is out of reach for now: the tunnel to it is down, or the gateway is. Nothing is lost: try again later',
      name: 'GatewayError',
    })
  })

  it.each([
    ['holds the request', { isSilent: true }],
    ['holds the body of its answer', { isCutShort: true }],
  ])(
    'should say that the gateway was too slow when it %s past the time of the call',
    async (_label, scenario) => {
      await expect(readPastTime(scenario)).rejects.toMatchObject({
        cause: toTimeout(),
        failure: 'timedOut',
        message:
          'The Enphase gateway did not answer in time. It is out of reach for now, not gone: try again later',
      })
    },
  )

  it('should send nothing once the time of the call is out', async () => {
    const gateway = stageGateway()
    const options = toOptions(gateway, {
      signal: AbortSignal.abort(toTimeout()),
    })

    await expect(readGateway(options, LIVE_DATA_PATH)).rejects.toMatchObject({
      failure: 'timedOut',
    })
    expect(gateway.requests).toStrictEqual([])
  })

  it.each([
    ['another token', {}, 'another-token'],
    ['a token that has ended', { hasEndedToken: true }, TEST_GATEWAY_TOKEN],
  ])(
    'should say whose move it is when the gateway refuses %s',
    async (_label, scenario, token) => {
      await expect(
        readGateway(
          toOptions(stageGateway(scenario), { token }),
          LIVE_DATA_PATH,
        ),
      ).rejects.toMatchObject({
        failure: 'tokenRefused',
        message:
          "The Enphase gateway refused the connector's token: it has ended or was replaced. The owner of the connector has to give it a new one, in the GATEWAY_TOKEN secret",
      })
    },
  )

  it.each([
    [{ body: '<html>Bad gateway</html>', status: 502 }, 'status 502'],
    [{ body: null, status: 503 }, 'status 503'],
  ])(
    'should name the status of an answer that is no success: %j',
    async (page, status) => {
      await expect(
        readGateway(toOptions(stageGateway({ page })), LIVE_DATA_PATH),
      ).rejects.toMatchObject({
        failure: 'unreadable',
        message: `The Enphase gateway gave an answer the connector cannot read (${LIVE_DATA_PATH}: ${status})`,
      })
    },
  )

  it('should name the address of an answer that is no JSON, and nothing of what it holds', async () => {
    const gateway = stageGateway({
      page: { body: '<html>Sign in</html>', status: 200 },
    })

    await expect(
      readGateway(toOptions(gateway), LIVE_DATA_PATH),
    ).rejects.toMatchObject({
      failure: 'unreadable',
      message: `The Enphase gateway gave an answer the connector cannot read (${LIVE_DATA_PATH})`,
    })
  })

  it.each<[string, GatewayScenario]>([
    ['is out of reach', { isOutOfReach: true }],
    ['is too slow', { isSilent: true }],
    ['refuses the token', { hasEndedToken: true }],
    ['answers a page', { page: { body: '<html>Sign in</html>', status: 200 } }],
    ['answers an error', { page: { body: null, status: 503 } }],
  ])(
    'should keep the token out of the failure when the gateway %s',
    async (_label, scenario) => {
      const logged = await toLogged(readFailing(scenario))

      expect(logged).toContain('GatewayError')
      expect(logged).not.toContain(TEST_GATEWAY_TOKEN)
    },
  )

  it('should ask the gateway for nothing but what it is told to read', async () => {
    const gateway = stageGateway()

    await expect(
      readGateway(toOptions(gateway), '/ivp/elsewhere'),
    ).rejects.toMatchObject({
      message:
        'The Enphase gateway gave an answer the connector cannot read (/ivp/elsewhere: status 404)',
    })
    expect(gateway.requests.map(({ url }) => url)).toStrictEqual([
      'https://envoy.local/ivp/elsewhere',
    ])
  })
})
