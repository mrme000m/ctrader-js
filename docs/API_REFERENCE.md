# API Reference

This document provides comprehensive documentation for all classes, methods, and properties available in the ctrader-js library.

## Table of Contents

- [CTraderClient](#ctraderclient)
  - [Constructor](#constructor)
  - [Connection Methods](#connection-methods)
  - [Authentication Methods](#authentication-methods)
  - [Account Information Methods](#account-information-methods)
  - [Trading Methods](#trading-methods)
  - [Market Data Methods](#market-data-methods)
  - [Historical Data Methods](#historical-data-methods)
  - [Subscription Methods](#subscription-methods)
  - [Margin Methods](#margin-methods)
  - [Static Helper Methods](#static-helper-methods)
  - [Properties](#properties)
  - [Events](#events)
- [CTraderError](#ctradererror)
- [Constants](#constants)
- [EventEmitter](#eventemitter)

## CTraderClient

The main client class for interacting with the cTrader Open API.

### Constructor

```javascript
new CTraderClient(options)
```

Creates a new CTraderClient instance with the specified options.

#### Parameters

- `options` (Object): Configuration options
  - `clientId` (string, required): OAuth application Client ID
  - `clientSecret` (string, required): OAuth application Client Secret
  - `env` (string, optional): Environment - `'demo'` or `'live'`. Default: `'live'`
  - `wsUrl` (string, optional): Custom WebSocket URL. If not provided, derived from env
  - `requestTimeoutMs` (number, optional): Request timeout in milliseconds. Default: `10000`
  - `heartbeatIntervalMs` (number, optional): Heartbeat interval in milliseconds. Default: `10000`
  - `autoReconnect` (boolean, optional): Enable automatic reconnection. Default: `true`
  - `reconnectDelayMs` (number, optional): Base reconnection delay in milliseconds. Default: `5000`
  - `maxReconnectAttempts` (number, optional): Maximum reconnection attempts. Default: `10`
  - `WebSocket` (class, optional): Custom WebSocket class implementation
  - `debug` (boolean, optional): Enable debug logging. Default: `false`

#### Example

```javascript
const client = new CTraderClient({
  clientId: 'your_CTRADER_CLIENT_ID',
  clientSecret: 'your_CTRADER_CLIENT_SECRET',
  env: 'demo',
  debug: true,
});
```

### Connection Methods

#### connect()

```javascript
await client.connect()
```

Establishes WebSocket connection and performs application authentication.

**Returns:** `Promise<void>`

**Throws:** `CTraderError` if connection or authentication fails

#### disconnect()

```javascript
await client.disconnect()
```

Closes the WebSocket connection gracefully.

**Returns:** `Promise<void>`

#### connected (property)

```javascript
const isConnected = client.connected
```

Returns the current connection state.

**Returns:** `boolean`

### Authentication Methods

#### getAccountsByToken()

```javascript
const result = await client.getAccountsByToken(accessToken)
```

Retrieves all trading accounts associated with the access token.

**Parameters:**
- `accessToken` (string): OAuth access token

**Returns:** `Promise<{ctidTraderAccount: Object[]}>`

**Example:**
```javascript
const { ctidTraderAccount } = await client.getAccountsByToken(accessToken);
console.log('Available accounts:', ctidTraderAccount);
```

#### authorizeAccount()

```javascript
const result = await client.authorizeAccount(accountId, accessToken)
```

Authorizes a specific trading account for trading operations.

**Parameters:**
- `accountId` (number): cTrader account ID
- `accessToken` (string): OAuth access token

**Returns:** `Promise<{ctidTraderAccountId: number}>`

#### logoutAccount()

```javascript
const result = await client.logoutAccount(accountId)
```

Logs out the specified account.

**Parameters:**
- `accountId` (number): cTrader account ID

**Returns:** `Promise<{ctidTraderAccountId: number}>`

#### getCtidProfile()

```javascript
const result = await client.getCtidProfile(accessToken)
```

Retrieves the cTID profile information.

**Parameters:**
- `accessToken` (string): OAuth access token

**Returns:** `Promise<{profile: Object}>`

#### refreshToken()

```javascript
const result = await client.refreshToken(refreshToken)
```

Refreshes an expired access token.

**Parameters:**
- `refreshToken` (string): OAuth refresh token

**Returns:** `Promise<{accessToken: string, expiresIn: number, refreshToken: string}>`

#### getVersion()

```javascript
const result = await client.getVersion()
```

Retrieves the API version information.

**Returns:** `Promise<{version: string}>`

### Account Information Methods

#### getTrader()

```javascript
const result = await client.getTrader(accountId)
```

Retrieves detailed trader information for the specified account.

**Parameters:**
- `accountId` (number): cTrader account ID

**Returns:** `Promise<{trader: Object}>`

**Example:**
```javascript
const { trader } = await client.getTrader(accountId);
console.log('Balance:', CTraderClient.normalizeMoneyValue(trader.balance, trader.moneyDigits));
console.log('Equity:', CTraderClient.normalizeMoneyValue(trader.equity, trader.moneyDigits));
```

#### reconcile()

```javascript
const result = await client.reconcile(accountId, returnProtectionOrders?)
```

Retrieves all open positions and pending orders for the account.

**Parameters:**
- `accountId` (number): cTrader account ID
- `returnProtectionOrders` (boolean, optional): Include protection orders. Default: `false`

**Returns:** `Promise<{position: Object[], order: Object[]}>`

#### getPositionUnrealizedPnL()

```javascript
const result = await client.getPositionUnrealizedPnL(accountId)
```

Retrieves unrealized profit/loss for all positions.

**Parameters:**
- `accountId` (number): cTrader account ID

**Returns:** `Promise<{positionUnrealizedPnL: Object[], moneyDigits: number}>`

### Trading Methods

#### newOrder()

```javascript
const result = await client.newOrder(accountId, orderParams)
```

Places a new trading order.

**Parameters:**
- `accountId` (number): cTrader account ID
- `orderParams` (Object): Order parameters
  - `symbolId` (number): Symbol ID
  - `orderType` (OrderType): Order type (MARKET, LIMIT, STOP, etc.)
  - `tradeSide` (TradeSide): Trade side (BUY or SELL)
  - `volume` (number): Order volume in base units
  - `limitPrice` (number, optional): Limit price
  - `stopPrice` (number, optional): Stop price
  - `stopLoss` (number, optional): Stop loss price
  - `takeProfit` (number, optional): Take profit price
  - `comment` (string, optional): Order comment
  - `expirationTime` (number, optional): Expiration timestamp
  - `timeInForce` (TimeInForce, optional): Time in force type

**Returns:** `Promise<Object>` - Execution event payload

**Example:**
```javascript
import { OrderType, TradeSide } from './index.js';

const execution = await client.newOrder(accountId, {
  symbolId: 1, // EUR/USD
  orderType: OrderType.MARKET,
  tradeSide: TradeSide.BUY,
  volume: CTraderClient.lotsToVolume(0.1), // 0.1 lots
  stopLoss: 1.1800,
  takeProfit: 1.2000,
  comment: 'Test trade',
});
```

#### cancelOrder()

```javascript
const result = await client.cancelOrder(accountId, orderId)
```

Cancels a pending order.

**Parameters:**
- `accountId` (number): cTrader account ID
- `orderId` (number): Order ID to cancel

**Returns:** `Promise<Object>` - Execution event payload

#### amendOrder()

```javascript
const result = await client.amendOrder(accountId, orderId, amendments)
```

Modifies an existing pending order.

**Parameters:**
- `accountId` (number): cTrader account ID
- `orderId` (number): Order ID to amend
- `amendments` (Object): Order amendments
  - `limitPrice` (number, optional): New limit price
  - `stopPrice` (number, optional): New stop price
  - `volume` (number, optional): New volume
  - `expirationTime` (number, optional): New expiration time

**Returns:** `Promise<Object>` - Execution event payload

#### amendPositionSltp()

```javascript
const result = await client.amendPositionSltp(accountId, positionId, sltpParams)
```

Modifies stop loss and take profit for an open position.

**Parameters:**
- `accountId` (number): cTrader account ID
- `positionId` (number): Position ID
- `sltpParams` (Object): SL/TP parameters
  - `stopLoss` (number, optional): New stop loss price
  - `takeProfit` (number, optional): New take profit price

**Returns:** `Promise<Object>` - Execution event payload

#### closePosition()

```javascript
const result = await client.closePosition(accountId, positionId, volume)
```

Closes part or all of an open position.

**Parameters:**
- `accountId` (number): cTrader account ID
- `positionId` (number): Position ID to close
- `volume` (number): Volume to close in base units

**Returns:** `Promise<Object>` - Execution event payload

### Market Data Methods

#### getSymbols()

```javascript
const result = await client.getSymbols(accountId, includeArchived?)
```

Retrieves all available symbols for the account.

**Parameters:**
- `accountId` (number): cTrader account ID
- `includeArchived` (boolean, optional): Include archived symbols. Default: `false`

**Returns:** `Promise<{symbol: Object[], archivedSymbol: Object[]}>`

#### getSymbolsById()

```javascript
const result = await client.getSymbolsById(accountId, symbolIds)
```

Retrieves specific symbols by their IDs.

**Parameters:**
- `accountId` (number): cTrader account ID
- `symbolIds` (number[]): Array of symbol IDs

**Returns:** `Promise<{symbol: Object[], archivedSymbol: Object[]}>`

#### getAssets()

```javascript
const result = await client.getAssets(accountId)
```

Retrieves all available assets for the account.

**Parameters:**
- `accountId` (number): cTrader account ID

**Returns:** `Promise<{asset: Object[]}>`

#### getAssetClasses()

```javascript
const result = await client.getAssetClasses(accountId)
```

Retrieves asset classes for the account.

**Parameters:**
- `accountId` (number): cTrader account ID

**Returns:** `Promise<{assetClass: Object[]}>`

#### getSymbolCategories()

```javascript
const result = await client.getSymbolCategories(accountId)
```

Retrieves symbol categories for the account.

**Parameters:**
- `accountId` (number): cTrader account ID

**Returns:** `Promise<{symbolCategory: Object[]}>`

#### getSymbolsForConversion()

```javascript
const result = await client.getSymbolsForConversion(accountId, firstAssetId, lastAssetId)
```

Retrieves symbols available for conversion between two assets.

**Parameters:**
- `accountId` (number): cTrader account ID
- `firstAssetId` (number): First asset ID
- `lastAssetId` (number): Second asset ID

**Returns:** `Promise<{symbol: Object[]}>`

### Historical Data Methods

#### getTrendbars()

```javascript
const result = await client.getTrendbars(accountId, params)
```

Retrieves historical trendbar (candlestick) data.

**Parameters:**
- `accountId` (number): cTrader account ID
- `params` (Object): Request parameters
  - `symbolId` (number): Symbol ID
  - `period` (TrendbarPeriod): Time period (M1, M5, H1, D1, etc.)
  - `fromTimestamp` (number, optional): Start timestamp in milliseconds
  - `toTimestamp` (number, optional): End timestamp in milliseconds
  - `count` (number, optional): Number of bars to retrieve

**Returns:** `Promise<{trendbar: Object[], hasMore: boolean}>`

**Example:**
```javascript
import { TrendbarPeriod } from './index.js';

const { trendbar, hasMore } = await client.getTrendbars(accountId, {
  symbolId: 1, // EUR/USD
  period: TrendbarPeriod.H1, // 1-hour bars
  fromTimestamp: Date.now() - (7 * 24 * 60 * 60 * 1000), // 7 days ago
  count: 100,
});
```

#### getTickData()

```javascript
const result = await client.getTickData(accountId, params)
```

Retrieves historical tick data.

**Parameters:**
- `accountId` (number): cTrader account ID
- `params` (Object): Request parameters
  - `symbolId` (number): Symbol ID
  - `type` (QuoteType): Quote type (BID, ASK, or BOTH)
  - `fromTimestamp` (number, optional): Start timestamp in milliseconds
  - `toTimestamp` (number, optional): End timestamp in milliseconds

**Returns:** `Promise<{tickData: Object[], hasMore: boolean}>`

#### getDealList()

```javascript
const result = await client.getDealList(accountId, params?)
```

Retrieves deal history.

**Parameters:**
- `accountId` (number): cTrader account ID
- `params` (Object, optional): Request parameters
  - `fromTimestamp` (number, optional): Start timestamp in milliseconds
  - `toTimestamp` (number, optional): End timestamp in milliseconds
  - `maxRows` (number, optional): Maximum number of rows to return

**Returns:** `Promise<{deal: Object[], hasMore: boolean}>`

#### getDealListByPositionId()

```javascript
const result = await client.getDealListByPositionId(accountId, positionId, params?)
```

Retrieves deals for a specific position.

**Parameters:**
- `accountId` (number): cTrader account ID
- `positionId` (number): Position ID
- `params` (Object, optional): Request parameters
  - `fromTimestamp` (number, optional): Start timestamp in milliseconds
  - `toTimestamp` (number, optional): End timestamp in milliseconds
  - `maxRows` (number, optional): Maximum number of rows to return

**Returns:** `Promise<{deal: Object[], hasMore: boolean}>`

#### getOrderList()

```javascript
const result = await client.getOrderList(accountId, params?)
```

Retrieves order history.

**Parameters:**
- `accountId` (number): cTrader account ID
- `params` (Object, optional): Request parameters
  - `fromTimestamp` (number, optional): Start timestamp in milliseconds
  - `toTimestamp` (number, optional): End timestamp in milliseconds

**Returns:** `Promise<{order: Object[], hasMore: boolean}>`

#### getOrderListByPositionId()

```javascript
const result = await client.getOrderListByPositionId(accountId, positionId, params?)
```

Retrieves orders for a specific position.

**Parameters:**
- `accountId` (number): cTrader account ID
- `positionId` (number): Position ID
- `params` (Object, optional): Request parameters
  - `fromTimestamp` (number, optional): Start timestamp in milliseconds
  - `toTimestamp` (number, optional): End timestamp in milliseconds
  - `maxRows` (number, optional): Maximum number of rows to return

**Returns:** `Promise<{order: Object[], hasMore: boolean}>`

#### getOrderDetails()

```javascript
const result = await client.getOrderDetails(accountId, orderId)
```

Retrieves detailed information about a specific order.

**Parameters:**
- `accountId` (number): cTrader account ID
- `orderId` (number): Order ID

**Returns:** `Promise<{order: Object, deal: Object[]}>`

#### getCashFlowHistory()

```javascript
const result = await client.getCashFlowHistory(accountId, from, to)
```

Retrieves cash flow history (deposits, withdrawals, etc.).

**Parameters:**
- `accountId` (number): cTrader account ID
- `from` (number): Start timestamp in milliseconds
- `to` (number): End timestamp in milliseconds

**Returns:** `Promise<{depositWithdraw: Object[]}>`

### Subscription Methods

#### subscribeSpots()

```javascript
await client.subscribeSpots(accountId, symbolIds, timestamp?)
```

Subscribes to real-time spot price updates.

**Parameters:**
- `accountId` (number): cTrader account ID
- `symbolIds` (number[]): Array of symbol IDs to subscribe to
- `timestamp` (number, optional): Starting timestamp for subscription

**Returns:** `Promise<void>`

**Events:** Emits `spot` events for price updates

#### unsubscribeSpots()

```javascript
await client.unsubscribeSpots(accountId, symbolIds)
```

Unsubscribes from spot price updates.

**Parameters:**
- `accountId` (number): cTrader account ID
- `symbolIds` (number[]): Array of symbol IDs to unsubscribe from

**Returns:** `Promise<void>`

#### subscribeLiveTrendbar()

```javascript
await client.subscribeLiveTrendbar(accountId, symbolId, period)
```

Subscribes to live trendbar updates.

**Parameters:**
- `accountId` (number): cTrader account ID
- `symbolId` (number): Symbol ID
- `period` (TrendbarPeriod): Time period

**Returns:** `Promise<void>`

**Events:** Emits `spot` events containing trendbar data

#### unsubscribeLiveTrendbar()

```javascript
await client.unsubscribeLiveTrendbar(accountId, symbolId, period)
```

Unsubscribes from live trendbar updates.

**Parameters:**
- `accountId` (number): cTrader account ID
- `symbolId` (number): Symbol ID
- `period` (TrendbarPeriod): Time period

**Returns:** `Promise<void>`

#### subscribeDepthQuotes()

```javascript
await client.subscribeDepthQuotes(accountId, symbolIds)
```

Subscribes to market depth (DOM) updates.

**Parameters:**
- `accountId` (number): cTrader account ID
- `symbolIds` (number[]): Array of symbol IDs to subscribe to

**Returns:** `Promise<void>`

**Events:** Emits `depth` events for DOM updates

#### unsubscribeDepthQuotes()

```javascript
await client.unsubscribeDepthQuotes(accountId, symbolIds)
```

Unsubscribes from market depth updates.

**Parameters:**
- `accountId` (number): cTrader account ID
- `symbolIds` (number[]): Array of symbol IDs to unsubscribe from

**Returns:** `Promise<void>`

### Margin Methods

#### getExpectedMargin()

```javascript
const result = await client.getExpectedMargin(accountId, symbolId, volumes)
```

Calculates expected margin for potential trades.

**Parameters:**
- `accountId` (number): cTrader account ID
- `symbolId` (number): Symbol ID
- `volumes` (number[]): Array of volumes to calculate margin for

**Returns:** `Promise<{margin: Object[], moneyDigits: number}>`

#### getMarginCalls()

```javascript
const result = await client.getMarginCalls(accountId)
```

Retrieves margin call information.

**Parameters:**
- `accountId` (number): cTrader account ID

**Returns:** `Promise<{marginCall: Object[]}>`

#### updateMarginCall()

```javascript
const result = await client.updateMarginCall(accountId, marginCall)
```

Updates margin call settings.

**Parameters:**
- `accountId` (number): cTrader account ID
- `marginCall` (Object): Margin call configuration

**Returns:** `Promise<Object>`

#### getDynamicLeverage()

```javascript
const result = await client.getDynamicLeverage(accountId, leverageId)
```

Retrieves dynamic leverage information.

**Parameters:**
- `accountId` (number): cTrader account ID
- `leverageId` (number): Leverage ID

**Returns:** `Promise<{leverage: Object}>`

### Static Helper Methods

#### normalizePrice()

```javascript
const price = CTraderClient.normalizePrice(rawPrice)
```

Converts raw price (1/100000 units) to decimal price.

**Parameters:**
- `rawPrice` (number): Raw price from API

**Returns:** `number` - Normalized price

**Example:**
```javascript
const price = CTraderClient.normalizePrice(123456); // 1.23456
```

#### normalizeLots()

```javascript
const lots = CTraderClient.normalizeLots(rawVolume)
```

Converts raw volume to lots.

**Parameters:**
- `rawVolume` (number): Raw volume from API

**Returns:** `number` - Volume in lots

#### lotsToVolume()

```javascript
const volume = CTraderClient.lotsToVolume(lots)
```

Converts lots to raw volume.

**Parameters:**
- `lots` (number): Volume in lots

**Returns:** `number` - Raw volume for API

**Example:**
```javascript
const volume = CTraderClient.lotsToVolume(0.1); // 10000
```

#### normalizeMoneyValue()

```javascript
const value = CTraderClient.normalizeMoneyValue(value, digits)
```

Normalizes monetary values using the specified number of digits.

**Parameters:**
- `value` (number): Raw monetary value
- `digits` (number): Number of decimal digits

**Returns:** `number` - Normalized monetary value

**Example:**
```javascript
const balance = CTraderClient.normalizeMoneyValue(10053099944, 8); // 100.53099944
```

### Properties

#### connected

```javascript
const isConnected = client.connected
```

Returns the current connection state.

**Type:** `boolean`

### Events

The CTraderClient extends EventEmitter and emits the following events:

#### Connection Events

- `connected`: Emitted when WebSocket connection is established
- `disconnected`: Emitted when WebSocket connection is closed
  - Payload: `{code: number, reason: string}`
- `reconnecting`: Emitted before a reconnection attempt
  - Payload: `{attempt: number, delayMs: number}`
- `reconnected`: Emitted after successful reconnection
  - Payload: `{attempt: number}`

#### Error Events

- `error`: Emitted when any error occurs
  - Payload: `Error` object

#### Market Data Events

- `spot`: Emitted when spot price update is received
  - Payload: `ProtoOASpotEvent`
- `depth`: Emitted when market depth update is received
  - Payload: `ProtoOADepthEvent`

#### Trading Events

- `execution`: Emitted when server-initiated execution occurs
  - Payload: `ProtoOAExecutionEvent`
- `orderError`: Emitted when order error is received from server
  - Payload: `ProtoOAOrderErrorEvent`

#### Account Events

- `traderUpdate`: Emitted when account data changes
  - Payload: `ProtoOATraderUpdatedEvent`
- `trailingSLChanged`: Emitted when trailing stop loss moves
  - Payload: `ProtoOATrailingSLChangedEvent`
- `symbolChanged`: Emitted when symbol definition changes
  - Payload: `ProtoOASymbolChangedEvent`
- `marginChanged`: Emitted when position margin is updated
  - Payload: `ProtoOAMarginChangedEvent`
- `marginCallTrigger`: Emitted when margin call threshold is hit
  - Payload: `ProtoOAMarginCallTriggerEvent`
- `marginCallUpdate`: Emitted when margin call threshold changes
  - Payload: `ProtoOAMarginCallUpdateEvent`

#### Session Events

- `accountDisconnect`: Emitted when account session is dropped
  - Payload: `ProtoOAAccountDisconnectEvent`
- `accountsTokenInvalidated`: Emitted when token is invalidated
  - Payload: `ProtoOAAccountsTokenInvalidatedEvent`
- `clientDisconnect`: Emitted when server kills connection
  - Payload: `ProtoOAClientDisconnectEvent`

## CTraderError

Custom error class for cTrader API errors.

### Constructor

```javascript
new CTraderError(errorCode, description?, raw?)
```

**Parameters:**
- `errorCode` (string): Error code from API
- `description` (string, optional): Human-readable error description
- `raw` (Object, optional): Raw error response from API

### Properties

- `name` (string): Always 'CTraderError'
- `errorCode` (string): API error code
- `description` (string): Error description
- `raw` (Object): Raw error response

## Constants

The library exports various constants for use with API calls:

### OrderType

```javascript
import { OrderType } from './index.js';

OrderType.MARKET
OrderType.LIMIT
OrderType.STOP
OrderType.STOP_LIMIT
// ... other order types
```

### TradeSide

```javascript
import { TradeSide } from './index.js';

TradeSide.BUY
TradeSide.SELL
```

### TimeInForce

```javascript
import { TimeInForce } from './index.js';

TimeInForce.GOOD_TILL_CANCEL
TimeInRule.IMMEDIATE_OR_CANCEL
TimeInForce.FILL_OR_KILL
// ... other time in force types
```

### TrendbarPeriod

```javascript
import { TrendbarPeriod } from './index.js';

TrendbarPeriod.M1  // 1 minute
TrendbarPeriod.M5  // 5 minutes
TrendbarPeriod.H1  // 1 hour
TrendbarPeriod.D1  // 1 day
// ... other periods
```

### PayloadType

```javascript
import { PayloadType } from './index.js';

// All message payload types for advanced usage
PayloadType.NEW_ORDER_REQ
PayloadType.EXECUTION_EVENT
// ... many more
```

## EventEmitter

Custom event emitter implementation used by CTraderClient.

### Methods

- `on(event, listener)`: Add event listener
- `off(event, listener)`: Remove event listener
- `emit(event, ...args)`: Emit event
- `once(event, listener)`: Add one-time event listener

For more detailed information about the cTrader Open API protocol and message formats, refer to the official cTrader documentation at https://help.ctrader.com/open-api/