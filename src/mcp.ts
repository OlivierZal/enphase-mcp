import { type CallToolResult, McpServer } from '@modelcontextprotocol/server'
import { z } from 'zod'

import manifest from '../package.json' with { type: 'json' }
import type { LiveStatus } from './enphase/live-status.ts'
import { GatewayError } from './enphase/failures.ts'
import { logger } from './logger.ts'

// How the tool reads the gateway for one call, which ends with the signal.
type ReadLiveStatus = (abortSignal: AbortSignal) => Promise<LiveStatus>

// A connector call is given fifteen seconds by the widgets that use it:
// every request to the gateway ends before that.
const CALL_TIMEOUT_MS = 12_000

// What no tool's description can say: what the connector is over, and
// what holds for all it answers. A client reads it once, when it
// initializes, before any tool. A widget calls the tool itself and reads
// none of it.
const INSTRUCTIONS = [
  "This connector reads one home's Enphase energy system through its IQ Gateway: the solar panels, the home's consumption, the grid and the battery.",
  'get_live_status is its one tool and takes no input: it answers what the system does at the moment of the call.',
  'Powers are in watts and energy is in watt-hours.',
  'It changes nothing on the system.',
  "When a read fails, the tool gives no figure and says why: the gateway is out of reach or too slow for now, its figures stand still, it refused a token that the connector's owner has to replace, it gave an answer the connector cannot read, or the connector itself failed. None of these means the system is gone.",
].join(' ')

const WATTS = 'in watts'

// The answer is a loose object at every level: a client may check one
// against the tools it listed before the last deployment, and would
// refuse a field added since if a schema were closed on its own.
const liveStatusSchema = z.looseObject({
  battery: z.looseObject({
    chargingWatts: z
      .number()
      .int()
      .describe(`The power the battery takes, ${WATTS}: 0 unless it charges`),
    dischargingWatts: z
      .number()
      .int()
      .describe(
        `The power the battery gives, ${WATTS}: 0 unless it discharges`,
      ),
    percent: z.number().describe('How full the battery is, from 0 to 100'),
    storedWattHours: z
      .number()
      .describe('The energy the battery holds, in watt-hours'),
  }),
  gatewayTokenDaysLeft: z
    .number()
    .int()
    .nullable()
    .describe(
      'The whole days the token the gateway asks of the connector still holds, 0 on its last day: once it ends, nothing is read until the owner of the connector gives it a new one. Null when the token does not say',
    ),
  grid: z.looseObject({
    exportingWatts: z
      .number()
      .int()
      .describe(
        `The power the home sends to the grid, ${WATTS}: 0 unless it exports`,
      ),
    importingWatts: z
      .number()
      .int()
      .describe(
        `The power the home draws from the grid, ${WATTS}: 0 unless it imports`,
      ),
  }),
  home: z.looseObject({
    consumingWatts: z
      .number()
      .int()
      .describe(`The power the home uses, ${WATTS}`),
  }),
  solar: z.looseObject({
    producingWatts: z
      .number()
      .int()
      .describe(`The power the solar panels produce, ${WATTS}`),
  }),
})

const toResult = (output: Record<string, unknown>): CallToolResult => ({
  content: [{ text: JSON.stringify(output), type: 'text' }],
  structuredContent: output,
})

// A failure of the gateway says what it is in words written for whoever
// relays them. Anything else is a fault of the connector: its text is not
// the caller's to read, and it is told as a fault and no more.
const toFailure = (error: unknown): CallToolResult => ({
  content: [
    {
      text:
        error instanceof GatewayError
          ? error.message
          : 'The connector failed to read the Enphase gateway',
      type: 'text',
    },
  ],
  isError: true,
})

const answer = async (read: ReadLiveStatus): Promise<CallToolResult> => {
  try {
    return toResult({ ...(await read(AbortSignal.timeout(CALL_TIMEOUT_MS))) })
  } catch (error) {
    logger.error('The gateway was not read:', error)
    return toFailure(error)
  }
}

/**
 * The connector's MCP server: one tool over the gateway's live data, and
 * what a client is told of it when it initializes. A fresh server answers
 * each request.
 * @param read - Reads the gateway for one call.
 * @returns The server, its tool registered.
 */
export const createServer = (read: ReadLiveStatus): McpServer => {
  const server = new McpServer(
    { name: 'enphase', title: 'Enphase', version: manifest.version },
    { instructions: INSTRUCTIONS },
  )
  server.registerTool(
    'get_live_status',
    {
      annotations: { openWorldHint: true, readOnlyHint: true },
      description:
        'Read what the Enphase system does now: the power the solar panels produce, the power the home uses, the power drawn from the grid or sent to it, the power the battery takes or gives, and how full the battery is.',
      inputSchema: z.object({}),
      outputSchema: liveStatusSchema,
      title: 'Read the live status',
    },
    async () => answer(read),
  )
  return server
}
