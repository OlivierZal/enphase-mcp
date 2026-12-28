import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  type LiveStatus,
  readLiveStatus,
} from '../../src/enphase/live-status.ts'
import {
  type GatewayScenario,
  type StagedGateway,
  FIRST_STAMP,
  stageGateway,
} from '../gateway.ts'
import { TEST_GATEWAY_TOKEN, TEST_TOKEN_EXPIRY } from '../secrets.ts'

const DAY_MS = 86_400_000

// When the suite's clock stands: 120 days and a half before the token of
// the suites ends, the seconds a read takes changing nothing to the days.
const DAYS_LEFT = 120

const NOW_MS = TEST_TOKEN_EXPIRY * 1000 - (DAYS_LEFT + 0.5) * DAY_MS

// The signal of a call whose time never runs out.
const { signal: UNENDING } = new AbortController()

// One call of the tool's read, the time between its reads of the gateway
// run at once.
const read = async (gateway: StagedGateway): Promise<LiveStatus> => {
  const reading = readLiveStatus({
    fetcher: gateway,
    signal: UNENDING,
    token: TEST_GATEWAY_TOKEN,
  })
  // The timers run with a handler on the read, which may fail while they
  // do.
  await Promise.allSettled([reading, vi.runAllTimersAsync()])
  return reading
}

const stage = (
  scenario: GatewayScenario = {},
): {
  readonly gateway: StagedGateway
  readonly reading: Promise<LiveStatus>
} => {
  const gateway = stageGateway(scenario)
  return { gateway, reading: read(gateway) }
}

describe('the live status', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW_MS)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // The second read sends a little more to the grid than the first: what
  // is answered tells which of the two it is.
  it('should answer the read its stamp moved on, each flow under the direction it runs in', async () => {
    const { gateway, reading } = stage({
      figures: [{}, { gridMilliwatts: -321_600 }],
    })

    await expect(reading).resolves.toStrictEqual({
      battery: {
        chargingWatts: 600,
        dischargingWatts: 0,
        percent: 64,
        storedWattHours: 3200,
      },
      gatewayTokenDaysLeft: DAYS_LEFT,
      grid: { exportingWatts: 322, importingWatts: 0 },
      home: { consumingWatts: 579 },
      solar: { producingWatts: 1500 },
    })
    expect(
      gateway.requests.map(({ method, url }) => [method, url]),
    ).toStrictEqual([
      ['GET', 'https://envoy.local/ivp/livedata/status'],
      ['GET', 'https://envoy.local/ivp/livedata/status'],
    ])
  })

  it('should tell the grid and the battery that feed the home from those that take', async () => {
    const { reading } = stage({
      figures: [
        {
          batteryMilliwatts: 1_200_000,
          gridMilliwatts: 450_400,
          percent: 41,
          solarMilliwatts: 0,
          storedWattHours: 2050,
        },
      ],
    })

    await expect(reading).resolves.toMatchObject({
      battery: {
        chargingWatts: 0,
        dischargingWatts: 1200,
        percent: 41,
        storedWattHours: 2050,
      },
      grid: { exportingWatts: 0, importingWatts: 450 },
      home: { consumingWatts: 1650 },
      solar: { producingWatts: 0 },
    })
  })

  // A flow the other way round is no flow in the direction asked: panels
  // that take a little are panels that produce nothing, and so of a home
  // that would give.
  it('should count a power that runs against its direction as none', async () => {
    const { reading } = stage({
      figures: [
        { batteryMilliwatts: 0, gridMilliwatts: -400, solarMilliwatts: -3100 },
      ],
    })

    await expect(reading).resolves.toMatchObject({
      battery: { chargingWatts: 0, dischargingWatts: 0 },
      grid: { exportingWatts: 0, importingWatts: 0 },
      home: { consumingWatts: 0 },
      solar: { producingWatts: 0 },
    })
  })

  it('should read the gateway again until its stamp moves', async () => {
    const { gateway, reading } = stage({
      figures: [{}, {}, { percent: 65 }],
      stamps: [FIRST_STAMP, FIRST_STAMP, FIRST_STAMP + 1],
    })

    await expect(reading).resolves.toMatchObject({ battery: { percent: 65 } })
    expect(gateway.requests).toHaveLength(3)
  })

  // The gateway's clock is set right now and then: a stamp that went back
  // is a stamp that moved.
  it('should take a stamp that went back for one that moved', async () => {
    const { gateway, reading } = stage({
      stamps: [FIRST_STAMP, FIRST_STAMP - 19],
    })

    await expect(reading).resolves.toMatchObject({ battery: { percent: 64 } })
    expect(gateway.requests).toHaveLength(2)
  })

  it('should refuse figures whose stamp stands still, after four reads', async () => {
    const { gateway, reading } = stage({ stamps: [FIRST_STAMP] })

    await expect(reading).rejects.toMatchObject({
      failure: 'stalled',
      message:
        'The Enphase gateway answers, but the figures it gives stand still: they may be old, and are not told as what the system does now. Try again later',
    })
    expect(gateway.requests).toHaveLength(4)
  })

  it('should name what it does not find in the answer, never what it found', async () => {
    const { gateway, reading } = stage({ isDrifted: true })

    await expect(reading).rejects.toMatchObject({
      failure: 'unreadable',
      message:
        'The Enphase gateway gave an answer the connector cannot read (/ivp/livedata/status: meters.soc, meters.storage)',
    })
    expect(gateway.requests).toHaveLength(1)
  })

  it('should say so of an answer that is no object', async () => {
    const { reading } = stage({ page: { body: '[]', status: 200 } })

    await expect(reading).rejects.toMatchObject({
      failure: 'unreadable',
      message:
        'The Enphase gateway gave an answer the connector cannot read (/ivp/livedata/status: not an object)',
    })
  })

  it('should stop at the first read the gateway refuses', async () => {
    const { gateway, reading } = stage({ hasEndedToken: true })

    await expect(reading).rejects.toMatchObject({ failure: 'tokenRefused' })
    expect(gateway.requests).toHaveLength(1)
  })
})
