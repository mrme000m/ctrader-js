/**
 * cTrader Open API – constants
 *
 * Values are taken verbatim from:
 *   https://github.com/spotware/openapi-proto-messages/blob/main/OpenApiModelMessages.proto
 */

// ─── Base proto ──────────────────────────────────────────────────────────────

/** Payload type for the heartbeat event (base protocol, not OA-specific). */
export const HEARTBEAT_PAYLOAD_TYPE = 51;

// ─── ProtoOAPayloadType ───────────────────────────────────────────────────────

export const PayloadType = Object.freeze({
  // Auth
  APPLICATION_AUTH_REQ:                2100,
  APPLICATION_AUTH_RES:                2101,
  ACCOUNT_AUTH_REQ:                    2102,
  ACCOUNT_AUTH_RES:                    2103,

  // Version
  VERSION_REQ:                         2104,
  VERSION_RES:                         2105,

  // Trading operations
  NEW_ORDER_REQ:                       2106,
  TRAILING_SL_CHANGED_EVENT:           2107,
  CANCEL_ORDER_REQ:                    2108,
  AMEND_ORDER_REQ:                     2109,
  AMEND_POSITION_SLTP_REQ:            2110,
  CLOSE_POSITION_REQ:                  2111,

  // Assets / Symbols
  ASSET_LIST_REQ:                      2112,
  ASSET_LIST_RES:                      2113,
  SYMBOLS_LIST_REQ:                    2114,
  SYMBOLS_LIST_RES:                    2115,
  SYMBOL_BY_ID_REQ:                    2116,
  SYMBOL_BY_ID_RES:                    2117,
  SYMBOLS_FOR_CONVERSION_REQ:          2118,
  SYMBOLS_FOR_CONVERSION_RES:          2119,
  SYMBOL_CHANGED_EVENT:                2120,

  // Trader / Account
  TRADER_REQ:                          2121,
  TRADER_RES:                          2122,
  TRADER_UPDATE_EVENT:                 2123,

  // Positions / Orders
  RECONCILE_REQ:                       2124,
  RECONCILE_RES:                       2125,
  EXECUTION_EVENT:                     2126,

  // Spot subscriptions
  SUBSCRIBE_SPOTS_REQ:                 2127,
  SUBSCRIBE_SPOTS_RES:                 2128,
  UNSUBSCRIBE_SPOTS_REQ:              2129,
  UNSUBSCRIBE_SPOTS_RES:              2130,
  SPOT_EVENT:                          2131,

  // Order errors / Deals
  ORDER_ERROR_EVENT:                   2132,
  DEAL_LIST_REQ:                       2133,
  DEAL_LIST_RES:                       2134,

  // Live trendbar subscriptions
  SUBSCRIBE_LIVE_TRENDBAR_REQ:         2135,
  UNSUBSCRIBE_LIVE_TRENDBAR_REQ:      2136,

  // Historical bars / ticks
  GET_TRENDBARS_REQ:                   2137,
  GET_TRENDBARS_RES:                   2138,

  // Margin
  EXPECTED_MARGIN_REQ:                 2139,
  EXPECTED_MARGIN_RES:                 2140,
  MARGIN_CHANGED_EVENT:                2141,

  // Generic error
  ERROR_RES:                           2142,

  // Cash flow
  CASH_FLOW_HISTORY_LIST_REQ:          2143,
  CASH_FLOW_HISTORY_LIST_RES:          2144,

  // Tick data
  GET_TICKDATA_REQ:                    2145,
  GET_TICKDATA_RES:                    2146,

  // Connection events
  ACCOUNTS_TOKEN_INVALIDATED_EVENT:   2147,
  CLIENT_DISCONNECT_EVENT:             2148,

  // Account list
  GET_ACCOUNTS_BY_CTRADER_ACCESS_TOKEN_REQ:   2149,
  GET_ACCOUNTS_BY_CTRADER_ACCESS_TOKEN_RES:   2150,

  // cTID profile
  GET_CTID_PROFILE_BY_TOKEN_REQ:      2151,
  GET_CTID_PROFILE_BY_TOKEN_RES:      2152,

  // Asset classes
  ASSET_CLASS_LIST_REQ:                2153,
  ASSET_CLASS_LIST_RES:                2154,

  // Depth of market
  DEPTH_EVENT:                         2155,
  SUBSCRIBE_DEPTH_QUOTES_REQ:          2156,
  SUBSCRIBE_DEPTH_QUOTES_RES:          2157,
  UNSUBSCRIBE_DEPTH_QUOTES_REQ:       2158,
  UNSUBSCRIBE_DEPTH_QUOTES_RES:       2159,

  // Symbol categories
  SYMBOL_CATEGORY_REQ:                 2160,
  SYMBOL_CATEGORY_RES:                 2161,

  // Account lifecycle
  ACCOUNT_LOGOUT_REQ:                  2162,
  ACCOUNT_LOGOUT_RES:                  2163,
  ACCOUNT_DISCONNECT_EVENT:            2164,

  // Live trendbar responses
  SUBSCRIBE_LIVE_TRENDBAR_RES:         2165,
  UNSUBSCRIBE_LIVE_TRENDBAR_RES:      2166,

  // Margin calls
  MARGIN_CALL_LIST_REQ:                2167,
  MARGIN_CALL_LIST_RES:                2168,
  MARGIN_CALL_UPDATE_REQ:              2169,
  MARGIN_CALL_UPDATE_RES:              2170,
  MARGIN_CALL_UPDATE_EVENT:            2171,
  MARGIN_CALL_TRIGGER_EVENT:           2172,

  // Token refresh
  REFRESH_TOKEN_REQ:                   2173,
  REFRESH_TOKEN_RES:                   2174,

  // Order lists
  ORDER_LIST_REQ:                      2175,
  ORDER_LIST_RES:                      2176,

  // Dynamic leverage
  GET_DYNAMIC_LEVERAGE_REQ:            2177,
  GET_DYNAMIC_LEVERAGE_RES:            2178,

  // Deal lists by position
  DEAL_LIST_BY_POSITION_ID_REQ:        2179,
  DEAL_LIST_BY_POSITION_ID_RES:        2180,

  // Order details
  ORDER_DETAILS_REQ:                   2181,
  ORDER_DETAILS_RES:                   2182,

  // Orders by position
  ORDER_LIST_BY_POSITION_ID_REQ:       2183,
  ORDER_LIST_BY_POSITION_ID_RES:      2184,

  // Deal offset list
  DEAL_OFFSET_LIST_REQ:                2185,
  DEAL_OFFSET_LIST_RES:                2186,

  // Unrealized PnL
  GET_POSITION_UNREALIZED_PNL_REQ:     2187,
  GET_POSITION_UNREALIZED_PNL_RES:     2188,
});

// Reverse map: payloadType number → name (useful for debugging)
export const PayloadTypeName = Object.freeze(
  Object.fromEntries(Object.entries(PayloadType).map(([k, v]) => [v, k]))
);

// ─── Enums (match ProtoOA* enums from proto files) ───────────────────────────

/** ProtoOAOrderType */
export const OrderType = Object.freeze({
  MARKET:       1,
  LIMIT:        2,
  STOP:         3,
  STOP_LOSS_TAKE_PROFIT: 4,
  MARKET_RANGE: 5,
  STOP_LIMIT:   6,
});

/** ProtoOATradeSide */
export const TradeSide = Object.freeze({
  BUY:  1,
  SELL: 2,
});

/** ProtoOATimeInForce */
export const TimeInForce = Object.freeze({
  GOOD_TILL_DATE:       1,
  GOOD_TILL_CANCEL:     2,
  IMMEDIATE_OR_CANCEL:  3,
  FILL_OR_KILL:         4,
  MARKET_ON_OPEN:       5,
});

/** ProtoOATrendbarPeriod */
export const TrendbarPeriod = Object.freeze({
  M1:   1,
  M2:   2,
  M3:   3,
  M4:   4,
  M5:   5,
  M10:  6,
  M15:  7,
  M30:  8,
  H1:   9,
  H4:   10,
  H12:  11,
  D1:   12,
  W1:   13,
  MN1:  14,
});

/** ProtoOAQuoteType */
export const QuoteType = Object.freeze({
  BID: 1,
  ASK: 2,
});

/** ProtoOAExecutionType */
export const ExecutionType = Object.freeze({
  ORDER_ACCEPTED:       2,
  ORDER_FILLED:         3,
  ORDER_REPLACED:       4,
  ORDER_CANCELLED:      5,
  ORDER_EXPIRED:        6,
  ORDER_REJECTED:       7,
  ORDER_CANCEL_REJECTED: 8,
  SWAP:                 9,
  DEPOSIT_WITHDRAW:     10,
  ORDER_PARTIAL_FILL:   11,
  BONUS_DEPOSIT_WITHDRAW: 12,
});

/** ProtoOAOrderStatus */
export const OrderStatus = Object.freeze({
  ORDER_STATUS_ACCEPTED:  1,
  ORDER_STATUS_FILLED:    2,
  ORDER_STATUS_REJECTED:  3,
  ORDER_STATUS_EXPIRED:   4,
  ORDER_STATUS_CANCELLED: 5,
});

/** ProtoOAOrderTriggerMethod */
export const OrderTriggerMethod = Object.freeze({
  TRADE:           1,
  OPPOSITE:        2,
  DOUBLE_TRADE:    3,
  DOUBLE_OPPOSITE: 4,
});

/** ProtoOAPositionStatus */
export const PositionStatus = Object.freeze({
  POSITION_STATUS_OPEN:    1,
  POSITION_STATUS_CLOSED:  2,
  POSITION_STATUS_CREATED: 3,
  POSITION_STATUS_ERROR:   4,
});

/** ProtoOAAccountType */
export const AccountType = Object.freeze({
  HEDGED:          0,
  NETTED:          1,
  SPREAD_BETTING:  2,
});

/** ProtoOAAccessRights */
export const AccessRights = Object.freeze({
  FULL_ACCESS: 0,
  CLOSE_ONLY:  1,
  NO_TRADING:  2,
  NO_LOGIN:    3,
});

/** ProtoOAClientPermissionScope */
export const PermissionScope = Object.freeze({
  SCOPE_VIEW:  0,
  SCOPE_TRADE: 1,
});

/** ProtoOANotificationType (margin call types) */
export const NotificationType = Object.freeze({
  MARGIN_LEVEL_THRESHOLD_1: 61,
  MARGIN_LEVEL_THRESHOLD_2: 62,
  MARGIN_LEVEL_THRESHOLD_3: 63,
});

// ─── Server hosts ─────────────────────────────────────────────────────────────

export const Hosts = Object.freeze({
  live:  'wss://live.ctraderapi.com:5035',
  demo:  'wss://demo.ctraderapi.com:5035',
});
