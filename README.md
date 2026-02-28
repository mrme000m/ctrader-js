# ctrader-js

[![npm version](https://badge.fury.io/js/ctrader-js.svg)](https://badge.fury.io/js/ctrader-js)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Universal **cTrader Open API** client for **browsers**, **Node.js ≥ 18**, and **Cloudflare Workers**.

## ✨ Features

- 🌐 **Universal**: Works in browsers, Node.js, and Cloudflare Workers
- 🔄 **Real-time**: WebSocket-based with automatic reconnection
- 📊 **Complete**: Full coverage of all 90+ Open API messages
- 🎯 **Type-safe**: Comprehensive TypeScript definitions included
- 🚀 **Modern**: Promise-based API with async/await support
- 📡 **Event-driven**: EventEmitter for real-time market data
- 💪 **Robust**: Built-in error handling and retry logic
- 📦 **Zero Dependencies**: No runtime dependencies required

## 📚 Documentation

- **[Getting Started Guide](./docs/GETTING_STARTED.md)** - Setup and basic usage
- **[API Reference](./docs/API_REFERENCE.md)** - Complete API documentation
- **[Examples](./docs/EXAMPLES.md)** - Real-world usage examples
- **[Error Handling](./docs/ERROR_HANDLING.md)** - Troubleshooting and best practices
- **[TypeScript Support](./docs/TYPESCRIPT.md)** - TypeScript usage guide
- **[Architecture](./docs/ARCHITECTURE.md)** - Technical architecture overview
- **[Contributing](./docs/CONTRIBUTING.md)** - Development guidelines

## 🚀 Quick Start

### Installation

```bash
npm install ctrader-js
```

### Basic Usage

```javascript
import { CTraderClient, OrderType, TradeSide } from 'ctrader-js';

const client = new CTraderClient({
  clientId: process.env.CTRADER_CLIENT_ID,
  clientSecret: process.env.CTRADER_CLIENT_SECRET,
  env: 'demo', // 'demo' or 'live'
});

// Connect and authenticate
await client.connect();

// Get account information
const { ctidTraderAccount } = await client.getAccountsByToken(process.env.CTRADER_ACCESS_TOKEN);
const accountId = ctidTraderAccount[0].ctidTraderAccountId;
await client.authorizeAccount(accountId, process.env.CTRADER_ACCESS_TOKEN);

// Get account balance
const { trader } = await client.getTrader(accountId);
console.log('Balance:', CTraderClient.normalizeMoneyValue(trader.balance, trader.moneyDigits));

// Place a trade
const execution = await client.newOrder(accountId, {
  symbolId: 1, // EUR/USD
  orderType: OrderType.MARKET,
  tradeSide: TradeSide.BUY,
  volume: CTraderClient.lotsToVolume(0.1), // 0.1 lots
});

console.log('Order executed:', execution.positionId);

// Subscribe to real-time prices
client.on('spot', (event) => {
  console.log(`Price update: ${event.bid / 100000} / ${event.ask / 100000}`);
});

await client.subscribeSpots(accountId, [1]);

// Disconnect when done
await client.disconnect();
```

### TypeScript Usage

```typescript
import {
  CTraderClient,
  OrderType,
  TradeSide,
  type CTraderClientOptions,
  type NewOrderParams
} from 'ctrader-js';

const options: CTraderClientOptions = {
  clientId: process.env.CTRADER_CLIENT_ID!,
  clientSecret: process.env.CTRADER_CLIENT_SECRET!,
  env: 'demo',
};

const client = new CTraderClient(options);

const orderParams: NewOrderParams = {
  symbolId: 1,
  orderType: OrderType.MARKET,
  tradeSide: TradeSide.BUY,
  volume: CTraderClient.lotsToVolume(0.1),
};

const execution = await client.newOrder(accountId, orderParams);
```

## 🔧 Constructor Options

| Option | Type | Default | Description |
|---|---|---|---|
| `clientId` | `string` | **required** | OAuth app Client ID |
| `clientSecret` | `string` | **required** | OAuth app Client Secret |
| `env` | `'live'\|'demo'` | `'live'` | Target environment |
| `wsUrl` | `string` | derived | Override WebSocket URL |
| `requestTimeoutMs` | `number` | `10000` | Per-request timeout |
| `heartbeatIntervalMs` | `number` | `10000` | Heartbeat interval |
| `autoReconnect` | `boolean` | `true` | Re-connect on drop |
| `reconnectDelayMs` | `number` | `5000` | Base reconnect back-off |
| `maxReconnectAttempts` | `number` | `10` | Max auto-reconnect attempts |
| `WebSocket` | `class` | global | Custom WebSocket class |
| `debug` | `boolean` | `false` | Log every message to console |

## 📖 API Overview

### Connection Management
```javascript
await client.connect();     // Connect and authenticate
await client.disconnect();  // Disconnect gracefully
client.connected;           // Connection status
```

### Authentication
```javascript
await client.getAccountsByToken(accessToken);
await client.authorizeAccount(accountId, accessToken);
await client.refreshToken(refreshToken);
```

### Trading
```javascript
await client.newOrder(accountId, orderParams);
await client.cancelOrder(accountId, orderId);
await client.closePosition(accountId, positionId, volume);
```

### Market Data
```javascript
await client.getSymbols(accountId);
await client.subscribeSpots(accountId, symbolIds);
await client.getTrendbars(accountId, { symbolId, period, count });
```

### Events
```javascript
client.on('spot', (event) => { /* Price updates */ });
client.on('execution', (event) => { /* Trade executions */ });
client.on('error', (error) => { /* Error handling */ });
```

## 🌍 Environment Support

### Node.js
```javascript
import { CTraderClient } from 'ctrader-js';
// Works out of the box with Node.js 18+
```

### Browser
```html
<script type="module">
  import { CTraderClient } from './ctrader-js/index.js';
  // Works in modern browsers
</script>
```

### Cloudflare Workers
```javascript
import { CTraderClient } from 'ctrader-js';

export default {
  async fetch(request, env, ctx) {
    const client = new CTraderClient({
      clientId: env.CTRADER_CLIENT_ID,
      clientSecret: env.CTRADER_CLIENT_SECRET,
      autoReconnect: false, // One-shot pattern
    });
    
    await client.connect();
    // ... your logic
    ctx.waitUntil(client.disconnect());
  },
};
```

## 🎯 Examples

Check out the [examples directory](./examples/) for comprehensive usage examples covering all API features:

### 🔐 Authentication & Account Management
- **Account Info** - Basic account information and balance retrieval
- **Auth Management** - Complete authentication flow and multi-account operations

### 📊 Market Data
- **Symbols Info** - Retrieve symbol information and details
- **Stream Spots** - Real-time spot price streaming
- **Market Data Subscriptions** - Comprehensive real-time data (spots, trendbars, depth)
- **Historical Data** - Retrieve historical trendbars, tick data, and deal history

### 💼 Trading Operations
- **Place Order** - Basic market order placement and management
- **Order Management** - Advanced order operations (limit, stop, stop-limit, amend, cancel)
- **Position Management** - Position operations, SL/TP management, and P&L tracking
- **Advanced Trading** - Sophisticated trading strategies with risk management

### 💰 Risk & Margin Management
- **Margin & Leverage** - Margin calculations, leverage tiers, and margin call management

### ☁️ Deployment
- **Cloudflare Worker** - Example implementation for Cloudflare Workers environment

```bash
# Clone the repository
git clone https://github.com/mrme000m/ctrader-js.git
cd ctrader-js

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your cTrader API credentials

# Run examples
ENV=demo node examples/account-info.js
```

For detailed example documentation, see [examples/README.md](./examples/README.md).

## 🛠 Development

```bash
# Clone the repository
git clone https://github.com/your-repo/ctrader-js.git
cd ctrader-js

# Run tests
npm test

# Run examples
npm run example:info
npm run example:trade
npm run example:stream
```

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

## 🤝 Contributing

Contributions are welcome! Please see our [Contributing Guide](./docs/CONTRIBUTING.md) for details.

## 🔗 Links

- [cTrader Open API Documentation](https://help.ctrader.com/open-api/)
- [cTrader Open API Proto Messages](https://github.com/spotware/openapi-proto-messages)
- [Issue Tracker](https://github.com/your-repo/ctrader-js/issues)
- [Discussions](https://github.com/your-repo/ctrader-js/discussions)

---

## 📋 Full API Reference

### Connection

| Method | Returns | Description |
|---|---|---|
| `connect()` | `Promise<void>` | Open WebSocket + app auth |
| `disconnect()` | `Promise<void>` | Close gracefully |
| `connected` | `boolean` | Current state |

### Authentication & Accounts

| Method | Returns |
|---|---|
| `getAccountsByToken(accessToken)` | `{ctidTraderAccount[]}` |
| `authorizeAccount(accountId, accessToken)` | `{ctidTraderAccountId}` |
| `logoutAccount(accountId)` | `{ctidTraderAccountId}` |
| `getCtidProfile(accessToken)` | `{profile}` |
| `refreshToken(refreshToken)` | `{accessToken, expiresIn, refreshToken}` |
| `getVersion()` | `{version}` |

### Trader / Account Info

| Method | Returns |
|---|---|
| `getTrader(accountId)` | `{trader}` |
| `reconcile(accountId, returnProtectionOrders?)` | `{position[], order[]}` |
| `getPositionUnrealizedPnL(accountId)` | `{positionUnrealizedPnL[], moneyDigits}` |

### Symbols & Assets

| Method | Returns |
|---|---|
| `getSymbols(accountId, includeArchived?)` | `{symbol[], archivedSymbol[]}` |
| `getSymbolsById(accountId, symbolIds[])` | `{symbol[], archivedSymbol[]}` |
| `getAssets(accountId)` | `{asset[]}` |
| `getAssetClasses(accountId)` | `{assetClass[]}` |
| `getSymbolCategories(accountId)` | `{symbolCategory[]}` |
| `getSymbolsForConversion(accountId, firstAssetId, lastAssetId)` | `{symbol[]}` |

### Trading

| Method | Returns |
|---|---|
| `newOrder(accountId, params)` | `ExecutionEvent payload` |
| `cancelOrder(accountId, orderId)` | `ExecutionEvent payload` |
| `amendOrder(accountId, orderId, params)` | `ExecutionEvent payload` |
| `amendPositionSltp(accountId, positionId, params)` | `ExecutionEvent payload` |
| `closePosition(accountId, positionId, volume)` | `ExecutionEvent payload` |

### Historical Data

| Method | Returns |
|---|---|
| `getTrendbars(accountId, {symbolId, period, fromTimestamp?, toTimestamp?, count?})` | `{trendbar[], hasMore}` |
| `getTickData(accountId, {symbolId, type, fromTimestamp?, toTimestamp?})` | `{tickData[], hasMore}` |
| `getDealList(accountId, {fromTimestamp?, toTimestamp?, maxRows?})` | `{deal[], hasMore}` |
| `getDealListByPositionId(accountId, positionId, params?)` | `{deal[], hasMore}` |
| `getDealOffsetList(accountId, dealId)` | `{offsetBy[], offsetting[]}` |
| `getOrderList(accountId, {fromTimestamp?, toTimestamp?})` | `{order[], hasMore}` |
| `getOrderListByPositionId(accountId, positionId, params?)` | `{order[], hasMore}` |
| `getOrderDetails(accountId, orderId)` | `{order, deal[]}` |
| `getCashFlowHistory(accountId, from, to)` | `{depositWithdraw[]}` |

### Market Data Subscriptions (real-time)

| Method | Event emitted |
|---|---|
| `subscribeSpots(accountId, symbolIds[], timestamp?)` | `spot` |
| `unsubscribeSpots(accountId, symbolIds[])` | – |
| `subscribeLiveTrendbar(accountId, symbolId, period)` | embedded in `spot` |
| `unsubscribeLiveTrendbar(accountId, symbolId, period)` | – |
| `subscribeDepthQuotes(accountId, symbolIds[])` | `depth` |
| `unsubscribeDepthQuotes(accountId, symbolIds[])` | – |

### Margin & Leverage

| Method | Returns |
|---|---|
| `getExpectedMargin(accountId, symbolId, volumes[])` | `{margin[], moneyDigits}` |
| `getMarginCalls(accountId)` | `{marginCall[]}` |
| `updateMarginCall(accountId, marginCall)` | `{}` |
| `getDynamicLeverage(accountId, leverageId)` | `{leverage}` |

---

## Events

| Event | Payload | When |
|---|---|---|
| `connected` | – | WebSocket opened |
| `disconnected` | `{code, reason}` | WebSocket closed |
| `reconnecting` | `{attempt, delayMs}` | Before a reconnect attempt |
| `reconnected` | `{attempt}` | After successful reconnect |
| `error` | `Error` | Any error |
| `spot` | `ProtoOASpotEvent` | Bid/ask price tick |
| `execution` | `ProtoOAExecutionEvent` | Server-initiated execution |
| `orderError` | `ProtoOAOrderErrorEvent` | Order error from server |
| `depth` | `ProtoOADepthEvent` | DOM update |
| `traderUpdate` | `ProtoOATraderUpdatedEvent` | Account data changed |
| `trailingSLChanged` | `ProtoOATrailingSLChangedEvent` | Trailing SL moved |
| `symbolChanged` | `ProtoOASymbolChangedEvent` | Symbol definition changed |
| `marginChanged` | `ProtoOAMarginChangedEvent` | Position margin updated |
| `marginCallTrigger` | `ProtoOAMarginCallTriggerEvent` | Margin call threshold hit |
| `marginCallUpdate` | `ProtoOAMarginCallUpdateEvent` | Margin call threshold changed |
| `accountDisconnect` | `ProtoOAAccountDisconnectEvent` | Account session dropped |
| `accountsTokenInvalidated` | `ProtoOAAccountsTokenInvalidatedEvent` | Token invalidated |
| `clientDisconnect` | `ProtoOAClientDisconnectEvent` | Server killed connection |

---

## Static helpers

```js
CTraderClient.normalizePrice(rawPrice)         // e.g. 198000 → 1.98000
CTraderClient.normalizeLots(rawVolume)         // e.g. 100000 → 1 lot
CTraderClient.lotsToVolume(lots)               // e.g. 0.1 → 10000
CTraderClient.normalizeMoneyValue(val, digits) // e.g. 10053099944, 8 → 100.53099944
```

---

## Cloudflare Workers

The client uses the standard `WebSocket` constructor which is supported
natively in Cloudflare Workers. A one-shot pattern works for HTTP request
handlers; for long-lived streaming (e.g. spot feeds), use a **Durable Object**
to anchor the connection.

```js
// wrangler.toml
// compatibility_date = "2026-01-01"

// worker.js
import { CTraderClient } from './index.js';

export default {
  async fetch(request, env, ctx) {
    const client = new CTraderClient({
      clientId:     env.CTRADER_CLIENT_ID,
      clientSecret: env.CTRADER_CLIENT_SECRET,
      env:          env.CTRADER_ENV ?? 'demo',
      autoReconnect: false,   // one-shot
    });

    try {
      await client.connect();
      const { ctidTraderAccount } = await client.getAccountsByToken(env.CTRADER_ACCESS_TOKEN);
      //  … do work …
      return Response.json({ ok: true });
    } finally {
      ctx.waitUntil(client.disconnect());
    }
  },
};
```

See [examples/cloudflare-worker.js](examples/cloudflare-worker.js) for a full
example that returns account balance and open positions as JSON.

---

## Server hosts

| Environment | WebSocket URL |
|---|---|
| Live | `wss://live.ctraderapi.com:5035` |
| Demo | `wss://demo.ctraderapi.com:5035` |

---

## Protocol notes

- Messages are sent as **JSON text frames** over WebSocket
- All prices are in **1/100 000 units** (e.g. 1.23456 → 123456)
- Volumes are in **0.01 units** (e.g. 1 lot → 100 000)
- Timestamps are **Unix milliseconds** unless stated otherwise
- `moneyDigits` field indicates decimal exponent for monetary values
- The server sends a `ProtoHeartbeatEvent` in response to your heartbeats;
  neither needs to be handled by application code

## License

MIT
