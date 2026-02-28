/**
 * CTraderClient
 *
 * A universal cTrader Open API client for browsers, Node.js ≥18, and
 * Cloudflare Workers. Uses binary protobuf frames over WebSocket, exactly
 * as the official C# SDK does.
 *
 * Wire format:
 *   ProtoMessage { payloadType, payload (inner bytes), clientMsgId }
 *
 * Protocol reference:
 *   https://help.ctrader.com/open-api/messages/
 *   https://github.com/spotware/openapi-proto-messages
 */

import { EventEmitter } from './EventEmitter.js';
import { loadProtoRoot, encodeFrame, decodeFrame } from './proto.js';
import { createLogger, NULL_LOGGER } from './logger.js';
import {
  PayloadType,
  PayloadTypeName,
  HEARTBEAT_PAYLOAD_TYPE,
  OrderType,
  TradeSide,
  TimeInForce,
  TrendbarPeriod,
  QuoteType,
  Hosts,
} from './constants.js';

// ─── Errors ───────────────────────────────────────────────────────────────────

export class CTraderError extends Error {
  /**
   * @param {string} errorCode
   * @param {string} [description]
   * @param {object} [raw]
   */
  constructor(errorCode, description, raw) {
    super(description ? `${errorCode}: ${description}` : errorCode);
    this.name = 'CTraderError';
    this.errorCode = errorCode;
    this.description = description;
    this.raw = raw;
  }
}

// ─── Helper ───────────────────────────────────────────────────────────────────

/**
 * Generate a unique message ID.
 * Uses `crypto.randomUUID()` which is available in modern browsers,
 * Node.js ≥14.17, and Cloudflare Workers.
 * @returns {string}
 */
function uid() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for very old environments
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

// ─── Response-type map ────────────────────────────────────────────────────────
// Maps each request payloadType to its expected response payloadType.
// Trading requests resolve on EXECUTION_EVENT (2126).

const RESPONSE_TYPE = {
  [PayloadType.APPLICATION_AUTH_REQ]:              PayloadType.APPLICATION_AUTH_RES,
  [PayloadType.ACCOUNT_AUTH_REQ]:                  PayloadType.ACCOUNT_AUTH_RES,
  [PayloadType.VERSION_REQ]:                       PayloadType.VERSION_RES,
  [PayloadType.ASSET_LIST_REQ]:                    PayloadType.ASSET_LIST_RES,
  [PayloadType.SYMBOLS_LIST_REQ]:                  PayloadType.SYMBOLS_LIST_RES,
  [PayloadType.SYMBOL_BY_ID_REQ]:                  PayloadType.SYMBOL_BY_ID_RES,
  [PayloadType.SYMBOLS_FOR_CONVERSION_REQ]:        PayloadType.SYMBOLS_FOR_CONVERSION_RES,
  [PayloadType.ASSET_CLASS_LIST_REQ]:              PayloadType.ASSET_CLASS_LIST_RES,
  [PayloadType.SYMBOL_CATEGORY_REQ]:               PayloadType.SYMBOL_CATEGORY_RES,
  [PayloadType.TRADER_REQ]:                        PayloadType.TRADER_RES,
  [PayloadType.RECONCILE_REQ]:                     PayloadType.RECONCILE_RES,
  [PayloadType.DEAL_LIST_REQ]:                     PayloadType.DEAL_LIST_RES,
  [PayloadType.DEAL_LIST_BY_POSITION_ID_REQ]:      PayloadType.DEAL_LIST_BY_POSITION_ID_RES,
  [PayloadType.DEAL_OFFSET_LIST_REQ]:              PayloadType.DEAL_OFFSET_LIST_RES,
  [PayloadType.ORDER_LIST_REQ]:                    PayloadType.ORDER_LIST_RES,
  [PayloadType.ORDER_LIST_BY_POSITION_ID_REQ]:     PayloadType.ORDER_LIST_BY_POSITION_ID_RES,
  [PayloadType.ORDER_DETAILS_REQ]:                 PayloadType.ORDER_DETAILS_RES,
  [PayloadType.EXPECTED_MARGIN_REQ]:               PayloadType.EXPECTED_MARGIN_RES,
  [PayloadType.CASH_FLOW_HISTORY_LIST_REQ]:        PayloadType.CASH_FLOW_HISTORY_LIST_RES,
  [PayloadType.GET_TRENDBARS_REQ]:                 PayloadType.GET_TRENDBARS_RES,
  [PayloadType.GET_TICKDATA_REQ]:                  PayloadType.GET_TICKDATA_RES,
  [PayloadType.GET_ACCOUNTS_BY_CTRADER_ACCESS_TOKEN_REQ]:  PayloadType.GET_ACCOUNTS_BY_CTRADER_ACCESS_TOKEN_RES,
  [PayloadType.GET_CTID_PROFILE_BY_TOKEN_REQ]:     PayloadType.GET_CTID_PROFILE_BY_TOKEN_RES,
  [PayloadType.REFRESH_TOKEN_REQ]:                 PayloadType.REFRESH_TOKEN_RES,
  [PayloadType.SUBSCRIBE_SPOTS_REQ]:               PayloadType.SUBSCRIBE_SPOTS_RES,
  [PayloadType.UNSUBSCRIBE_SPOTS_REQ]:             PayloadType.UNSUBSCRIBE_SPOTS_RES,
  [PayloadType.SUBSCRIBE_LIVE_TRENDBAR_REQ]:       PayloadType.SUBSCRIBE_LIVE_TRENDBAR_RES,
  [PayloadType.UNSUBSCRIBE_LIVE_TRENDBAR_REQ]:     PayloadType.UNSUBSCRIBE_LIVE_TRENDBAR_RES,
  [PayloadType.SUBSCRIBE_DEPTH_QUOTES_REQ]:        PayloadType.SUBSCRIBE_DEPTH_QUOTES_RES,
  [PayloadType.UNSUBSCRIBE_DEPTH_QUOTES_REQ]:      PayloadType.UNSUBSCRIBE_DEPTH_QUOTES_RES,
  [PayloadType.ACCOUNT_LOGOUT_REQ]:                PayloadType.ACCOUNT_LOGOUT_RES,
  [PayloadType.MARGIN_CALL_LIST_REQ]:              PayloadType.MARGIN_CALL_LIST_RES,
  [PayloadType.MARGIN_CALL_UPDATE_REQ]:            PayloadType.MARGIN_CALL_UPDATE_RES,
  [PayloadType.GET_DYNAMIC_LEVERAGE_REQ]:          PayloadType.GET_DYNAMIC_LEVERAGE_RES,
  [PayloadType.GET_POSITION_UNREALIZED_PNL_REQ]:   PayloadType.GET_POSITION_UNREALIZED_PNL_RES,

  // Trading requests → ExecutionEvent
  [PayloadType.NEW_ORDER_REQ]:                     PayloadType.EXECUTION_EVENT,
  [PayloadType.CANCEL_ORDER_REQ]:                  PayloadType.EXECUTION_EVENT,
  [PayloadType.AMEND_ORDER_REQ]:                   PayloadType.EXECUTION_EVENT,
  [PayloadType.AMEND_POSITION_SLTP_REQ]:           PayloadType.EXECUTION_EVENT,
  [PayloadType.CLOSE_POSITION_REQ]:                PayloadType.EXECUTION_EVENT,
};

// ─── Push event names ─────────────────────────────────────────────────────────
// Maps server-pushed (unsolicited) payloadTypes to friendly event names.

const EVENT_NAME = {
  [PayloadType.SPOT_EVENT]:                        'spot',
  [PayloadType.EXECUTION_EVENT]:                   'execution',
  [PayloadType.ORDER_ERROR_EVENT]:                 'orderError',
  [PayloadType.DEPTH_EVENT]:                       'depth',
  [PayloadType.TRADER_UPDATE_EVENT]:               'traderUpdate',
  [PayloadType.TRAILING_SL_CHANGED_EVENT]:         'trailingSLChanged',
  [PayloadType.SYMBOL_CHANGED_EVENT]:              'symbolChanged',
  [PayloadType.MARGIN_CHANGED_EVENT]:              'marginChanged',
  [PayloadType.MARGIN_CALL_TRIGGER_EVENT]:         'marginCallTrigger',
  [PayloadType.MARGIN_CALL_UPDATE_EVENT]:          'marginCallUpdate',
  [PayloadType.ACCOUNT_DISCONNECT_EVENT]:          'accountDisconnect',
  [PayloadType.ACCOUNTS_TOKEN_INVALIDATED_EVENT]:  'accountsTokenInvalidated',
  [PayloadType.CLIENT_DISCONNECT_EVENT]:           'clientDisconnect',
};

// ─── CTraderClient ────────────────────────────────────────────────────────────

/**
 * @typedef {Object} CTraderClientOptions
 * @property {string}  clientId           - OAuth application Client ID
 * @property {string}  clientSecret       - OAuth application Client Secret
 * @property {'live'|'demo'} [env='live'] - Target environment
 * @property {string}  [wsUrl]            - Override the WebSocket URL
 * @property {number}  [requestTimeoutMs=10000]  - Request timeout in ms
 * @property {number}  [heartbeatIntervalMs=10000] - Heartbeat interval in ms
 * @property {boolean} [autoReconnect=true] - Auto-reconnect on disconnect
 * @property {number}  [reconnectDelayMs=5000] - Delay before reconnecting
 * @property {number}  [maxReconnectAttempts=10] - Max reconnect attempts
 * @property {typeof WebSocket} [WebSocket] - Custom WebSocket constructor
 * @property {boolean} [debug=false]           - Print wire-level frames and lifecycle events to console
 * @property {string}  [betterStackToken]      - Better Stack source token (enables remote logging)
 * @property {string}  [betterStackEndpoint]   - Custom Better Stack ingest URL (optional)
 */

export class CTraderClient extends EventEmitter {
  /**
   * @param {CTraderClientOptions} options
   */
  constructor(options = {}) {
    super();

    if (!options.clientId || !options.clientSecret) {
      throw new Error('CTraderClient requires clientId and clientSecret');
    }

    this._clientId     = options.clientId;
    this._clientSecret = options.clientSecret;
    this._wsUrl        = options.wsUrl ?? Hosts[options.env ?? 'live'];
    this._timeoutMs    = options.requestTimeoutMs     ?? 10_000;
    this._heartbeatMs  = options.heartbeatIntervalMs  ?? 10_000;
    this._autoReconnect         = options.autoReconnect         ?? true;
    this._reconnectDelayMs      = options.reconnectDelayMs      ?? 5_000;
    this._maxReconnectAttempts  = options.maxReconnectAttempts  ?? 10;
    this._WSClass      = options.WebSocket ?? (typeof WebSocket !== 'undefined' ? WebSocket : null);
    this._debug        = options.debug ?? false;
    this._betterStackToken    = options.betterStackToken    ?? null;
    this._betterStackEndpoint = options.betterStackEndpoint ?? null;

    /** @type {import('./logger.js').Logger} */
    this._log = NULL_LOGGER;
    /** @type {WebSocket|null} */
    this._ws = null;
    /** @type {import('protobufjs').Root|null} */
    this._protoRoot = null;
    /** @type {Map<string, {resolve: Function, reject: Function, timer: any}>} */
    this._pending = new Map();
    /** @type {any} */
    this._heartbeatTimer = null;
    /** @type {boolean} */
    this._intentionalClose = false;
    /** @type {number} */
    this._reconnectAttempts = 0;
    /** @type {boolean} */
    this._appAuthed = false;
    /**
     * Accounts that have previously been authorised, so we can re-auth them
     * after a reconnect: Map<ctidTraderAccountId, accessToken>
     * @type {Map<string|number, string>}
     */
    this._authorisedAccounts = new Map();
  }

  // ─── Connection management ─────────────────────────────────────────────────

  /**
   * Open the WebSocket connection and authenticate the application.
   * Resolves once the app-level auth handshake completes.
   * @returns {Promise<void>}
   */
  async connect() {
    if (!this._WSClass) {
      throw new Error(
        'No WebSocket implementation found. Pass a `WebSocket` option or use ' +
        'Node.js ≥21 / install the `ws` package.'
      );
    }
    // Load protobuf schema (cached after first call)
    this._protoRoot = await loadProtoRoot();
    // Initialise (or re-initialise) the logger
    this._log = await createLogger({
      consoleDebug:        this._debug,
      betterStackToken:    this._betterStackToken,
      betterStackEndpoint: this._betterStackEndpoint,
    });
    this._intentionalClose = false;
    await this._openWebSocket();
    await this._authApp();
  }

  /**
   * Close the WebSocket connection gracefully.
   * @returns {Promise<void>}
   */
  async disconnect() {
    this._intentionalClose = true;
    this._stopHeartbeat();
    this._rejectAllPending(new Error('Client disconnected'));
    if (this._ws && this._ws.readyState === WebSocket.OPEN) {
      this._ws.close(1000, 'Client requested disconnect');
    }
    this._ws = null;
    this._appAuthed = false;
    this._authorisedAccounts.clear();
    this._log.info('cTrader client disconnected', { wsUrl: this._wsUrl });
    await this._log.flush();
  }

  /**
   * Whether the WebSocket is currently open.
   * @returns {boolean}
   */
  get connected() {
    return this._ws !== null && this._ws.readyState === /* OPEN */ 1;
  }

  // ─── Low-level message transport ──────────────────────────────────────────

  /**
   * @private
   * @returns {Promise<void>}
   */
  _openWebSocket() {
    return new Promise((resolve, reject) => {
      const ws = new this._WSClass(this._wsUrl);
      // cTrader expects binary protobuf WebSocket frames
      ws.binaryType = 'arraybuffer';
      this._ws = ws;

      const onOpen = () => {
        ws.removeEventListener('error', onError);
        this._reconnectAttempts = 0;
        this._startHeartbeat();
        this._log.info('cTrader WebSocket connected', { wsUrl: this._wsUrl });
        this.emit('connected');
        resolve();
      };

      const onError = (err) => {
        ws.removeEventListener('open', onOpen);
        const error = err instanceof Error ? err : new Error(String(err));
        this._log.error('cTrader WebSocket connection failed', { wsUrl: this._wsUrl, error: error.message });
        reject(error);
      };

      ws.addEventListener('open',    onOpen,              { once: true });
      ws.addEventListener('error',   onError,             { once: true });
      ws.addEventListener('message', (e) => this._onMessage(e));
      ws.addEventListener('close',   (e) => this._onClose(e));
    });
  }

  /**
   * @private
   */
  _onMessage(event) {
    // Normalise incoming data to Uint8Array
    let bytes;
    if (event.data instanceof ArrayBuffer) {
      bytes = new Uint8Array(event.data);
    } else if (ArrayBuffer.isView(event.data)) {
      bytes = new Uint8Array(event.data.buffer, event.data.byteOffset, event.data.byteLength);
    } else if (event.data && typeof event.data.arrayBuffer === 'function') {
      // Blob (browser) – fire-and-forget re-entry
      event.data.arrayBuffer().then((ab) =>
        this._onMessage({ data: ab })
      );
      return;
    } else {
      this.emit('error', new Error('Received unexpected message type: ' + typeof event.data));
      return;
    }

    let parsed;
    try {
      parsed = decodeFrame(this._protoRoot, bytes);
    } catch (err) {
      this.emit('error', new Error('Failed to decode protobuf frame: ' + err.message));
      return;
    }

    const { payloadType, clientMsgId, payload = {} } = parsed;

    this._log.debug('← recv', { type: PayloadTypeName[payloadType] ?? payloadType, clientMsgId: clientMsgId ?? null, payload });

    // Heartbeat from server – no action needed
    if (payloadType === HEARTBEAT_PAYLOAD_TYPE) return;

    // If it's an error, reject the pending request (if any) and/or emit error
    if (payloadType === PayloadType.ERROR_RES) {
      const err = new CTraderError(payload.errorCode, payload.description, payload);
      this._log.error('cTrader server error response', { errorCode: payload.errorCode, description: payload.description ?? '' });
      if (clientMsgId && this._pending.has(clientMsgId)) {
        this._resolvePending(clientMsgId, null, err);
      } else {
        this.emit('error', err);
      }
      return;
    }

    // Resolve a pending request if clientMsgId matches
    if (clientMsgId && this._pending.has(clientMsgId)) {
      // Execution events and order-error events carry an errorCode when the
      // order/operation was rejected.  An empty string ("") means success.
      const errCode = payload.errorCode;
      if (errCode) {
        this._resolvePending(
          clientMsgId,
          null,
          new CTraderError(errCode, payload.description, payload),
        );
      } else {
        this._resolvePending(clientMsgId, payload, null);
      }
      // Also emit the event (so streaming listeners can also catch executions etc.)
      const evtName = EVENT_NAME[payloadType];
      if (evtName) this.emit(evtName, payload);
      return;
    }

    // Server-pushed event without an active pending request
    const evtName = EVENT_NAME[payloadType];
    if (evtName) {
      this.emit(evtName, payload);
    } else {
      // Emit by numeric type for forward-compatibility
      this.emit(`payload:${payloadType}`, payload);
    }
  }

  /**
   * @private
   */
  _onClose(event) {
    this._stopHeartbeat();
    this._log.info('cTrader WebSocket closed', { code: event.code, reason: event.reason ?? '' });
    this.emit('disconnected', { code: event.code, reason: event.reason });

    if (!this._intentionalClose && this._autoReconnect) {
      this._scheduleReconnect();
    }
  }

  /**
   * @private
   */
  _scheduleReconnect() {
    if (this._reconnectAttempts >= this._maxReconnectAttempts) {
      const msg = `Max reconnect attempts (${this._maxReconnectAttempts}) reached`;
      this._log.error('cTrader reconnect exhausted', { maxAttempts: this._maxReconnectAttempts, wsUrl: this._wsUrl });
      this.emit('error', new Error(msg));
      return;
    }
    this._reconnectAttempts++;
    const delay = this._reconnectDelayMs * this._reconnectAttempts;
    this._log.warn('cTrader reconnecting', { attempt: this._reconnectAttempts, delayMs: delay, wsUrl: this._wsUrl });
    this.emit('reconnecting', { attempt: this._reconnectAttempts, delayMs: delay });

    setTimeout(async () => {
      try {
        this._rejectAllPending(new Error('Reconnecting'));
        await this._openWebSocket();
        await this._authApp();
        // Re-authorise any previously authorised accounts
        for (const [accountId, accessToken] of this._authorisedAccounts) {
          try {
            await this._request(PayloadType.ACCOUNT_AUTH_REQ, { ctidTraderAccountId: accountId, accessToken });
          } catch (_) { /* best-effort */ }
        }
        this._log.info('cTrader reconnected', { attempt: this._reconnectAttempts, wsUrl: this._wsUrl });
        this.emit('reconnected', { attempt: this._reconnectAttempts });
      } catch (err) {
        this._log.error('cTrader reconnect attempt failed', { attempt: this._reconnectAttempts, error: err.message });
        this.emit('error', err);
        this._scheduleReconnect();
      }
    }, delay);
  }

  /**
   * @private
   */
  _resolvePending(clientMsgId, payload, error) {
    const entry = this._pending.get(clientMsgId);
    if (!entry) return;
    clearTimeout(entry.timer);
    this._pending.delete(clientMsgId);
    if (error) entry.reject(error);
    else entry.resolve(payload);
  }

  /**
   * @private
   */
  _rejectAllPending(error) {
    for (const [id, entry] of this._pending) {
      clearTimeout(entry.timer);
      entry.reject(error);
    }
    this._pending.clear();
  }

  /**
   * Low-level: send a message without waiting for a response.
   * @param {number} payloadType
   * @param {object} [payload]
   * @param {string} [clientMsgId]
   */
  send(payloadType, payload = {}, clientMsgId) {
    if (!this.connected) throw new Error('Not connected');
    if (!this._protoRoot) throw new Error('Protobuf schema not loaded – call connect() first');

    this._log.debug('→ send', { type: PayloadTypeName[payloadType] ?? payloadType, clientMsgId: clientMsgId ?? null, payload });

    const frame = encodeFrame(this._protoRoot, payloadType, payload, clientMsgId);
    // Send as a proper binary buffer so the WebSocket sends a binary frame
    this._ws.send(frame.buffer.slice(frame.byteOffset, frame.byteOffset + frame.byteLength));
  }

  /**
   * @private
   * Send a request and wait for the matching response.
   * @param {number} reqPayloadType
   * @param {object} [payload]
   * @param {number} [timeoutMs]
   * @returns {Promise<object>}
   */
  _request(reqPayloadType, payload = {}, timeoutMs) {
    timeoutMs = timeoutMs ?? this._timeoutMs;
    return new Promise((resolve, reject) => {
      const msgId = uid();
      const timer = setTimeout(() => {
        this._pending.delete(msgId);
        const typeName = PayloadTypeName[reqPayloadType] ?? reqPayloadType;
        this._log.warn('cTrader request timed out', { type: typeName, timeoutMs });
        reject(new Error(`Request timeout after ${timeoutMs}ms (payloadType=${typeName})`));
      }, timeoutMs);

      this._pending.set(msgId, { resolve, reject, timer });
      try {
        this.send(reqPayloadType, payload, msgId);
      } catch (err) {
        clearTimeout(timer);
        this._pending.delete(msgId);
        reject(err);
      }
    });
  }

  // ─── Heartbeat ─────────────────────────────────────────────────────────────

  _startHeartbeat() {
    this._stopHeartbeat();
    this._heartbeatTimer = setInterval(() => {
      if (this.connected) {
        try { this.send(HEARTBEAT_PAYLOAD_TYPE, {}); } catch (_) {}
      }
    }, this._heartbeatMs);
  }

  _stopHeartbeat() {
    if (this._heartbeatTimer) {
      clearInterval(this._heartbeatTimer);
      this._heartbeatTimer = null;
    }
  }

  // ─── Application-level API ─────────────────────────────────────────────────

  /**
   * @private
   */
  async _authApp() {
    await this._request(PayloadType.APPLICATION_AUTH_REQ, {
      clientId:     this._clientId,
      clientSecret: this._clientSecret,
    });
    this._appAuthed = true;
    this._log.info('cTrader application authenticated', { clientId: this._clientId });
  }

  /**
   * Get the server protocol version.
   * @returns {Promise<{version: string}>}
   */
  getVersion() {
    return this._request(PayloadType.VERSION_REQ, {});
  }

  /**
   * Retrieve the list of trading accounts accessible for the given access token.
   * @param {string} accessToken
   * @returns {Promise<{accessToken: string, permissionScope: number, ctidTraderAccount: object[]}>}
   */
  getAccountsByToken(accessToken) {
    return this._request(PayloadType.GET_ACCOUNTS_BY_CTRADER_ACCESS_TOKEN_REQ, { accessToken });
  }

  /**
   * Retrieve the cTID profile for the access token (GDPR-limited).
   * @param {string} accessToken
   * @returns {Promise<{profile: object}>}
   */
  getCtidProfile(accessToken) {
    return this._request(PayloadType.GET_CTID_PROFILE_BY_TOKEN_REQ, { accessToken });
  }

  /**
   * Refresh an OAuth access token using the refresh token.
   * @param {string} refreshToken
   * @returns {Promise<{accessToken: string, tokenType: string, expiresIn: number, refreshToken: string}>}
   */
  refreshToken(refreshToken) {
    return this._request(PayloadType.REFRESH_TOKEN_REQ, { refreshToken });
  }

  // ─── Account-level auth ────────────────────────────────────────────────────

  /**
   * Authorise a trading account session.
   * The account is tracked for automatic re-authorisation after a reconnect.
   * @param {string|number} ctidTraderAccountId
   * @param {string} accessToken
   * @returns {Promise<{ctidTraderAccountId: string|number}>}
   */
  async authorizeAccount(ctidTraderAccountId, accessToken) {
    const res = await this._request(PayloadType.ACCOUNT_AUTH_REQ, {
      ctidTraderAccountId,
      accessToken,
    });
    this._authorisedAccounts.set(ctidTraderAccountId, accessToken);
    this._log.info('cTrader account authorised', { ctidTraderAccountId });
    return res;
  }

  /**
   * Log out a trading account session.
   * @param {string|number} ctidTraderAccountId
   * @returns {Promise<{ctidTraderAccountId: string|number}>}
   */
  async logoutAccount(ctidTraderAccountId) {
    const res = await this._request(PayloadType.ACCOUNT_LOGOUT_REQ, { ctidTraderAccountId });
    this._authorisedAccounts.delete(ctidTraderAccountId);
    return res;
  }

  // ─── Trader / Account info ─────────────────────────────────────────────────

  /**
   * Get trader account details.
   * @param {string|number} ctidTraderAccountId
   * @returns {Promise<{ctidTraderAccountId: string|number, trader: object}>}
   */
  getTrader(ctidTraderAccountId) {
    return this._request(PayloadType.TRADER_REQ, { ctidTraderAccountId });
  }

  /**
   * Get current open positions and pending orders.
   * @param {string|number} ctidTraderAccountId
   * @param {boolean} [returnProtectionOrders=false]
   * @returns {Promise<{position: object[], order: object[]}>}
   */
  reconcile(ctidTraderAccountId, returnProtectionOrders = false) {
    return this._request(PayloadType.RECONCILE_REQ, {
      ctidTraderAccountId,
      returnProtectionOrders,
    });
  }

  /**
   * Get unrealized PnL for all open positions.
   * @param {string|number} ctidTraderAccountId
   * @returns {Promise<{positionUnrealizedPnL: object[], moneyDigits: number}>}
   */
  getPositionUnrealizedPnL(ctidTraderAccountId) {
    return this._request(PayloadType.GET_POSITION_UNREALIZED_PNL_REQ, { ctidTraderAccountId });
  }

  // ─── Symbols / Assets ──────────────────────────────────────────────────────

  /**
   * Get the list of assets for a trading account.
   * @param {string|number} ctidTraderAccountId
   * @returns {Promise<{asset: object[]}>}
   */
  getAssets(ctidTraderAccountId) {
    return this._request(PayloadType.ASSET_LIST_REQ, { ctidTraderAccountId });
  }

  /**
   * Get the list of asset classes for a trading account.
   * @param {string|number} ctidTraderAccountId
   * @returns {Promise<{assetClass: object[]}>}
   */
  getAssetClasses(ctidTraderAccountId) {
    return this._request(PayloadType.ASSET_CLASS_LIST_REQ, { ctidTraderAccountId });
  }

  /**
   * Get the list of tradeable symbols (lightweight) for a trading account.
   * @param {string|number} ctidTraderAccountId
   * @param {boolean} [includeArchivedSymbols=false]
   * @returns {Promise<{symbol: object[], archivedSymbol: object[]}>}
   */
  getSymbols(ctidTraderAccountId, includeArchivedSymbols = false) {
    return this._request(PayloadType.SYMBOLS_LIST_REQ, {
      ctidTraderAccountId,
      includeArchivedSymbols,
    });
  }

  /**
   * Get full symbol details by ID(s).
   * @param {string|number} ctidTraderAccountId
   * @param {number[]} symbolIds
   * @returns {Promise<{symbol: object[], archivedSymbol: object[]}>}
   */
  getSymbolsById(ctidTraderAccountId, symbolIds) {
    return this._request(PayloadType.SYMBOL_BY_ID_REQ, {
      ctidTraderAccountId,
      symbolId: Array.isArray(symbolIds) ? symbolIds : [symbolIds],
    });
  }

  /**
   * Get symbol categories for a trading account.
   * @param {string|number} ctidTraderAccountId
   * @returns {Promise<{symbolCategory: object[]}>}
   */
  getSymbolCategories(ctidTraderAccountId) {
    return this._request(PayloadType.SYMBOL_CATEGORY_REQ, { ctidTraderAccountId });
  }

  /**
   * Get a conversion chain between two assets.
   * @param {string|number} ctidTraderAccountId
   * @param {number} firstAssetId
   * @param {number} lastAssetId
   * @returns {Promise<{symbol: object[]}>}
   */
  getSymbolsForConversion(ctidTraderAccountId, firstAssetId, lastAssetId) {
    return this._request(PayloadType.SYMBOLS_FOR_CONVERSION_REQ, {
      ctidTraderAccountId,
      firstAssetId,
      lastAssetId,
    });
  }

  // ─── Trading operations ────────────────────────────────────────────────────

  /**
   * Place a new order.
   *
   * @param {string|number} ctidTraderAccountId
   * @param {object} params
   * @param {number}  params.symbolId
   * @param {number}  params.orderType     - Use `OrderType.*`
   * @param {number}  params.tradeSide     - Use `TradeSide.*` (BUY=1, SELL=2)
   * @param {number}  params.volume        - In 0.01 units (e.g. 100000 = 1 lot)
   * @param {number}  [params.limitPrice]  - For LIMIT orders
   * @param {number}  [params.stopPrice]   - For STOP / STOP_LIMIT orders
   * @param {number}  [params.timeInForce] - Use `TimeInForce.*`
   * @param {number}  [params.expirationTimestamp] - ms Unix for GTD orders
   * @param {number}  [params.stopLoss]    - Absolute SL price
   * @param {number}  [params.takeProfit]  - Absolute TP price
   * @param {boolean} [params.trailingStopLoss]
   * @param {boolean} [params.guaranteedStopLoss]
   * @param {number}  [params.relativeStopLoss]   - In 1/100000 price units
   * @param {number}  [params.relativeTakeProfit]  - In 1/100000 price units
   * @param {number}  [params.slippageInPoints]
   * @param {number}  [params.baseSlippagePrice]
   * @param {string}  [params.label]
   * @param {string}  [params.comment]
   * @param {string}  [params.clientOrderId]
   * @param {number}  [params.positionId]
   * @param {number}  [params.stopTriggerMethod]
   * @returns {Promise<object>} ProtoOAExecutionEvent payload
   */
  newOrder(ctidTraderAccountId, params) {
    return this._request(PayloadType.NEW_ORDER_REQ, {
      ctidTraderAccountId,
      ...params,
    });
  }

  /**
   * Cancel a pending order.
   * @param {string|number} ctidTraderAccountId
   * @param {number} orderId
   * @returns {Promise<object>} ProtoOAExecutionEvent payload
   */
  cancelOrder(ctidTraderAccountId, orderId) {
    return this._request(PayloadType.CANCEL_ORDER_REQ, {
      ctidTraderAccountId,
      orderId,
    });
  }

  /**
   * Amend a pending order.
   * @param {string|number} ctidTraderAccountId
   * @param {number} orderId
   * @param {object} params - Fields to amend (volume, limitPrice, stopPrice, stopLoss, takeProfit, …)
   * @returns {Promise<object>} ProtoOAExecutionEvent payload
   */
  amendOrder(ctidTraderAccountId, orderId, params) {
    return this._request(PayloadType.AMEND_ORDER_REQ, {
      ctidTraderAccountId,
      orderId,
      ...params,
    });
  }

  /**
   * Amend Stop Loss and / or Take Profit of an open position.
   * @param {string|number} ctidTraderAccountId
   * @param {number} positionId
   * @param {object} params
   * @param {number}  [params.stopLoss]
   * @param {number}  [params.takeProfit]
   * @param {boolean} [params.trailingStopLoss]
   * @param {boolean} [params.guaranteedStopLoss]
   * @param {number}  [params.stopLossTriggerMethod]
   * @returns {Promise<object>} ProtoOAExecutionEvent payload
   */
  amendPositionSltp(ctidTraderAccountId, positionId, params) {
    return this._request(PayloadType.AMEND_POSITION_SLTP_REQ, {
      ctidTraderAccountId,
      positionId,
      ...params,
    });
  }

  /**
   * Close (or partially close) an open position.
   * @param {string|number} ctidTraderAccountId
   * @param {number} positionId
   * @param {number} volume - Volume to close in 0.01 units
   * @returns {Promise<object>} ProtoOAExecutionEvent payload
   */
  closePosition(ctidTraderAccountId, positionId, volume) {
    return this._request(PayloadType.CLOSE_POSITION_REQ, {
      ctidTraderAccountId,
      positionId,
      volume,
    });
  }

  // ─── Market data subscriptions ────────────────────────────────────────────

  /**
   * Subscribe to spot price updates for one or more symbols.
   * Spot data arrives via the `spot` event.
   * @param {string|number} ctidTraderAccountId
   * @param {number[]} symbolIds
   * @param {boolean} [subscribeToSpotTimestamp=false]
   * @returns {Promise<object>}
   */
  subscribeSpots(ctidTraderAccountId, symbolIds, subscribeToSpotTimestamp = false) {
    return this._request(PayloadType.SUBSCRIBE_SPOTS_REQ, {
      ctidTraderAccountId,
      symbolId: Array.isArray(symbolIds) ? symbolIds : [symbolIds],
      subscribeToSpotTimestamp,
    });
  }

  /**
   * Unsubscribe from spot price updates for one or more symbols.
   * @param {string|number} ctidTraderAccountId
   * @param {number[]} symbolIds
   * @returns {Promise<object>}
   */
  unsubscribeSpots(ctidTraderAccountId, symbolIds) {
    return this._request(PayloadType.UNSUBSCRIBE_SPOTS_REQ, {
      ctidTraderAccountId,
      symbolId: Array.isArray(symbolIds) ? symbolIds : [symbolIds],
    });
  }

  /**
   * Subscribe to live trend bar updates for a symbol.
   * Requires an active spot subscription for the symbol.
   * Live bars arrive embedded in `spot` events.
   * @param {string|number} ctidTraderAccountId
   * @param {number} symbolId
   * @param {number} period - Use `TrendbarPeriod.*`
   * @returns {Promise<object>}
   */
  subscribeLiveTrendbar(ctidTraderAccountId, symbolId, period) {
    return this._request(PayloadType.SUBSCRIBE_LIVE_TRENDBAR_REQ, {
      ctidTraderAccountId,
      symbolId,
      period,
    });
  }

  /**
   * Unsubscribe from live trend bar updates.
   * @param {string|number} ctidTraderAccountId
   * @param {number} symbolId
   * @param {number} period
   * @returns {Promise<object>}
   */
  unsubscribeLiveTrendbar(ctidTraderAccountId, symbolId, period) {
    return this._request(PayloadType.UNSUBSCRIBE_LIVE_TRENDBAR_REQ, {
      ctidTraderAccountId,
      symbolId,
      period,
    });
  }

  /**
   * Subscribe to Depth of Market updates for one or more symbols.
   * DOM changes arrive via the `depth` event.
   * @param {string|number} ctidTraderAccountId
   * @param {number[]} symbolIds
   * @returns {Promise<object>}
   */
  subscribeDepthQuotes(ctidTraderAccountId, symbolIds) {
    return this._request(PayloadType.SUBSCRIBE_DEPTH_QUOTES_REQ, {
      ctidTraderAccountId,
      symbolId: Array.isArray(symbolIds) ? symbolIds : [symbolIds],
    });
  }

  /**
   * Unsubscribe from Depth of Market updates.
   * @param {string|number} ctidTraderAccountId
   * @param {number[]} symbolIds
   * @returns {Promise<object>}
   */
  unsubscribeDepthQuotes(ctidTraderAccountId, symbolIds) {
    return this._request(PayloadType.UNSUBSCRIBE_DEPTH_QUOTES_REQ, {
      ctidTraderAccountId,
      symbolId: Array.isArray(symbolIds) ? symbolIds : [symbolIds],
    });
  }

  // ─── Historical market data ────────────────────────────────────────────────

  /**
   * Get historical OHLCV trend bars.
   * @param {string|number} ctidTraderAccountId
   * @param {object} params
   * @param {number}  params.symbolId
   * @param {number}  params.period          - Use `TrendbarPeriod.*`
   * @param {number}  [params.fromTimestamp] - Unix ms
   * @param {number}  [params.toTimestamp]   - Unix ms
   * @param {number}  [params.count]         - Max bars to return (from toTimestamp)
   * @returns {Promise<{trendbar: object[], period: number, hasMore: boolean}>}
   */
  getTrendbars(ctidTraderAccountId, params) {
    return this._request(PayloadType.GET_TRENDBARS_REQ, {
      ctidTraderAccountId,
      ...params,
    });
  }

  /**
   * Get historical tick data for a symbol.
   * @param {string|number} ctidTraderAccountId
   * @param {object} params
   * @param {number}  params.symbolId
   * @param {number}  params.type            - Use `QuoteType.*` (BID=1, ASK=2)
   * @param {number}  [params.fromTimestamp] - Unix ms
   * @param {number}  [params.toTimestamp]   - Unix ms
   * @returns {Promise<{tickData: object[], hasMore: boolean}>}
   */
  getTickData(ctidTraderAccountId, params) {
    return this._request(PayloadType.GET_TICKDATA_REQ, {
      ctidTraderAccountId,
      ...params,
    });
  }

  // ─── Historical trade data ─────────────────────────────────────────────────

  /**
   * Get historical deals (executions).
   * @param {string|number} ctidTraderAccountId
   * @param {object} [params]
   * @param {number}  [params.fromTimestamp] - Unix ms
   * @param {number}  [params.toTimestamp]   - Unix ms
   * @param {number}  [params.maxRows]
   * @returns {Promise<{deal: object[], hasMore: boolean}>}
   */
  getDealList(ctidTraderAccountId, params = {}) {
    return this._request(PayloadType.DEAL_LIST_REQ, {
      ctidTraderAccountId,
      ...params,
    });
  }

  /**
   * Get deals related to a specific position.
   * @param {string|number} ctidTraderAccountId
   * @param {number} positionId
   * @param {object} [params]
   * @param {number}  [params.fromTimestamp]
   * @param {number}  [params.toTimestamp]
   * @returns {Promise<{deal: object[], hasMore: boolean}>}
   */
  getDealListByPositionId(ctidTraderAccountId, positionId, params = {}) {
    return this._request(PayloadType.DEAL_LIST_BY_POSITION_ID_REQ, {
      ctidTraderAccountId,
      positionId,
      ...params,
    });
  }

  /**
   * Get sets of deals that were offset by or offsetting a specific deal.
   * @param {string|number} ctidTraderAccountId
   * @param {number} dealId
   * @returns {Promise<{offsetBy: object[], offsetting: object[]}>}
   */
  getDealOffsetList(ctidTraderAccountId, dealId) {
    return this._request(PayloadType.DEAL_OFFSET_LIST_REQ, {
      ctidTraderAccountId,
      dealId,
    });
  }

  /**
   * Get historical orders filtered by time range.
   * @param {string|number} ctidTraderAccountId
   * @param {object} [params]
   * @param {number}  [params.fromTimestamp]
   * @param {number}  [params.toTimestamp]
   * @returns {Promise<{order: object[], hasMore: boolean}>}
   */
  getOrderList(ctidTraderAccountId, params = {}) {
    return this._request(PayloadType.ORDER_LIST_REQ, {
      ctidTraderAccountId,
      ...params,
    });
  }

  /**
   * Get orders related to a specific position.
   * @param {string|number} ctidTraderAccountId
   * @param {number} positionId
   * @param {object} [params]
   * @param {number}  [params.fromTimestamp]
   * @param {number}  [params.toTimestamp]
   * @returns {Promise<{order: object[], hasMore: boolean}>}
   */
  getOrderListByPositionId(ctidTraderAccountId, positionId, params = {}) {
    return this._request(PayloadType.ORDER_LIST_BY_POSITION_ID_REQ, {
      ctidTraderAccountId,
      positionId,
      ...params,
    });
  }

  /**
   * Get an order and all its related deals.
   * @param {string|number} ctidTraderAccountId
   * @param {number} orderId
   * @returns {Promise<{order: object, deal: object[]}>}
   */
  getOrderDetails(ctidTraderAccountId, orderId) {
    return this._request(PayloadType.ORDER_DETAILS_REQ, {
      ctidTraderAccountId,
      orderId,
    });
  }

  /**
   * Get deposit / withdrawal history.
   * Maximum time window is 1 week (604 800 000 ms).
   * @param {string|number} ctidTraderAccountId
   * @param {number} fromTimestamp - Unix ms
   * @param {number} toTimestamp   - Unix ms
   * @returns {Promise<{depositWithdraw: object[]}>}
   */
  getCashFlowHistory(ctidTraderAccountId, fromTimestamp, toTimestamp) {
    return this._request(PayloadType.CASH_FLOW_HISTORY_LIST_REQ, {
      ctidTraderAccountId,
      fromTimestamp,
      toTimestamp,
    });
  }

  // ─── Margin & leverage ─────────────────────────────────────────────────────

  /**
   * Compute expected margin for given volumes before placing an order.
   * @param {string|number} ctidTraderAccountId
   * @param {number}   symbolId
   * @param {number[]} volumes - Array of volumes in 0.01 units
   * @returns {Promise<{margin: object[], moneyDigits: number}>}
   */
  getExpectedMargin(ctidTraderAccountId, symbolId, volumes) {
    return this._request(PayloadType.EXPECTED_MARGIN_REQ, {
      ctidTraderAccountId,
      symbolId,
      volume: Array.isArray(volumes) ? volumes : [volumes],
    });
  }

  /**
   * Get margin call threshold list for an account.
   * @param {string|number} ctidTraderAccountId
   * @returns {Promise<{marginCall: object[]}>}
   */
  getMarginCalls(ctidTraderAccountId) {
    return this._request(PayloadType.MARGIN_CALL_LIST_REQ, { ctidTraderAccountId });
  }

  /**
   * Update a margin call threshold.
   * @param {string|number} ctidTraderAccountId
   * @param {object} marginCall - {marginCallType, marginLevelThreshold}
   * @returns {Promise<{}>}
   */
  updateMarginCall(ctidTraderAccountId, marginCall) {
    return this._request(PayloadType.MARGIN_CALL_UPDATE_REQ, {
      ctidTraderAccountId,
      marginCall,
    });
  }

  /**
   * Get a dynamic leverage definition by ID.
   * @param {string|number} ctidTraderAccountId
   * @param {number} leverageId
   * @returns {Promise<{leverage: object}>}
   */
  getDynamicLeverage(ctidTraderAccountId, leverageId) {
    return this._request(PayloadType.GET_DYNAMIC_LEVERAGE_REQ, {
      ctidTraderAccountId,
      leverageId,
    });
  }

  // ─── Order-type convenience wrappers ─────────────────────────────────────

  /**
   * Place a market order.
   * @param {string|number} ctidTraderAccountId
   * @param {number} symbolId
   * @param {number} tradeSide  - TradeSide.BUY | TradeSide.SELL
   * @param {number} volume     - In 0.01 units (1 lot = 100 000; use lotsToVolume)
   * @param {object} [params]   - Additional NewOrderParams (stopLoss, takeProfit, label, …)
   * @returns {Promise<object>} ExecutionEvent
   */
  marketOrder(ctidTraderAccountId, symbolId, tradeSide, volume, params = {}) {
    return this.newOrder(ctidTraderAccountId, {
      symbolId,
      orderType: OrderType.MARKET,
      tradeSide,
      volume,
      ...params,
    });
  }

  /**
   * Place a limit order (GTC by default).
   * @param {string|number} ctidTraderAccountId
   * @param {number} symbolId
   * @param {number} tradeSide
   * @param {number} volume
   * @param {number} limitPrice  - In raw integer units; use {@link CTraderClient.priceToRaw}
   * @param {object} [params]    - Additional NewOrderParams (stopLoss, timeInForce, label, …)
   * @returns {Promise<object>} ExecutionEvent
   */
  limitOrder(ctidTraderAccountId, symbolId, tradeSide, volume, limitPrice, params = {}) {
    return this.newOrder(ctidTraderAccountId, {
      symbolId,
      orderType:   OrderType.LIMIT,
      tradeSide,
      volume,
      limitPrice,
      timeInForce: TimeInForce.GOOD_TILL_CANCEL,
      ...params,
    });
  }

  /**
   * Place a stop order (GTC by default).
   * @param {string|number} ctidTraderAccountId
   * @param {number} symbolId
   * @param {number} tradeSide
   * @param {number} volume
   * @param {number} stopPrice  - In raw integer units; use {@link CTraderClient.priceToRaw}
   * @param {object} [params]   - Additional NewOrderParams
   * @returns {Promise<object>} ExecutionEvent
   */
  stopOrder(ctidTraderAccountId, symbolId, tradeSide, volume, stopPrice, params = {}) {
    return this.newOrder(ctidTraderAccountId, {
      symbolId,
      orderType:   OrderType.STOP,
      tradeSide,
      volume,
      stopPrice,
      timeInForce: TimeInForce.GOOD_TILL_CANCEL,
      ...params,
    });
  }

  /**
   * Place a market-range order (slippage-capped market order).
   * Fills at `baseSlippagePrice` ± `slippageInPoints`; rejected outside the band.
   * @param {string|number} ctidTraderAccountId
   * @param {number} symbolId
   * @param {number} tradeSide
   * @param {number} volume
   * @param {number} baseSlippagePrice  - Reference price (raw)
   * @param {number} slippageInPoints   - Max deviation in raw price units
   * @param {object} [params]
   * @returns {Promise<object>} ExecutionEvent
   */
  marketRangeOrder(
    ctidTraderAccountId,
    symbolId,
    tradeSide,
    volume,
    baseSlippagePrice,
    slippageInPoints,
    params = {},
  ) {
    return this.newOrder(ctidTraderAccountId, {
      symbolId,
      orderType:        OrderType.MARKET_RANGE,
      tradeSide,
      volume,
      baseSlippagePrice,
      slippageInPoints,
      ...params,
    });
  }

  /**
   * Place a stop-limit order (pending stop that becomes a market-range when triggered, GTC).
   * @param {string|number} ctidTraderAccountId
   * @param {number} symbolId
   * @param {number} tradeSide
   * @param {number} volume
   * @param {number} stopPrice         - Trigger price (raw)
   * @param {number} slippageInPoints  - Slippage tolerance once triggered (raw points)
   * @param {object} [params]
   * @returns {Promise<object>} ExecutionEvent
   */
  stopLimitOrder(
    ctidTraderAccountId,
    symbolId,
    tradeSide,
    volume,
    stopPrice,
    slippageInPoints,
    params = {},
  ) {
    return this.newOrder(ctidTraderAccountId, {
      symbolId,
      orderType:       OrderType.STOP_LIMIT,
      tradeSide,
      volume,
      stopPrice,
      slippageInPoints,
      timeInForce:     TimeInForce.GOOD_TILL_CANCEL,
      ...params,
    });
  }

  // ─── Position management helpers ──────────────────────────────────────────

  /**
   * Amend the stop-loss and/or take-profit of an open position.
   * Thin wrapper around {@link amendPositionSltp}; only supplied keys are sent.
   *
   * @param {string|number} ctidTraderAccountId
   * @param {number} positionId
   * @param {object} params
   * @param {number}  [params.stopLoss]              - Absolute SL as a float price (e.g. 58340.50), same units as market price
   * @param {number}  [params.takeProfit]            - Absolute TP as a float price (e.g. 71304.28)
   * @param {boolean} [params.trailingStopLoss]
   * @param {boolean} [params.guaranteedStopLoss]
   * @param {number}  [params.stopLossTriggerMethod]
   * @returns {Promise<object>} ExecutionEvent
   */
  setSlTp(ctidTraderAccountId, positionId, params) {
    return this.amendPositionSltp(ctidTraderAccountId, positionId, params);
  }

  /**
   * Set stop-loss and/or take-profit as pip distances from an entry price.
   *
   * Distances are always positive; direction is derived from `tradeSide`:
   *  - BUY:  SL = entry − slPips × pipSize,  TP = entry + tpPips × pipSize
   *  - SELL: SL = entry + slPips × pipSize,  TP = entry − tpPips × pipSize
   *
   * Obtain `entryRaw` from `position.entryPrice` and `pipPosition` from
   * `symbol.pipPosition` (full symbol detail via {@link getSymbolDetail}).
   *
   * @param {string|number} ctidTraderAccountId
   * @param {number} positionId
   * @param {number} entryRaw     - Entry price in raw integer units (×100 000)
   * @param {number} tradeSide    - TradeSide.BUY | TradeSide.SELL
   * @param {number} pipPosition  - Symbol pipPosition from full symbol detail
   * @param {object} [opts]
   * @param {number}  [opts.slPips]           - SL distance in pips (positive, ≥ 0)
   * @param {number}  [opts.tpPips]           - TP distance in pips (positive, ≥ 0)
   * @param {boolean} [opts.trailingStopLoss]
   * @param {boolean} [opts.guaranteedStopLoss]
   * @returns {Promise<object>} ExecutionEvent
   */
  setSlTpInPips(ctidTraderAccountId, positionId, entryRaw, tradeSide, pipPosition, opts = {}) {
    const { slPips, tpPips, ...rest } = opts;
    const sltp = CTraderClient.slTpFromPips(entryRaw, { slPips, tpPips, tradeSide, pipPosition });
    // amendPositionSltp expects float prices (e.g. 58340.50), not raw integers.
    return this.amendPositionSltp(ctidTraderAccountId, positionId, {
      ...(sltp.stopLoss   !== undefined ? { stopLoss:   CTraderClient.normalizePrice(sltp.stopLoss)   } : {}),
      ...(sltp.takeProfit !== undefined ? { takeProfit: CTraderClient.normalizePrice(sltp.takeProfit) } : {}),
      ...rest,
    });
  }

  /**
   * Close an open position, specifying the volume in lots.
   * Convenience wrapper that calls {@link lotsToVolume} then {@link closePosition}.
   * @param {string|number} ctidTraderAccountId
   * @param {number} positionId
   * @param {number} lots  - e.g. 1.0 = 100 000 raw volume
   * @returns {Promise<object>} ExecutionEvent
   */
  closePositionByLots(ctidTraderAccountId, positionId, lots) {
    return this.closePosition(ctidTraderAccountId, positionId, CTraderClient.lotsToVolume(lots));
  }

  /**
   * Partially (or fully) close an open position by percentage of its current volume.
   * The resulting close volume is rounded to the nearest whole raw unit.
   *
   * @param {string|number} ctidTraderAccountId
   * @param {number} positionId
   * @param {number} currentVolume  - Current full volume of the position in raw units
   * @param {number} percent        - Percentage to close, 0 < percent ≤ 100
   * @returns {Promise<object>} ExecutionEvent
   */
  closePositionByPercent(ctidTraderAccountId, positionId, currentVolume, percent) {
    if (percent <= 0 || percent > 100) {
      throw new Error('percent must be in the range (0, 100]');
    }
    const closeVolume = Math.round(currentVolume * percent / 100);
    return this.closePosition(ctidTraderAccountId, positionId, closeVolume);
  }

  /**
   * Close *all* currently open positions for an account at full volume.
   * Internally calls {@link reconcile} then iterates and closes each position.
   *
   * @param {string|number} ctidTraderAccountId
   * @returns {Promise<object[]>} Array of ExecutionEvent results, one per closed position
   */
  async closeAllPositions(ctidTraderAccountId) {
    const { position: positions } = await this.reconcile(ctidTraderAccountId);
    const results = [];
    for (const pos of positions) {
      const volume = pos.tradeData?.volume ?? pos.volume;
      if (volume == null) continue;
      results.push(await this.closePosition(ctidTraderAccountId, pos.positionId, volume));
    }
    return results;
  }

  // ─── Symbol resolution helpers ────────────────────────────────────────────

  /**
   * Resolve a symbol by display name (e.g. `'BTCUSD'`) to its {@link LightSymbol} entry.
   * Name matching is case-insensitive.
   *
   * @param {string|number} ctidTraderAccountId
   * @param {string} symbolName  - e.g. `'EURUSD'`, `'BTCUSD'`
   * @returns {Promise<object>} LightSymbol (contains symbolId, baseAssetId, quoteAssetId, …)
   * @throws {Error} if the symbol is not found in the account's symbol list
   */
  async resolveSymbol(ctidTraderAccountId, symbolName) {
    const { symbol: symbols } = await this.getSymbols(ctidTraderAccountId);
    const upper = symbolName.toUpperCase();
    const found = symbols.find(
      (s) => (s.symbolName ?? s.name ?? '').toUpperCase() === upper,
    );
    if (!found) {
      throw new Error(
        `Symbol '${symbolName}' not found. First 10 available: ` +
        symbols.slice(0, 10).map((s) => s.symbolName ?? s.name).join(', '),
      );
    }
    return found;
  }

  /**
   * Get full detail for a single symbol by its numeric ID.
   * Convenience wrapper around {@link getSymbolsById} that unwraps the array.
   *
   * The full symbol detail (`OASymbol`) contains fields such as `pipPosition`,
   * `digits`, `minVolume`, `maxVolume`, `stepVolume`, and leverage data that
   * are NOT present on the lightweight symbol list from {@link getSymbols}.
   *
   * @param {string|number} ctidTraderAccountId
   * @param {number} symbolId
   * @returns {Promise<object>} OASymbol
   * @throws {Error} if the symbol is not found
   */
  async getSymbolDetail(ctidTraderAccountId, symbolId) {
    const res = await this.getSymbolsById(ctidTraderAccountId, [symbolId]);
    const sym = res.symbol?.[0];
    if (!sym) throw new Error(`Symbol ID ${symbolId} not found`);
    return sym;
  }

  // ─── Convenience helpers ──────────────────────────────────────────────────

  /**
   * Price normalisation helper: convert the raw integer price (1/100000 units)
   * returned by the API into a human-readable float.
   * @param {number} rawPrice - e.g. 198000 → 1.98
   * @returns {number}
   */
  static normalizePrice(rawPrice) {
    return rawPrice / 100_000;
  }

  /**
   * Convert a human-readable float price to raw integer units (×100 000, rounded).
   * Inverse of {@link normalizePrice}.
   * @param {number} price - e.g. 1.98 → 198000 | 64823.98 → 6482398000
   * @returns {number}
   */
  static priceToRaw(price) {
    return Math.round(price * 100_000);
  }

  /**
   * Convert a pip count to the equivalent raw price-unit delta.
   *
   * Formula: `pips × 10^(5 − pipPosition)`
   *
   * `pipPosition` comes from the full symbol detail (`OASymbol.pipPosition`):
   *  - EURUSD: pipPosition=4 → 1 pip = 10  raw = 0.0001 EUR
   *  - USDJPY: pipPosition=2 → 1 pip = 1000 raw = 0.01 JPY
   *  - BTCUSD: pipPosition=1 → 1 pip = 10000 raw = $0.10
   *
   * @param {number} pips
   * @param {number} pipPosition  - OASymbol.pipPosition
   * @returns {number}
   */
  static pipsToRaw(pips, pipPosition) {
    return Math.round(pips * Math.pow(10, 5 - pipPosition));
  }

  /**
   * Convert a raw price delta back to pips.
   * Inverse of {@link pipsToRaw}.
   * @param {number} rawDelta
   * @param {number} pipPosition
   * @returns {number}
   */
  static rawToPips(rawDelta, pipPosition) {
    return rawDelta / Math.pow(10, 5 - pipPosition);
  }

  /**
   * Volume normalisation: raw API volumes are in 0.01 units.
   * 100 000 raw = 1 lot = 100 000 units.
   * @param {number} rawVolume - e.g. 100000 → 1 lot
   * @returns {number}
   */
  static normalizeLots(rawVolume) {
    return rawVolume / 100_000;
  }

  /**
   * Convert lots to the raw API volume.
   * @param {number} lots
   * @returns {number}
   */
  static lotsToVolume(lots) {
    return Math.round(lots * 100_000);
  }

  /**
   * Apply the `moneyDigits` exponent to a monetary value returned by the API.
   * @param {number} rawValue
   * @param {number} moneyDigits
   * @returns {number}
   */
  static normalizeMoneyValue(rawValue, moneyDigits) {
    return rawValue / Math.pow(10, moneyDigits);
  }

  /**
   * Convert a human-readable monetary amount to its raw API representation.
   * Inverse of {@link normalizeMoneyValue}.
   * @param {number} amount
   * @param {number} moneyDigits
   * @returns {number}
   */
  static moneyToRaw(amount, moneyDigits) {
    return Math.round(amount * Math.pow(10, moneyDigits));
  }

  /**
   * Compute absolute stop-loss and take-profit raw prices from pip distances.
   *
   * Distances are always supplied as positive pip counts.
   * The correct directional sign is applied based on `tradeSide`:
   *  - BUY:  SL = entry − slPips × pipSize,  TP = entry + tpPips × pipSize
   *  - SELL: SL = entry + slPips × pipSize,  TP = entry − tpPips × pipSize
   *
   * @param {number} entryRaw  - Entry price in raw integer units
   * @param {object} [opts]
   * @param {number}  [opts.slPips=0]        - SL distance in pips (positive)
   * @param {number}  [opts.tpPips=0]        - TP distance in pips (positive)
   * @param {number}  [opts.tradeSide=1]     - TradeSide.BUY(1) or SELL(2)
   * @param {number}  [opts.pipPosition=4]   - Symbol pipPosition from OASymbol
   * @returns {{ stopLoss: number|undefined, takeProfit: number|undefined }}
   */
  static slTpFromPips(entryRaw, {
    slPips      = 0,
    tpPips      = 0,
    tradeSide   = TradeSide.BUY,
    pipPosition = 4,
  } = {}) {
    const pipSize = Math.pow(10, 5 - pipPosition);
    const isSell  = tradeSide === TradeSide.SELL;
    return {
      stopLoss:   slPips > 0 ? Math.round(entryRaw + (isSell ? 1 : -1) * slPips  * pipSize) : undefined,
      takeProfit: tpPips > 0 ? Math.round(entryRaw + (isSell ? -1 : 1) * tpPips * pipSize) : undefined,
    };
  }
}
