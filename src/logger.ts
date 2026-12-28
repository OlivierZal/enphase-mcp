/**
 * Where the connector's failure lines go on a Worker, whose only log sink
 * is `console`. Nothing routine is written: a line is a failure.
 */
export const logger: { readonly error: (...data: unknown[]) => void } = {
  /**
   * Keeps a failure line.
   * @param data - What failed, and how.
   */
  error: (...data: unknown[]): void => {
    console.error(...data)
  },
}
