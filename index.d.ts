/**
 * ctrader-js  –  TypeScript declarations
 *
 * Covers every public API in CTraderClient, all enums / constants,
 * the Better Stack logging layer, and the EventEmitter base class.
 *
 * Reference: https://help.ctrader.com/open-api/messages/
 */

// ─── EventEmitter ─────────────────────────────────────────────────────────────

export declare class EventEmitter {
  on(event: string, listener: (...args: any[]) => void): this;
  once(event: string, listener: (...args: any[]) => void): this;
  off(event: string, listener: (...args: any[]) => void): this;
  emit(event: string, ...args: any[]): void;
}

// ─── Logger (Better Stack integration) ───────────────────────────────────────

export declare class Logger {
  debug(msg: string, ctx?: Record<string, unknown>): void;
  info(msg: string,  ctx?: Record<string, unknown>): void;
  warn(msg: string,  ctx?: Record<string, unknown>): void;
  error(msg: string, ctx?: Record<string, unknown>): void;
  /** Flush any buffered log entries to Better Stack. Call before process exit. */
  flush(): Promise<void>;
  /** true when a Better Stack token is configured and @logtail/node is loaded. */
  readonly isBetterStackEnabled: boolean;
}

/** No-op logger placeholder (used before connect() resolves). */
export declare const NULL_LOGGER: Logger;

export interface CreateLoggerOptions {
  /** Print debug/info to stdout. @default false */
  consoleDebug?: boolean;
  /** Better Stack source token (requires @logtail/node to be installed). */
  betterStackToken?: string;
  /** Custom ingest endpoint, e.g. https://in.logs.betterstack.com */
  betterStackEndpoint?: string;
}

export declare function createLogger(opts?: CreateLoggerOptions): Promise<Logger>;

// ─── CTraderError ─────────────────────────────────────────────────────────────

export declare class CTraderError extends Error {
  readonly errorCode: string;
  readonly description: string | undefined;
  readonly raw: object | undefined;
  constructor(errorCode: string, description?: string, raw?: object);
}

// ──────────────────────────────────────────────────────────────────────────────
// Constant enums
// Values match https://github.com/spotware/openapi-proto-messages
// ──────────────────────────────────────────────────────────────────────────────

export declare const HEARTBEAT_PAYLOAD_TYPE: 51;

export declare const PayloadType: Readonly<{
  // Auth
  APPLICATION_AUTH_REQ:             2100;
  APPLICATION_AUTH_RES:             2101;
  ACCOUNT_AUTH_REQ:                 2102;
  ACCOUNT_AUTH_RES:                 2103;
  // Version
  VERSION_REQ:                      2104;
  VERSION_RES:                      2105;
  // Trading operations
  NEW_ORDER_REQ:                    2106;
  TRAILING_SL_CHANGED_EVENT:        2107;
  CANCEL_ORDER_REQ:                 2108;
  AMEND_ORDER_REQ:                  2109;
  AMEND_POSITION_SLTP_REQ:         2110;
  CLOSE_POSITION_REQ:               2111;
  // Assets / Symbols
  ASSET_LIST_REQ:                   2112;
  ASSET_LIST_RES:                   2113;
  SYMBOLS_LIST_REQ:                 2114;
  SYMBOLS_LIST_RES:                 2115;
  SYMBOL_BY_ID_REQ:                 2116;
  SYMBOL_BY_ID_RES:                 2117;
  SYMBOLS_FOR_CONVERSION_REQ:       2118;
  SYMBOLS_FOR_CONVERSION_RES:       2119;
  SYMBOL_CHANGED_EVENT:             2120;
  // Trader / Account
  TRADER_REQ:                       2121;
  TRADER_RES:                       2122;
  TRADER_UPDATE_EVENT:              2123;
  // Positions / Orders
  RECONCILE_REQ:                    2124;
  RECONCILE_RES:                    2125;
  EXECUTION_EVENT:                  2126;
  // Spot subscriptions
  SUBSCRIBE_SPOTS_REQ:              2127;
  SUBSCRIBE_SPOTS_RES:              2128;
  UNSUBSCRIBE_SPOTS_REQ:            2129;
  UNSUBSCRIBE_SPOTS_RES:            2130;
  SPOT_EVENT:                       2131;
  // Order errors / Deals
  ORDER_ERROR_EVENT:                2132;
  DEAL_LIST_REQ:                    2133;
  DEAL_LIST_RES:                    2134;
  // Live trendbar subscriptions
  SUBSCRIBE_LIVE_TRENDBAR_REQ:      2135;
  UNSUBSCRIBE_LIVE_TRENDBAR_REQ:    2136;
  // Historical bars / ticks
  GET_TRENDBARS_REQ:                2137;
  GET_TRENDBARS_RES:                2138;
  // Margin
  EXPECTED_MARGIN_REQ:              2139;
  EXPECTED_MARGIN_RES:              2140;
  MARGIN_CHANGED_EVENT:             2141;
  // Generic error
  ERROR_RES:                        2142;
  // Cash flow
  CASH_FLOW_HISTORY_LIST_REQ:       2143;
  CASH_FLOW_HISTORY_LIST_RES:       2144;
  // Tick data
  GET_TICKDATA_REQ:                 2145;
  GET_TICKDATA_RES:                 2146;
  // Connection events
  ACCOUNTS_TOKEN_INVALIDATED_EVENT: 2147;
  CLIENT_DISCONNECT_EVENT:          2148;
  // Account list
  GET_ACCOUNTS_BY_CTRADER_ACCESS_TOKEN_REQ: 2149;
  GET_ACCOUNTS_BY_CTRADER_ACCESS_TOKEN_RES: 2150;
  // cTID profile
  GET_CTID_PROFILE_BY_TOKEN_REQ:    2151;
  GET_CTID_PROFILE_BY_TOKEN_RES:    2152;
  // Asset classes
  ASSET_CLASS_LIST_REQ:             2153;
  ASSET_CLASS_LIST_RES:             2154;
  // Depth of market
  DEPTH_EVENT:                      2155;
  SUBSCRIBE_DEPTH_QUOTES_REQ:       2156;
  SUBSCRIBE_DEPTH_QUOTES_RES:       2157;
  UNSUBSCRIBE_DEPTH_QUOTES_REQ:     2158;
  UNSUBSCRIBE_DEPTH_QUOTES_RES:     2159;
  // Symbol categories
  SYMBOL_CATEGORY_REQ:              2160;
  SYMBOL_CATEGORY_RES:              2161;
  // Account lifecycle
  ACCOUNT_LOGOUT_REQ:               2162;
  ACCOUNT_LOGOUT_RES:               2163;
  ACCOUNT_DISCONNECT_EVENT:         2164;
  // Live trendbar responses (response IDs separate from request)
  SUBSCRIBE_LIVE_TRENDBAR_RES:      2165;
  UNSUBSCRIBE_LIVE_TRENDBAR_RES:    2166;
  // Margin calls
  MARGIN_CALL_LIST_REQ:             2167;
  MARGIN_CALL_LIST_RES:             2168;
  MARGIN_CALL_UPDATE_REQ:           2169;
  MARGIN_CALL_UPDATE_RES:           2170;
  MARGIN_CALL_UPDATE_EVENT:         2171;
  MARGIN_CALL_TRIGGER_EVENT:        2172;
  // Token refresh
  REFRESH_TOKEN_REQ:                2173;
  REFRESH_TOKEN_RES:                2174;
  // Order lists
  ORDER_LIST_REQ:                   2175;
  ORDER_LIST_RES:                   2176;
  // Dynamic leverage
  GET_DYNAMIC_LEVERAGE_REQ:         2177;
  GET_DYNAMIC_LEVERAGE_RES:         2178;
  // Deal lists by position
  DEAL_LIST_BY_POSITION_ID_REQ:     2179;
  DEAL_LIST_BY_POSITION_ID_RES:     2180;
  // Order details
  ORDER_DETAILS_REQ:                2181;
  ORDER_DETAILS_RES:                2182;
  // Orders by position
  ORDER_LIST_BY_POSITION_ID_REQ:    2183;
  ORDER_LIST_BY_POSITION_ID_RES:    2184;
  // Deal offset list
  DEAL_OFFSET_LIST_REQ:             2185;
  DEAL_OFFSET_LIST_RES:             2186;
  // Unrealized PnL
  GET_POSITION_UNREALIZED_PNL_REQ:  2187;
  GET_POSITION_UNREALIZED_PNL_RES:  2188;
}>;

/** Reverse map: payloadType number → name string (for debug logging). */
export declare const PayloadTypeName: Readonly<Record<number, string>>;

// ─── ProtoOAOrderType ────────────────────────────────────────────────────────

export declare const OrderType: Readonly<{
  readonly MARKET:                1;
  readonly LIMIT:                 2;
  readonly STOP:                  3;
  readonly STOP_LOSS_TAKE_PROFIT: 4;
  readonly MARKET_RANGE:          5;
  readonly STOP_LIMIT:            6;
}>;
export type OrderType = typeof OrderType[keyof typeof OrderType];

// ─── ProtoOATradeSide ────────────────────────────────────────────────────────

export declare const TradeSide: Readonly<{
  readonly BUY:  1;
  readonly SELL: 2;
}>;
export type TradeSide = typeof TradeSide[keyof typeof TradeSide];

// ─── ProtoOATimeInForce ──────────────────────────────────────────────────────

export declare const TimeInForce: Readonly<{
  readonly GOOD_TILL_DATE:      1;
  readonly GOOD_TILL_CANCEL:    2;
  readonly IMMEDIATE_OR_CANCEL: 3;
  readonly FILL_OR_KILL:        4;
  readonly MARKET_ON_OPEN:      5;
}>;
export type TimeInForce = typeof TimeInForce[keyof typeof TimeInForce];

// ─── ProtoOATrendbarPeriod ───────────────────────────────────────────────────

export declare const TrendbarPeriod: Readonly<{
  readonly M1:  1;
  readonly M2:  2;
  readonly M3:  3;
  readonly M4:  4;
  readonly M5:  5;
  readonly M10: 6;
  readonly M15: 7;
  readonly M30: 8;
  readonly H1:  9;
  readonly H4:  10;
  readonly H12: 11;
  readonly D1:  12;
  readonly W1:  13;
  readonly MN1: 14;
}>;
export type TrendbarPeriod = typeof TrendbarPeriod[keyof typeof TrendbarPeriod];

// ─── ProtoOAQuoteType ─────────────────────────────────────────────────────────

export declare const QuoteType: Readonly<{
  readonly BID: 1;
  readonly ASK: 2;
}>;
export type QuoteType = typeof QuoteType[keyof typeof QuoteType];

// ─── ProtoOAExecutionType ─────────────────────────────────────────────────────

export declare const ExecutionType: Readonly<{
  readonly ORDER_ACCEPTED:          2;
  readonly ORDER_FILLED:            3;
  readonly ORDER_REPLACED:          4;
  readonly ORDER_CANCELLED:         5;
  readonly ORDER_EXPIRED:           6;
  readonly ORDER_REJECTED:          7;
  readonly ORDER_CANCEL_REJECTED:   8;
  readonly SWAP:                    9;
  readonly DEPOSIT_WITHDRAW:        10;
  readonly ORDER_PARTIAL_FILL:      11;
  readonly BONUS_DEPOSIT_WITHDRAW:  12;
}>;
export type ExecutionType = typeof ExecutionType[keyof typeof ExecutionType];

// ─── ProtoOAOrderStatus ───────────────────────────────────────────────────────

export declare const OrderStatus: Readonly<{
  readonly ORDER_STATUS_ACCEPTED:  1;
  readonly ORDER_STATUS_FILLED:    2;
  readonly ORDER_STATUS_REJECTED:  3;
  readonly ORDER_STATUS_EXPIRED:   4;
  readonly ORDER_STATUS_CANCELLED: 5;
}>;
export type OrderStatus = typeof OrderStatus[keyof typeof OrderStatus];

// ─── ProtoOAOrderTriggerMethod ───────────────────────────────────────────────

export declare const OrderTriggerMethod: Readonly<{
  readonly TRADE:           1;
  readonly OPPOSITE:        2;
  readonly DOUBLE_TRADE:    3;
  readonly DOUBLE_OPPOSITE: 4;
}>;
export type OrderTriggerMethod = typeof OrderTriggerMethod[keyof typeof OrderTriggerMethod];

// ─── ProtoOAPositionStatus ───────────────────────────────────────────────────

export declare const PositionStatus: Readonly<{
  readonly POSITION_STATUS_OPEN:    1;
  readonly POSITION_STATUS_CLOSED:  2;
  readonly POSITION_STATUS_CREATED: 3;
  readonly POSITION_STATUS_ERROR:   4;
}>;
export type PositionStatus = typeof PositionStatus[keyof typeof PositionStatus];

// ─── ProtoOAAccountType ──────────────────────────────────────────────────────

export declare const AccountType: Readonly<{
  readonly HEDGED:         0;
  readonly NETTED:         1;
  readonly SPREAD_BETTING: 2;
}>;
export type AccountType = typeof AccountType[keyof typeof AccountType];

// ─── ProtoOAAccessRights ─────────────────────────────────────────────────────

export declare const AccessRights: Readonly<{
  readonly FULL_ACCESS: 0;
  readonly CLOSE_ONLY:  1;
  readonly NO_TRADING:  2;
  readonly NO_LOGIN:    3;
}>;
export type AccessRights = typeof AccessRights[keyof typeof AccessRights];

// ─── ProtoOAClientPermissionScope ───────────────────────────────────────────

export declare const PermissionScope: Readonly<{
  readonly SCOPE_VIEW:  0;
  readonly SCOPE_TRADE: 1;
}>;
export type PermissionScope = typeof PermissionScope[keyof typeof PermissionScope];

// ─── ProtoOANotificationType (margin call types) ─────────────────────────────

export declare const NotificationType: Readonly<{
  readonly MARGIN_LEVEL_THRESHOLD_1: 61;
  readonly MARGIN_LEVEL_THRESHOLD_2: 62;
  readonly MARGIN_LEVEL_THRESHOLD_3: 63;
}>;
export type NotificationType = typeof NotificationType[keyof typeof NotificationType];

// ─── Server host URLs ─────────────────────────────────────────────────────────

export declare const Hosts: Readonly<{
  readonly live: 'wss://live.ctraderapi.com:5035';
  readonly demo: 'wss://demo.ctraderapi.com:5035';
}>;

// ──────────────────────────────────────────────────────────────────────────────
// Domain model interfaces  (shaped after cTrader protobuf messages)
// ──────────────────────────────────────────────────────────────────────────────

/** Trade direction / side common to orders and positions. */
export interface TradeData {
  symbolId: number;
  volume: number;
  tradeSide: TradeSide;
  openTimestamp?: number;
  label?: string;
  comment?: string;
  [key: string]: unknown;
}

/** Lightweight symbol info as returned by {@link CTraderClient.getSymbols}. */
export interface LightSymbol {
  symbolId: number;
  /** Broker display name */
  symbolName?: string;
  /** Alias used by some broker configurations */
  name?: string;
  baseAssetId?: number;
  quoteAssetId?: number;
  enabled?: boolean;
  description?: string;
  [key: string]: unknown;
}

/** Full symbol detail as returned by {@link CTraderClient.getSymbolsById}. */
export interface OASymbol {
  symbolId: number;
  digits?: number;
  pipPosition?: number;
  minVolume?: number;
  maxVolume?: number;
  stepVolume?: number;
  maxExposure?: number;
  lotSize?: number;
  tickSize?: number;
  tickValue?: number;
  swapLong?: number;
  swapShort?: number;
  rolloverCommission?: number;
  description?: string;
  baseAssetId?: number;
  quoteAssetId?: number;
  leverage?: number;
  [key: string]: unknown;
}

/** Symbol category entry. */
export interface SymbolCategory {
  symbolCategoryId: number;
  assetClassId: number;
  name?: string;
  [key: string]: unknown;
}

/** Asset definition. */
export interface Asset {
  assetId: number;
  name: string;
  description?: string;
  displayName?: string;
  [key: string]: unknown;
}

/** Asset class. */
export interface AssetClass {
  assetClassId?: number;
  id?: number;
  name?: string;
  [key: string]: unknown;
}

/** cTID account entry (from {@link CTraderClient.getAccountsByToken}). */
export interface CtidTraderAccount {
  ctidTraderAccountId: number;
  isLive: boolean;
  traderLogin?: number;
  brokerName?: string;
  depositCurrency?: string;
  [key: string]: unknown;
}

/** cTID profile (from {@link CTraderClient.getCtidProfile}). */
export interface CtidProfile {
  userId?: number;
  id?: number;
  nickname?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  [key: string]: unknown;
}

/** Trader / account data (from {@link CTraderClient.getTrader}). */
export interface Trader {
  ctidTraderAccountId: number;
  /** Raw balance – use {@link CTraderClient.normalizeMoneyValue}(balance, moneyDigits) */
  balance: number;
  moneyDigits?: number;
  depositAssetId?: number;
  leverageInCents?: number;
  limitedRisk?: boolean;
  traderLogin?: number;
  accountType?: AccountType;
  accessRights?: AccessRights;
  maxLeverage?: number;
  [key: string]: unknown;
}

/** Open position. */
export interface Position {
  positionId: number;
  tradeData?: TradeData;
  positionStatus?: PositionStatus;
  /** Accumulated swap in deposit currency (raw – apply moneyDigits). */
  swap?: number;
  openPrice?: number;
  openTimestamp?: number;
  closeTimestamp?: number;
  entryPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  guaranteedStopLoss?: boolean;
  trailingStopLoss?: boolean;
  [key: string]: unknown;
}

/** Pending or historical order. */
export interface Order {
  orderId: number;
  tradeData?: TradeData;
  orderType?: OrderType;
  orderStatus?: OrderStatus;
  limitPrice?: number;
  stopPrice?: number;
  expirationTimestamp?: number;
  executionPrice?: number;
  timeInForce?: TimeInForce;
  closingOrder?: boolean;
  stopLoss?: number;
  takeProfit?: number;
  [key: string]: unknown;
}

/** Deal (execution record). */
export interface Deal {
  dealId: number;
  orderId?: number;
  positionId?: number;
  /** Requested volume (raw). */
  volume?: number;
  /** Actually filled volume (raw). */
  filledVolume?: number;
  symbolId?: number;
  executionTimestamp?: number;
  executionPrice?: number;
  tradeSide?: TradeSide;
  dealStatus?: number;
  commission?: number;
  [key: string]: unknown;
}

/**
 * OHLCV trendbar / candlestick.
 *
 * Prices are relative (delta-encoded, in 1/100 000 units):
 *   open  = low + deltaOpen
 *   close = low + deltaClose
 *   high  = low + deltaHigh
 */
export interface Trendbar {
  volume: number;
  period?: TrendbarPeriod;
  /** Low price in 1/100 000 units. */
  low?: number;
  /** Open price offset from low (1/100 000 units). */
  deltaOpen?: number;
  /** Close price offset from low (1/100 000 units). */
  deltaClose?: number;
  /** High price offset from low (1/100 000 units). */
  deltaHigh?: number;
  /** UTC timestamp (minutes since Unix epoch). Multiply by 60 000 to get ms. */
  utcTimestampInMinutes?: number;
  [key: string]: unknown;
}

/** Tick data point (delta-encoded sequence). */
export interface TickData {
  /** Unix ms timestamp of this tick. */
  timestamp: number;
  /** Price delta from the previous tick in 1/100 000 units. Sum to reconstruct absolute price. */
  tick: number;
  [key: string]: unknown;
}

/** Expected margin computed by {@link CTraderClient.getExpectedMargin}. */
export interface Margin {
  buyMargin: number;
  sellMargin: number;
  volume?: number;
  [key: string]: unknown;
}

/** Margin call threshold entry. */
export interface MarginCall {
  marginCallType: NotificationType;
  marginLevelThreshold: number;
  utcLastUpdateTimestamp?: number;
  [key: string]: unknown;
}

/** Deposit or withdrawal record. */
export interface DepositWithdraw {
  depositWithdrawId?: number;
  type?: number;
  balanceType?: number;
  balance?: number;
  delta?: number;
  changingTime?: number;
  externalId?: string;
  [key: string]: unknown;
}

/** Dynamic leverage tier. */
export interface LeverageTier {
  minVolume?: number;
  maxVolume?: number;
  leverage?: number;
  [key: string]: unknown;
}

/** Dynamic leverage definition (from {@link CTraderClient.getDynamicLeverage}). */
export interface DynamicLeverage {
  leverageId: number;
  tiers?: LeverageTier[];
  [key: string]: unknown;
}

/** Unrealized PnL entry for a single open position. */
export interface PositionUnrealizedPnL {
  positionId: number;
  /** Gross unrealized PnL in deposit currency (raw – apply moneyDigits). */
  grossUnrealizedPnL: number;
  [key: string]: unknown;
}

// ──────────────────────────────────────────────────────────────────────────────
// Event payload types (emitted by CTraderClient)
// ──────────────────────────────────────────────────────────────────────────────

/**
 * Execution event – returned by trading API calls and also emitted as the
 * `'execution'` event for server-pushed notifications.
 */
export interface ExecutionEvent {
  executionType: ExecutionType;
  position?: Position;
  order?: Order;
  deal?: Deal;
  bonusDepositWithdraw?: object;
  depositWithdraw?: DepositWithdraw;
  errorCode?: string;
  isServerNotification?: boolean;
  [key: string]: unknown;
}

/** Spot price event – emitted as `'spot'`. */
export interface SpotEvent {
  symbolId: number;
  /** Raw bid price (1/100 000 units). Use {@link CTraderClient.normalizePrice}. */
  bid?: number;
  /** Raw ask price (1/100 000 units). */
  ask?: number;
  /** Live trendbar updates embedded in the spot tick. */
  trendbar?: Trendbar[];
  /** Session close price (raw). */
  sessionClose?: number;
  /** Unix ms timestamp (only present when subscribeToSpotTimestamp=true). */
  timestamp?: number;
  [key: string]: unknown;
}

/** Depth-of-market quote entry. */
export interface DepthQuote {
  id: number;
  size: number;
  bid?: number;
  ask?: number;
  [key: string]: unknown;
}

/** Depth-of-market event – emitted as `'depth'`. */
export interface DepthEvent {
  symbolId: number;
  newQuotes?: DepthQuote[];
  deletedQuotes?: number[];
  [key: string]: unknown;
}

// ──────────────────────────────────────────────────────────────────────────────
// CTraderClientOptions
// ──────────────────────────────────────────────────────────────────────────────

export interface CTraderClientOptions {
  /** OAuth2 client ID from cTrader Open API application credentials. */
  clientId: string;
  /** OAuth2 client secret. */
  clientSecret: string;
  /**
   * Target environment.
   * - `'demo'`  → wss://demo.ctraderapi.com:5035
   * - `'live'`  → wss://live.ctraderapi.com:5035
   * - Any full `wss://…` URL for custom endpoints.
   * @default 'demo'
   */
  env?: 'demo' | 'live' | (string & {});
  /** Enable verbose console output of wire frames. @default false */
  debug?: boolean;
  /** Request timeout in milliseconds. @default 10000 */
  requestTimeoutMs?: number;
  /** Whether to automatically reconnect on disconnect. @default true */
  autoReconnect?: boolean;
  /** Maximum reconnect attempts before emitting an error. @default 10 */
  maxReconnectAttempts?: number;
  /** Base delay between reconnect attempts (ms). Multiplied by attempt number. @default 1000 */
  reconnectDelayMs?: number;
  /** Heartbeat interval in ms. @default 10000 */
  heartbeatMs?: number;
  /**
   * Better Stack source token.
   * When supplied (and @logtail/node is installed) all lifecycle events,
   * errors, and debug frames are forwarded to Better Stack Telemetry.
   */
  betterStackToken?: string;
  /** Custom Better Stack ingest endpoint. */
  betterStackEndpoint?: string;
}

// ──────────────────────────────────────────────────────────────────────────────
// Parameter types for trading operations
// ──────────────────────────────────────────────────────────────────────────────

export interface NewOrderParams {
  symbolId: number;
  orderType: OrderType;
  tradeSide: TradeSide;
  /** Volume in 0.01 units (1 lot = 100 000). */
  volume: number;
  /** Required for LIMIT orders. */
  limitPrice?: number;
  /** Required for STOP and STOP_LIMIT orders. */
  stopPrice?: number;
  timeInForce?: TimeInForce;
  /** GTD expiry – Unix ms. */
  expirationTimestamp?: number;
  /** Absolute stop-loss price (1/100 000 units). */
  stopLoss?: number;
  /** Absolute take-profit price (1/100 000 units). */
  takeProfit?: number;
  trailingStopLoss?: boolean;
  guaranteedStopLoss?: boolean;
  /** Relative stop-loss distance in 1/100 000 price units. */
  relativeStopLoss?: number;
  /** Relative take-profit distance in 1/100 000 price units. */
  relativeTakeProfit?: number;
  /** Slippage tolerance for market/market-range orders. */
  slippageInPoints?: number;
  baseSlippagePrice?: number;
  label?: string;
  comment?: string;
  clientOrderId?: string;
  /** Hedged position ID (for closing/partial-closing via order). */
  positionId?: number;
  stopTriggerMethod?: OrderTriggerMethod;
}

export interface AmendOrderParams {
  volume?: number;
  limitPrice?: number;
  stopPrice?: number;
  stopLoss?: number;
  takeProfit?: number;
  trailingStopLoss?: boolean;
  expirationTimestamp?: number;
  stopTriggerMethod?: OrderTriggerMethod;
}

export interface AmendPositionSltpParams {
  stopLoss?: number;
  takeProfit?: number;
  trailingStopLoss?: boolean;
  guaranteedStopLoss?: boolean;
  stopLossTriggerMethod?: OrderTriggerMethod;
}

export interface GetTrendbarsParams {
  symbolId: number;
  period: TrendbarPeriod;
  /** Start of range – Unix ms. */
  fromTimestamp?: number;
  /** End of range – Unix ms. */
  toTimestamp?: number;
  /** Max bars to return (counted back from toTimestamp). */
  count?: number;
}

export interface GetTickDataParams {
  symbolId: number;
  type: QuoteType;
  fromTimestamp?: number;
  toTimestamp?: number;
}

export interface TimeRangeParams {
  fromTimestamp?: number;
  toTimestamp?: number;
}

/** Options for {@link CTraderClient.slTpFromPips}. */
export interface SlTpFromPipsOptions {
  /** Stop-loss distance in pips (positive). 0 = omit stop-loss. @default 0 */
  slPips?: number;
  /** Take-profit distance in pips (positive). 0 = omit take-profit. @default 0 */
  tpPips?: number;
  /** Trade direction – determines which side SL/TP are placed on. @default TradeSide.BUY */
  tradeSide?: TradeSide;
  /**
   * Symbol pip position (OASymbol.pipPosition).
   * 1 pip = 10^(5 − pipPosition) raw price units.
   * @default 4  (typical for 5-decimal FX pairs like EURUSD)
   */
  pipPosition?: number;
}

/** Options for the `opts` param of {@link CTraderClient.setSlTpInPips}. */
export interface SetSlTpInPipsOptions {
  /** Stop-loss distance in pips (positive). Omit or 0 to keep the current SL. */
  slPips?: number;
  /** Take-profit distance in pips (positive). Omit or 0 to keep the current TP. */
  tpPips?: number;
  trailingStopLoss?: boolean;
  guaranteedStopLoss?: boolean;
}

// ──────────────────────────────────────────────────────────────────────────────
// CTraderClient
// ──────────────────────────────────────────────────────────────────────────────

export declare class CTraderClient extends EventEmitter {
  constructor(opts: CTraderClientOptions);

  /** `true` when the underlying WebSocket is open. */
  readonly connected: boolean;

  // ── Connection lifecycle ──────────────────────────────────────────────────

  /** Connect to the cTrader API server and authenticate the application. */
  connect(): Promise<void>;

  /** Gracefully close the WebSocket. Flushes Better Stack logs if configured. */
  disconnect(): Promise<void>;

  // ── Application / token APIs ──────────────────────────────────────────────

  /** Get the server protocol version string. */
  getVersion(): Promise<{ version: string }>;

  /** List trading accounts accessible with the given OAuth2 access token. */
  getAccountsByToken(accessToken: string): Promise<{
    accessToken: string;
    permissionScope: number;
    ctidTraderAccount: CtidTraderAccount[];
  }>;

  /** Retrieve cTID profile for the OAuth2 access token. */
  getCtidProfile(accessToken: string): Promise<{ profile: CtidProfile }>;

  /** Exchange a refresh token for a new access token. */
  refreshToken(refreshToken: string): Promise<{
    accessToken: string;
    tokenType: string;
    expiresIn: number;
    refreshToken: string;
  }>;

  // ── Account auth ──────────────────────────────────────────────────────────

  /**
   * Authorise a trading account for the current session.
   * The account is automatically re-authorised after a reconnect.
   */
  authorizeAccount(
    ctidTraderAccountId: number | string,
    accessToken: string,
  ): Promise<{ ctidTraderAccountId: number }>;

  /** Log out a trading account from the current session. */
  logoutAccount(
    ctidTraderAccountId: number | string,
  ): Promise<{ ctidTraderAccountId: number }>;

  // ── Trader / account info ─────────────────────────────────────────────────

  /** Get trader details (balance, leverage, account type …). */
  getTrader(ctidTraderAccountId: number | string): Promise<{
    ctidTraderAccountId: number;
    trader: Trader;
  }>;

  /** Get current open positions and pending orders. */
  reconcile(
    ctidTraderAccountId: number | string,
    returnProtectionOrders?: boolean,
  ): Promise<{ position: Position[]; order: Order[] }>;

  /** Get gross unrealized PnL for all open positions. */
  getPositionUnrealizedPnL(ctidTraderAccountId: number | string): Promise<{
    positionUnrealizedPnL: PositionUnrealizedPnL[];
    moneyDigits: number;
  }>;

  // ── Symbols / assets ──────────────────────────────────────────────────────

  /** Get the list of assets (currencies, indices …) for the account. */
  getAssets(ctidTraderAccountId: number | string): Promise<{ asset: Asset[] }>;

  /** Get asset classes for the account. */
  getAssetClasses(ctidTraderAccountId: number | string): Promise<{
    assetClass: AssetClass[];
  }>;

  /** Get the lightweight symbol list (fast – use for symbol resolution). */
  getSymbols(
    ctidTraderAccountId: number | string,
    includeArchivedSymbols?: boolean,
  ): Promise<{ symbol: LightSymbol[]; archivedSymbol?: LightSymbol[] }>;

  /** Get full symbol details by numeric symbol IDs. */
  getSymbolsById(
    ctidTraderAccountId: number | string,
    symbolIds: number[],
  ): Promise<{ symbol: OASymbol[]; archivedSymbol?: OASymbol[] }>;

  /** Get symbol categories for the account. */
  getSymbolCategories(ctidTraderAccountId: number | string): Promise<{
    symbolCategory: SymbolCategory[];
  }>;

  /** Get a conversion chain between two assets. */
  getSymbolsForConversion(
    ctidTraderAccountId: number | string,
    firstAssetId: number,
    lastAssetId: number,
  ): Promise<{ symbol: LightSymbol[] }>;

  // ── Trading operations ────────────────────────────────────────────────────

  /** Place a new order. Returns the execution event. */
  newOrder(
    ctidTraderAccountId: number | string,
    params: NewOrderParams,
  ): Promise<ExecutionEvent>;

  /** Cancel a pending order. */
  cancelOrder(
    ctidTraderAccountId: number | string,
    orderId: number,
  ): Promise<ExecutionEvent>;

  /** Amend a pending order's price, volume, or expiry. */
  amendOrder(
    ctidTraderAccountId: number | string,
    orderId: number,
    params: AmendOrderParams,
  ): Promise<ExecutionEvent>;

  /** Amend stop-loss and / or take-profit on an open position. */
  amendPositionSltp(
    ctidTraderAccountId: number | string,
    positionId: number,
    params: AmendPositionSltpParams,
  ): Promise<ExecutionEvent>;

  /** Close (or partially close) an open position. */
  closePosition(
    ctidTraderAccountId: number | string,
    positionId: number,
    volume: number,
  ): Promise<ExecutionEvent>;

  // ── Market data subscriptions ─────────────────────────────────────────────

  /**
   * Subscribe to spot price updates.
   * Ticks are emitted as `'spot'` events.
   */
  subscribeSpots(
    ctidTraderAccountId: number | string,
    symbolIds: number[],
    subscribeToSpotTimestamp?: boolean,
  ): Promise<object>;

  /** Unsubscribe from spot price updates. */
  unsubscribeSpots(
    ctidTraderAccountId: number | string,
    symbolIds: number[],
  ): Promise<object>;

  /**
   * Subscribe to live trend bar updates.
   * Requires an active spot subscription for the symbol.
   * Bar updates arrive embedded in `'spot'` events.
   */
  subscribeLiveTrendbar(
    ctidTraderAccountId: number | string,
    symbolId: number,
    period: TrendbarPeriod,
  ): Promise<object>;

  /** Unsubscribe from live trend bar updates. */
  unsubscribeLiveTrendbar(
    ctidTraderAccountId: number | string,
    symbolId: number,
    period: TrendbarPeriod,
  ): Promise<object>;

  /**
   * Subscribe to Depth of Market updates.
   * DOM changes arrive as `'depth'` events.
   */
  subscribeDepthQuotes(
    ctidTraderAccountId: number | string,
    symbolIds: number[],
  ): Promise<object>;

  /** Unsubscribe from Depth of Market updates. */
  unsubscribeDepthQuotes(
    ctidTraderAccountId: number | string,
    symbolIds: number[],
  ): Promise<object>;

  // ── Historical market data ────────────────────────────────────────────────

  /** Fetch historical OHLCV trend bars. */
  getTrendbars(
    ctidTraderAccountId: number | string,
    params: GetTrendbarsParams,
  ): Promise<{ trendbar: Trendbar[]; period?: number; hasMore?: boolean }>;

  /** Fetch historical tick data (BID or ASK) for a symbol. */
  getTickData(
    ctidTraderAccountId: number | string,
    params: GetTickDataParams,
  ): Promise<{ tickData: TickData[]; hasMore?: boolean }>;

  // ── Historical trade data ─────────────────────────────────────────────────

  /** Fetch historical deals (executions). Window ≤ 1 week per call. */
  getDealList(
    ctidTraderAccountId: number | string,
    params?: TimeRangeParams & { maxRows?: number },
  ): Promise<{ deal: Deal[]; hasMore?: boolean }>;

  /** Fetch deals related to a specific position. */
  getDealListByPositionId(
    ctidTraderAccountId: number | string,
    positionId: number,
    params?: TimeRangeParams,
  ): Promise<{ deal: Deal[]; hasMore?: boolean }>;

  /** Fetch the offsetting / offset-by deal chains for a deal. */
  getDealOffsetList(
    ctidTraderAccountId: number | string,
    dealId: number,
  ): Promise<{ offsetBy: Deal[]; offsetting: Deal[] }>;

  /** Fetch historical orders. */
  getOrderList(
    ctidTraderAccountId: number | string,
    params?: TimeRangeParams,
  ): Promise<{ order: Order[]; hasMore?: boolean }>;

  /** Fetch orders related to a specific position. */
  getOrderListByPositionId(
    ctidTraderAccountId: number | string,
    positionId: number,
    params?: TimeRangeParams,
  ): Promise<{ order: Order[]; hasMore?: boolean }>;

  /** Fetch a single order together with its related deals. */
  getOrderDetails(
    ctidTraderAccountId: number | string,
    orderId: number,
  ): Promise<{ order: Order; deal: Deal[] }>;

  /**
   * Fetch deposit / withdrawal history.
   * Maximum time window per request: 1 week (604 800 000 ms).
   */
  getCashFlowHistory(
    ctidTraderAccountId: number | string,
    fromTimestamp: number,
    toTimestamp: number,
  ): Promise<{ depositWithdraw: DepositWithdraw[]; hasMore?: boolean }>;

  // ── Margin & leverage ─────────────────────────────────────────────────────

  /** Compute expected margin for one or more volumes before placing an order. */
  getExpectedMargin(
    ctidTraderAccountId: number | string,
    symbolId: number,
    volumes: number[],
  ): Promise<{ margin: Margin[]; moneyDigits: number }>;

  /** Get margin call threshold list for the account. */
  getMarginCalls(ctidTraderAccountId: number | string): Promise<{
    marginCall: MarginCall[];
  }>;

  /** Update a margin call threshold. */
  updateMarginCall(
    ctidTraderAccountId: number | string,
    marginCall: Partial<MarginCall>,
  ): Promise<object>;

  /** Get a dynamic leverage definition by its broker-assigned ID. */
  getDynamicLeverage(
    ctidTraderAccountId: number | string,
    leverageId: number,
  ): Promise<{ leverage: DynamicLeverage }>;

  // ── Order-type convenience wrappers ──────────────────────────────────────

  /**
   * Place a MARKET order.
   * Sugar for `newOrder(…, { orderType: OrderType.MARKET, … })`.
   */
  marketOrder(
    ctidTraderAccountId: number | string,
    symbolId: number,
    tradeSide: TradeSide,
    volume: number,
    params?: Partial<NewOrderParams>,
  ): Promise<ExecutionEvent>;

  /**
   * Place a LIMIT order (GTC by default).
   * Sugar for `newOrder(…, { orderType: OrderType.LIMIT, … })`.
   */
  limitOrder(
    ctidTraderAccountId: number | string,
    symbolId: number,
    tradeSide: TradeSide,
    volume: number,
    /** Raw integer price – use {@link CTraderClient.priceToRaw}. */
    limitPrice: number,
    params?: Partial<NewOrderParams>,
  ): Promise<ExecutionEvent>;

  /**
   * Place a STOP order (GTC by default).
   * Sugar for `newOrder(…, { orderType: OrderType.STOP, … })`.
   */
  stopOrder(
    ctidTraderAccountId: number | string,
    symbolId: number,
    tradeSide: TradeSide,
    volume: number,
    /** Raw integer price – use {@link CTraderClient.priceToRaw}. */
    stopPrice: number,
    params?: Partial<NewOrderParams>,
  ): Promise<ExecutionEvent>;

  /**
   * Place a MARKET_RANGE order (slippage-capped market order).
   * Fills at `baseSlippagePrice` ± `slippageInPoints`; rejected outside the band.
   */
  marketRangeOrder(
    ctidTraderAccountId: number | string,
    symbolId: number,
    tradeSide: TradeSide,
    volume: number,
    /** Reference fill price (raw). */
    baseSlippagePrice: number,
    /** Max deviation from reference price in raw units. */
    slippageInPoints: number,
    params?: Partial<NewOrderParams>,
  ): Promise<ExecutionEvent>;

  /**
   * Place a STOP_LIMIT order (GTC by default).
   * Becomes a MARKET_RANGE once the stop price is triggered.
   */
  stopLimitOrder(
    ctidTraderAccountId: number | string,
    symbolId: number,
    tradeSide: TradeSide,
    volume: number,
    /** Trigger price (raw). */
    stopPrice: number,
    /** Slippage tolerance once triggered (raw units). */
    slippageInPoints: number,
    params?: Partial<NewOrderParams>,
  ): Promise<ExecutionEvent>;

  // ── Position management helpers ───────────────────────────────────────────

  /**
   * Amend the SL and/or TP of an open position.
   * Thin alias for {@link amendPositionSltp}.
   */
  setSlTp(
    ctidTraderAccountId: number | string,
    positionId: number,
    params: AmendPositionSltpParams,
  ): Promise<ExecutionEvent>;

  /**
   * Set SL/TP as pip distances from a known entry price.
   *
   * Direction is derived from `tradeSide`:
   * - BUY:  SL = entry − slPips × pipSize,  TP = entry + tpPips × pipSize
   * - SELL: SL = entry + slPips × pipSize,  TP = entry − tpPips × pipSize
   *
   * @param entryRaw    Entry price in raw integer units (×100 000).
   * @param tradeSide   TradeSide.BUY or SELL.
   * @param pipPosition OASymbol.pipPosition from {@link getSymbolDetail}.
   */
  setSlTpInPips(
    ctidTraderAccountId: number | string,
    positionId: number,
    entryRaw: number,
    tradeSide: TradeSide,
    pipPosition: number,
    opts?: SetSlTpInPipsOptions,
  ): Promise<ExecutionEvent>;

  /**
   * Close an open position, specifying volume in lots.
   * Converts lots → raw volume via {@link CTraderClient.lotsToVolume}.
   */
  closePositionByLots(
    ctidTraderAccountId: number | string,
    positionId: number,
    lots: number,
  ): Promise<ExecutionEvent>;

  /**
   * Partially (or fully) close a position by percentage of its current volume.
   * @param currentVolume Current full volume in raw units.
   * @param percent       Percentage to close, `0 < percent ≤ 100`.
   */
  closePositionByPercent(
    ctidTraderAccountId: number | string,
    positionId: number,
    currentVolume: number,
    percent: number,
  ): Promise<ExecutionEvent>;

  /**
   * Close **all** currently open positions at full volume.
   * Calls {@link reconcile} then closes each position sequentially.
   * @returns Array of ExecutionEvents, one per closed position.
   */
  closeAllPositions(
    ctidTraderAccountId: number | string,
  ): Promise<ExecutionEvent[]>;

  // ── Symbol resolution helpers ─────────────────────────────────────────────

  /**
   * Look up a symbol by display name (case-insensitive).
   * Returns the {@link LightSymbol} with `symbolId`, `baseAssetId`, `quoteAssetId`.
   * @throws {Error} if the name is not found in the account's symbol list.
   */
  resolveSymbol(
    ctidTraderAccountId: number | string,
    symbolName: string,
  ): Promise<LightSymbol>;

  /**
   * Get full {@link OASymbol} detail for a single symbol.
   * Includes `pipPosition`, `digits`, `minVolume`, `maxVolume`, leverage, etc.
   * @throws {Error} if the symbol ID is not found.
   */
  getSymbolDetail(
    ctidTraderAccountId: number | string,
    symbolId: number,
  ): Promise<OASymbol>;

  // ── Low-level ─────────────────────────────────────────────────────────────

  /** Send a raw protobuf message without waiting for a response. */
  send(payloadType: number, payload?: object, clientMsgId?: string): void;

  // ── Static helpers ────────────────────────────────────────────────────────

  /** Convert raw integer price (1/100 000 units) to a human-readable float. */
  static normalizePrice(rawPrice: number): number;

  /**
   * Convert a human-readable float price to raw integer units (×100 000, rounded).
   * e.g. `priceToRaw(1.09650)` → `109650`, `priceToRaw(64823.98)` → `6482398000`.
   */
  static priceToRaw(price: number): number;

  /**
   * Convert a pip count to the equivalent raw price-unit delta.
   *
   * `1 pip = 10^(5 − pipPosition)` raw units:
   * - EURUSD (pipPosition=4): 1 pip = 10  raw = 0.0001 EUR
   * - USDJPY (pipPosition=2): 1 pip = 1000 raw = 0.01 JPY
   * - BTCUSD (pipPosition=1): 1 pip = 10000 raw = $0.10
   *
   * @param pips        Number of pips to convert.
   * @param pipPosition `OASymbol.pipPosition` from {@link getSymbolDetail}.
   */
  static pipsToRaw(pips: number, pipPosition: number): number;

  /**
   * Convert a raw price delta back to pips.
   * Inverse of {@link CTraderClient.pipsToRaw}.
   */
  static rawToPips(rawDelta: number, pipPosition: number): number;

  /** Convert raw API volume to lots (rawVolume / 100 000). */
  static normalizeLots(rawVolume: number): number;

  /** Convert lots to raw API volume (lots × 100 000). */
  static lotsToVolume(lots: number): number;

  /** Apply the `moneyDigits` scale factor to a raw monetary value. */
  static normalizeMoneyValue(rawValue: number, moneyDigits: number): number;

  /**
   * Convert a human-readable monetary amount to its raw API representation.
   * Inverse of {@link CTraderClient.normalizeMoneyValue}.
   */
  static moneyToRaw(amount: number, moneyDigits: number): number;

  /**
   * Compute absolute stop-loss and take-profit raw prices from pip distances.
   *
   * - BUY:  SL = entry − slPips × pipSize,  TP = entry + tpPips × pipSize
   * - SELL: SL = entry + slPips × pipSize,  TP = entry − tpPips × pipSize
   *
   * Returns `undefined` for a level when the corresponding pip count is 0.
   *
   * @param entryRaw Raw entry price (×100 000).
   */
  static slTpFromPips(
    entryRaw: number,
    opts?: SlTpFromPipsOptions,
  ): { stopLoss: number | undefined; takeProfit: number | undefined };

  // ── Typed event overloads ─────────────────────────────────────────────────

  on(event: 'spot',         listener: (event: SpotEvent)                              => void): this;
  on(event: 'execution',    listener: (event: ExecutionEvent)                         => void): this;
  on(event: 'depth',        listener: (event: DepthEvent)                             => void): this;
  on(event: 'orderError',   listener: (event: object)                                 => void): this;
  on(event: 'disconnected', listener: (event: { code: number; reason: string })       => void): this;
  on(event: 'reconnecting', listener: (event: { attempt: number; delayMs: number })   => void): this;
  on(event: 'reconnected',  listener: (event: { attempt: number })                    => void): this;
  on(event: 'error',        listener: (error: Error)                                  => void): this;
  on(event: string,         listener: (...args: any[]) => void): this;

  once(event: 'spot',       listener: (event: SpotEvent)      => void): this;
  once(event: 'execution',  listener: (event: ExecutionEvent) => void): this;
  once(event: 'depth',      listener: (event: DepthEvent)     => void): this;
  once(event: string,       listener: (...args: any[]) => void): this;

  off(event: string, listener: (...args: any[]) => void): this;
}
