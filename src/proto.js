/**
 * src/proto.js
 *
 * Async protobuf root loader for the cTrader Open API wire protocol.
 *
 * Wire format (from official C# SDK):
 *   Each frame = binary WebSocket message containing a serialised ProtoMessage:
 *     payloadType  (uint32, field 1) – identifies the inner message type
 *     payload      (bytes,  field 2) – serialised inner ProtoOA* message
 *     clientMsgId  (string, field 3) – echoed back in the response
 *
 * Reference:
 *   https://github.com/spotware/openapi-proto-messages
 */

import { createRequire } from 'module';
import { dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import protobuf from 'protobufjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROTO_DIR  = resolve(__dirname, '../protos');

// ─── PayloadType number → protobuf message name ───────────────────────────────
// Derived from the [default = PROTO_OA_*] annotations on field 1 of each message.

export const PAYLOAD_TYPE_TO_NAME = Object.freeze({
  // Base protocol
  51:   'ProtoHeartbeatEvent',

  // Auth
  2100: 'ProtoOAApplicationAuthReq',
  2101: 'ProtoOAApplicationAuthRes',
  2102: 'ProtoOAAccountAuthReq',
  2103: 'ProtoOAAccountAuthRes',

  // Version
  2104: 'ProtoOAVersionReq',
  2105: 'ProtoOAVersionRes',

  // Trading
  2106: 'ProtoOANewOrderReq',
  2107: 'ProtoOATrailingSLChangedEvent',
  2108: 'ProtoOACancelOrderReq',
  2109: 'ProtoOAAmendOrderReq',
  2110: 'ProtoOAAmendPositionSLTPReq',
  2111: 'ProtoOAClosePositionReq',

  // Assets / Symbols
  2112: 'ProtoOAAssetListReq',
  2113: 'ProtoOAAssetListRes',
  2114: 'ProtoOASymbolsListReq',
  2115: 'ProtoOASymbolsListRes',
  2116: 'ProtoOASymbolByIdReq',
  2117: 'ProtoOASymbolByIdRes',
  2118: 'ProtoOASymbolsForConversionReq',
  2119: 'ProtoOASymbolsForConversionRes',
  2120: 'ProtoOASymbolChangedEvent',

  // Trader
  2121: 'ProtoOATraderReq',
  2122: 'ProtoOATraderRes',
  2123: 'ProtoOATraderUpdatedEvent',

  // Positions/Orders
  2124: 'ProtoOAReconcileReq',
  2125: 'ProtoOAReconcileRes',
  2126: 'ProtoOAExecutionEvent',

  // Spot subscriptions
  2127: 'ProtoOASubscribeSpotsReq',
  2128: 'ProtoOASubscribeSpotsRes',
  2129: 'ProtoOAUnsubscribeSpotsReq',
  2130: 'ProtoOAUnsubscribeSpotsRes',
  2131: 'ProtoOASpotEvent',

  // Order errors / Deals
  2132: 'ProtoOAOrderErrorEvent',
  2133: 'ProtoOADealListReq',
  2134: 'ProtoOADealListRes',

  // Live trendbars
  2135: 'ProtoOASubscribeLiveTrendbarReq',
  2136: 'ProtoOAUnsubscribeLiveTrendbarReq',

  // Historical bars / ticks
  2137: 'ProtoOAGetTrendbarsReq',
  2138: 'ProtoOAGetTrendbarsRes',

  // Margin
  2139: 'ProtoOAExpectedMarginReq',
  2140: 'ProtoOAExpectedMarginRes',
  2141: 'ProtoOAMarginChangedEvent',

  // Generic OA error
  2142: 'ProtoOAErrorRes',

  // Cash flow
  2143: 'ProtoOACashFlowHistoryListReq',
  2144: 'ProtoOACashFlowHistoryListRes',

  // Tick data
  2145: 'ProtoOAGetTickDataReq',
  2146: 'ProtoOAGetTickDataRes',

  // Connection events
  2147: 'ProtoOAAccountsTokenInvalidatedEvent',
  2148: 'ProtoOAClientDisconnectEvent',

  // Account list
  2149: 'ProtoOAGetAccountListByAccessTokenReq',
  2150: 'ProtoOAGetAccountListByAccessTokenRes',

  // cTID profile
  2151: 'ProtoOAGetCtidProfileByTokenReq',
  2152: 'ProtoOAGetCtidProfileByTokenRes',

  // Asset classes
  2153: 'ProtoOAAssetClassListReq',
  2154: 'ProtoOAAssetClassListRes',

  // Depth of market
  2155: 'ProtoOADepthEvent',
  2156: 'ProtoOASubscribeDepthQuotesReq',
  2157: 'ProtoOASubscribeDepthQuotesRes',
  2158: 'ProtoOAUnsubscribeDepthQuotesReq',
  2159: 'ProtoOAUnsubscribeDepthQuotesRes',

  // Symbol categories
  2160: 'ProtoOASymbolCategoryListReq',
  2161: 'ProtoOASymbolCategoryListRes',

  // Account lifecycle
  2162: 'ProtoOAAccountLogoutReq',
  2163: 'ProtoOAAccountLogoutRes',
  2164: 'ProtoOAAccountDisconnectEvent',

  // Live trendbar Res
  2165: 'ProtoOASubscribeLiveTrendbarRes',
  2166: 'ProtoOAUnsubscribeLiveTrendbarRes',

  // Margin calls
  2167: 'ProtoOAMarginCallListReq',
  2168: 'ProtoOAMarginCallListRes',
  2169: 'ProtoOAMarginCallUpdateReq',
  2170: 'ProtoOAMarginCallUpdateRes',
  2171: 'ProtoOAMarginCallUpdateEvent',
  2172: 'ProtoOAMarginCallTriggerEvent',

  // Token refresh
  2173: 'ProtoOARefreshTokenReq',
  2174: 'ProtoOARefreshTokenRes',

  // Order lists
  2175: 'ProtoOAOrderListReq',
  2176: 'ProtoOAOrderListRes',

  // Dynamic leverage
  2177: 'ProtoOAGetDynamicLeverageByIDReq',
  2178: 'ProtoOAGetDynamicLeverageByIDRes',

  // Deals by position
  2179: 'ProtoOADealListByPositionIdReq',
  2180: 'ProtoOADealListByPositionIdRes',

  // Order details
  2181: 'ProtoOAOrderDetailsReq',
  2182: 'ProtoOAOrderDetailsRes',

  // Orders by position
  2183: 'ProtoOAOrderListByPositionIdReq',
  2184: 'ProtoOAOrderListByPositionIdRes',

  // Deal offset list
  2185: 'ProtoOADealOffsetListReq',
  2186: 'ProtoOADealOffsetListRes',

  // Unrealized PnL
  2187: 'ProtoOAGetPositionUnrealizedPnLReq',
  2188: 'ProtoOAGetPositionUnrealizedPnLRes',
});

// Protobuf-to-JS conversion options: convert int64/uint64 to Number,
// enums to number, fill in default values, materialise repeated fields.
const TO_OBJECT_OPTS = {
  longs:    Number,
  enums:    Number,
  defaults: true,
  arrays:   true,
  objects:  true,
  bytes:    Array,
};

// Cached root (loaded once, shared by all clients)
let _root = null;
let _loadPromise = null;

/**
 * Load (or return cached) protobuf root.
 * @returns {Promise<protobuf.Root>}
 */
export async function loadProtoRoot() {
  if (_root) return _root;
  if (_loadPromise) return _loadPromise;

  _loadPromise = protobuf.load([
    resolve(PROTO_DIR, 'OpenApiCommonModelMessages.proto'),
    resolve(PROTO_DIR, 'OpenApiCommonMessages.proto'),
    resolve(PROTO_DIR, 'OpenApiModelMessages.proto'),
    resolve(PROTO_DIR, 'OpenApiMessages.proto'),
  ]).then((root) => {
    _root = root;
    return root;
  });

  return _loadPromise;
}

// ─── Encode / Decode ──────────────────────────────────────────────────────────

/**
 * Encode an outgoing message into a binary WebSocket frame.
 *
 * @param {protobuf.Root} root
 * @param {number}        payloadType
 * @param {object}        [innerPayload]   – fields for the inner ProtoOA* message
 * @param {string}        [clientMsgId]
 * @returns {Uint8Array}
 */
export function encodeFrame(root, payloadType, innerPayload = {}, clientMsgId) {
  const msgTypeName = PAYLOAD_TYPE_TO_NAME[payloadType];
  let payloadBytes;

  if (msgTypeName) {
    const InnerType = root.lookupType(msgTypeName);
    // Remove undefined / null fields so proto2 'required' fields aren't zeroed
    const cleaned = cleanPayload(innerPayload);
    const errMsg = InnerType.verify(cleaned);
    if (errMsg) throw new Error(`Proto verify failed (${msgTypeName}): ${errMsg}`);
    payloadBytes = InnerType.encode(cleaned).finish();
  } else {
    payloadBytes = new Uint8Array(0);
  }

  const ProtoMessage = root.lookupType('ProtoMessage');
  const outer = {
    payloadType,
    ...(payloadBytes.length > 0 && { payload: payloadBytes }),
    ...(clientMsgId            && { clientMsgId }),
  };
  return ProtoMessage.encode(outer).finish();
}

/**
 * Decode an incoming binary WebSocket frame.
 *
 * @param {protobuf.Root} root
 * @param {Uint8Array}    bytes
 * @returns {{ payloadType: number, clientMsgId?: string, payload: object }}
 */
export function decodeFrame(root, bytes) {
  const ProtoMessage = root.lookupType('ProtoMessage');
  const outer = ProtoMessage.decode(bytes);

  const payloadType = outer.payloadType;
  const clientMsgId = outer.clientMsgId || undefined;

  let payload = {};
  const msgTypeName = PAYLOAD_TYPE_TO_NAME[payloadType];
  if (msgTypeName && outer.payload && outer.payload.length > 0) {
    try {
      const InnerType = root.lookupType(msgTypeName);
      const decoded   = InnerType.decode(outer.payload);
      payload = InnerType.toObject(decoded, TO_OBJECT_OPTS);
      // Remove the payloadType field from inner payload (it's redundant)
      delete payload.payloadType;
    } catch (_) {
      // Malformed payload: return empty object rather than crash
    }
  }

  return { payloadType, clientMsgId, payload };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Strip null / undefined values from a payload object (shallow).
 * Protobufjs verify() treats undefined required fields as errors.
 */
function cleanPayload(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined && v !== null) {
      out[k] = v;
    }
  }
  return out;
}
