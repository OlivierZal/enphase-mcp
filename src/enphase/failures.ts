// The ways a read of the gateway fails: the gateway out of reach, figures
// that stand still, an answer that did not come in the time a call is
// given, a token the gateway refuses, or an answer the connector cannot
// read.
type GatewayFailure =
  'outOfReach' | 'stalled' | 'timedOut' | 'tokenRefused' | 'unreadable'

// What a caller is told, written for whoever relays it: a widget, or
// Claude in a conversation. The first three say that nothing is gone, so
// that nobody is told the system no longer exists; the fourth names who
// can act, and on what.
const MESSAGES: Readonly<Record<GatewayFailure, string>> = {
  outOfReach:
    'The Enphase gateway is out of reach for now: the tunnel to it is down, or the gateway is. Nothing is lost: try again later',
  stalled:
    'The Enphase gateway answers, but the figures it gives stand still: they may be old, and are not told as what the system does now. Try again later',
  timedOut:
    'The Enphase gateway did not answer in time. It is out of reach for now, not gone: try again later',
  tokenRefused:
    "The Enphase gateway refused the connector's token: it has ended or was replaced. The owner of the connector has to give it a new one, in the GATEWAY_TOKEN secret",
  unreadable: 'The Enphase gateway gave an answer the connector cannot read',
}

/**
 * A read of the gateway that failed, and how.
 */
export class GatewayError extends Error {
  public readonly failure: GatewayFailure

  public override readonly name = 'GatewayError'

  /**
   * Says what failed in words a caller can be told. Nothing of an answer's
   * body is repeated.
   * @param failure - The way the read failed.
   * @param options - What the error carries beyond its message.
   * @param options.cause - What was thrown under it.
   * @param options.detail - What was wrong with an answer, in a few words:
   * the address read, then the status or the fields.
   */
  public constructor(
    failure: GatewayFailure,
    options: { readonly cause?: unknown; readonly detail?: string } = {},
  ) {
    const { detail } = options
    super(
      detail === undefined
        ? MESSAGES[failure]
        : `${MESSAGES[failure]} (${detail})`,
      options,
    )
    this.failure = failure
  }
}
