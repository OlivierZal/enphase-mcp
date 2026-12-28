import { z } from 'zod'

import { GatewayError } from './failures.ts'
import { type GatewayOptions, readGateway } from './gateway.ts'
import { readTokenDaysLeft } from './token.ts'

/**
 * What an Enphase system does at one moment, as the tool answers it.
 */
export interface LiveStatus {
  /**
   * The battery: the power it takes or gives, and what it holds.
   */
  readonly battery: {
    readonly chargingWatts: number
    readonly dischargingWatts: number
    readonly percent: number
    readonly storedWattHours: number
  }
  /**
   * The whole days the connector's token for the gateway still holds, or
   * `null` when the token does not say.
   */
  readonly gatewayTokenDaysLeft: number | null
  /**
   * The grid: the power the home draws from it or sends to it.
   */
  readonly grid: {
    readonly exportingWatts: number
    readonly importingWatts: number
  }
  /**
   * The home: the power it uses.
   */
  readonly home: { readonly consumingWatts: number }
  /**
   * The solar panels: the power they produce.
   */
  readonly solar: { readonly producingWatts: number }
}

const LIVE_DATA_PATH = '/ivp/livedata/status'

const MILLIWATTS_PER_WATT = 1000

// How long the gateway is left between two reads, and how many times it
// is read again: it stamps its figures once a second, so a stamp that has
// not moved after these is one that stands still.
const SETTLE_MS = 1000

const MAX_SETTLES = 3

// A power as the gateway writes it: in milliwatts, counted toward the
// home.
const powerSchema = z.object({ agg_p_mw: z.number() })

// What is read of the gateway's live data, under the gateway's own names.
// It holds more, which is not read.
const liveDataSchema = z.object({
  meters: z.object({
    enc_agg_energy: z.number(),
    grid: powerSchema,
    last_update: z.number(),
    load: powerSchema,
    pv: powerSchema,
    soc: z.number(),
    storage: powerSchema,
  }),
})

type LiveData = z.infer<typeof liveDataSchema>

const toWatts = ({
  agg_p_mw: milliwatts,
}: z.infer<typeof powerSchema>): number =>
  Math.round(milliwatts / MILLIWATTS_PER_WATT)

// A flow has two directions and the gateway one signed number. Each
// direction is told apart, so that no reader has a sign to remember.
const toDirections = (
  watts: number,
): readonly [toward: number, away: number] => [
  Math.max(watts, 0),
  Math.max(-watts, 0),
]

// The gateway counts every power toward the home: the grid's is positive
// when the home draws from it, the battery's when the battery gives.
const toFlows = ({
  meters,
}: LiveData): Omit<LiveStatus, 'gatewayTokenDaysLeft'> => {
  const [importingWatts, exportingWatts] = toDirections(toWatts(meters.grid))
  const [dischargingWatts, chargingWatts] = toDirections(
    toWatts(meters.storage),
  )
  const [producingWatts] = toDirections(toWatts(meters.pv))
  const [consumingWatts] = toDirections(toWatts(meters.load))
  return {
    battery: {
      chargingWatts,
      dischargingWatts,
      percent: meters.soc,
      storedWattHours: meters.enc_agg_energy,
    },
    grid: { exportingWatts, importingWatts },
    home: { consumingWatts },
    solar: { producingWatts },
  }
}

// What the connector does not find is named by its place in the answer,
// never by its value.
const readLiveData = async (options: GatewayOptions): Promise<LiveData> => {
  const liveData = liveDataSchema.safeParse(
    await readGateway(options, LIVE_DATA_PATH),
  )
  if (!liveData.success) {
    const fields = liveData.error.issues
      .map(({ path }) => path.join('.'))
      .join(', ')
    throw new GatewayError('unreadable', {
      cause: liveData.error,
      detail: `${LIVE_DATA_PATH}: ${fields === '' ? 'not an object' : fields}`,
    })
  }
  return liveData.data
}

const settle = async (): Promise<void> => {
  const { promise, resolve } = Promise.withResolvers<undefined>()
  setTimeout(resolve, SETTLE_MS)
  await promise
}

// The gateway is read again until its stamp is no longer the first
// read's: figures whose stamp stands still may be of any age, and no
// other clock says, the gateway's own running apart from every other. The
// read the stamp moved on is the one answered.
const readMoving = async (
  options: GatewayOptions,
  firstStamp: number,
  settlesLeft = MAX_SETTLES,
): Promise<LiveData> => {
  if (settlesLeft === 0) {
    throw new GatewayError('stalled')
  }
  await settle()
  const liveData = await readLiveData(options)
  return liveData.meters.last_update === firstStamp
    ? readMoving(options, firstStamp, settlesLeft - 1)
    : liveData
}

/**
 * Reads what the system does now. The gateway is read with plain reads
 * and nothing on it is switched.
 * @param options - What reaching the gateway takes, for this call.
 * @returns The four flows, the battery's charge, and how long the
 * connector's token for the gateway still holds.
 * @throws A {@link GatewayError} when the gateway is out of reach or too
 * slow, refuses the token, gives an answer that does not hold what is read
 * of it, or gives figures that stand still.
 */
export const readLiveStatus = async (
  options: GatewayOptions,
): Promise<LiveStatus> => {
  const {
    meters: { last_update: firstStamp },
  } = await readLiveData(options)
  const liveData = await readMoving(options, firstStamp)
  return {
    ...toFlows(liveData),
    gatewayTokenDaysLeft: readTokenDaysLeft(options.token),
  }
}
