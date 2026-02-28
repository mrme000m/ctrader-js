/**
 * src/logger.js
 *
 * Thin logging layer used by CTraderClient.
 *
 * Behaviour
 * ─────────
 *  • warn and error are always printed to stderr via console.
 *  • info is printed to console only when `consoleDebug` is true.
 *  • debug (wire-level frames) is printed to console only when `consoleDebug` is true.
 *  • All four levels are forwarded to Better Stack (Logtail) whenever
 *    `betterStackToken` is supplied.
 *
 * Better Stack setup (optional)
 * ──────────────────────────────
 *  1. npm install @logtail/node
 *  2. Pass betterStackToken (and optionally betterStackEndpoint) to CTraderClient:
 *
 *     new CTraderClient({
 *       clientId, clientSecret,
 *       betterStackToken:    process.env.BETTER_STACK_TOKEN,
 *       betterStackEndpoint: 'https://in.logs.betterstack.com', // optional custom endpoint
 *     })
 *
 * Reference: https://betterstack.com/docs/logs/javascript/install/
 */

/**
 * Create a logger instance.
 *
 * @param {object}  opts
 * @param {boolean} [opts.consoleDebug=false]  - Print debug/info to console
 * @param {string}  [opts.betterStackToken]    - Better Stack source token
 * @param {string}  [opts.betterStackEndpoint] - Custom ingest endpoint
 * @returns {Promise<Logger>}
 */
export async function createLogger({
  consoleDebug = false,
  betterStackToken,
  betterStackEndpoint,
} = {}) {
  let logtail = null;

  if (betterStackToken) {
    try {
      const { Logtail } = await import('@logtail/node');
      logtail = new Logtail(
        betterStackToken,
        betterStackEndpoint ? { endpoint: betterStackEndpoint } : undefined,
      );
    } catch {
      // @logtail/node is optional; warn once and continue without it.
      console.warn(
        '[ctrader-js] @logtail/node is not installed – Better Stack logging disabled.\n' +
        '  To enable it: npm install @logtail/node',
      );
    }
  }

  return new Logger(logtail, consoleDebug);
}

// ─── Logger class ─────────────────────────────────────────────────────────────

export class Logger {
  /**
   * @param {import('@logtail/node').Logtail | null} logtail
   * @param {boolean} consoleDebug
   */
  constructor(logtail, consoleDebug) {
    this._logtail       = logtail;
    this._consoleDebug  = consoleDebug;
  }

  /** Wire-level trace (→ / ←). Only emitted when consoleDebug is true. */
  debug(msg, ctx = {}) {
    if (this._consoleDebug) console.debug('[cTrader]', msg, ctx);
    this._logtail?.debug(msg, ctx);
  }

  /** Connection/auth lifecycle events. Printed to console when consoleDebug is true. */
  info(msg, ctx = {}) {
    if (this._consoleDebug) console.info('[cTrader]', msg, ctx);
    this._logtail?.info(msg, ctx);
  }

  /** Non-fatal issues (reconnect attempts, request timeouts). Always printed. */
  warn(msg, ctx = {}) {
    console.warn('[cTrader]', msg, ctx);
    this._logtail?.warn(msg, ctx);
  }

  /** Errors (connect failure, proto decode error, auth errors). Always printed. */
  error(msg, ctx = {}) {
    console.error('[cTrader]', msg, ctx);
    this._logtail?.error(msg, ctx);
  }

  /**
   * Flush any buffered log entries to Better Stack.
   * Call this before process exit in scripts.
   * @returns {Promise<void>}
   */
  async flush() {
    if (this._logtail) await this._logtail.flush();
  }

  /** Whether Better Stack logging is active. */
  get isBetterStackEnabled() {
    return this._logtail !== null;
  }
}

/** No-op logger used as a placeholder before connect() resolves. */
export const NULL_LOGGER = new Logger(null, false);
