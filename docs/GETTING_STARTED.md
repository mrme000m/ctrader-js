# Getting Started Guide

This guide will walk you through setting up and using the ctrader-js library to interact with the cTrader Open API.

## Prerequisites

Before you begin, you'll need:

1. **cTrader Open API Access**: Apply for API access at [cTrader Open API](https://openapi.ctrader.com/)
2. **API Credentials**: Client ID and Client Secret from your cTrader Open API application
3. **Access Token**: OAuth access token for account authorization
4. **Node.js 18+** (if using in Node.js environment)

## Installation

### Option 1: Install from npm (when published)

```bash
npm install ctrader-js
```

### Option 2: Use directly from source

```bash
# Clone the repository
git clone https://github.com/your-repo/ctrader-js.git
cd ctrader-js

# No dependencies needed - the library is self-contained
```

## Basic Setup

### 1. Environment Configuration

Create a `.env` file with your credentials:

```env
CTRADER_CLIENT_ID=your_CTRADER_CLIENT_ID_here
CTRADER_CLIENT_SECRET=your_CTRADER_CLIENT_SECRET_here
CTRADER_ACCESS_TOKEN=your_CTRADER_ACCESS_TOKEN_here
ENV=demo  # or 'live' for production
```

### 2. Import the Library

```javascript
// ES6 modules (recommended)
import { CTraderClient, OrderType, TradeSide } from './index.js';

// CommonJS (if using in Node.js with require)
const { CTraderClient, OrderType, TradeSide } = require('./index.js');
```

### 3. Create a Client Instance

```javascript
const client = new CTraderClient({
  clientId: process.env.CTRADER_CLIENT_ID,
  clientSecret: process.env.CTRADER_CLIENT_SECRET,
  env: process.env.ENV || 'demo', // 'demo' or 'live'
  debug: process.env.DEBUG === '1', // Enable debug logging
});
```

## Your First Connection

Let's create a simple script to connect and get account information:

```javascript
/**
 * Basic connection example
 */
import { CTraderClient } from './index.js';

const client = new CTraderClient({
  clientId: process.env.CTRADER_CLIENT_ID,
  clientSecret: process.env.CTRADER_CLIENT_SECRET,
  env: process.env.ENV || 'demo',
});

// Handle errors
client.on('error', (err) => {
  console.error('Client error:', err.message);
});

async function main() {
  try {
    // 1. Connect to the server
    await client.connect();
    console.log('✓ Connected to cTrader Open API');

    // 2. Get accounts for the access token
    const { ctidTraderAccount } = await client.getAccountsByToken(process.env.CTRADER_ACCESS_TOKEN);
    
    if (!ctidTraderAccount?.length) {
      console.log('No accounts found for this token');
      return;
    }

    // 3. Use the first account
    const accountId = ctidTraderAccount[0].ctidTraderAccountId;
    console.log(`✓ Found account: ${accountId}`);

    // 4. Authorize the account
    await client.authorizeAccount(accountId, process.env.CTRADER_ACCESS_TOKEN);
    console.log(`✓ Authorized account ${accountId}`);

    // 5. Get account information
    const { trader } = await client.getTrader(accountId);
    console.log('Account Information:');
    console.log(`  Balance: ${CTraderClient.normalizeMoneyValue(trader.balance, trader.moneyDigits ?? 2)}`);
    console.log(`  Account Type: ${trader.accountType}`);
    console.log(`  Currency: ${trader.currency}`);

    // 6. Disconnect when done
    await client.disconnect();
    console.log('✓ Disconnected');

  } catch (error) {
    console.error('Error:', error.message);
    await client.disconnect();
  }
}

// Run the example
main();
```

## Common Use Cases

### 1. Getting Market Data

```javascript
// Subscribe to real-time spot prices
client.on('spot', (spotEvent) => {
  console.log(`Price update for symbol ${spotEvent.symbolId}:`);
  console.log(`  Bid: ${spotEvent.bid / 100000}`);
  console.log(`  Ask: ${spotEvent.ask / 100000}`);
});

// Subscribe to specific symbols
const symbolIds = [1, 2, 3]; // EUR/USD, GBP/USD, USD/JPY
await client.subscribeSpots(accountId, symbolIds);
```

### 2. Placing a Trade

```javascript
import { OrderType, TradeSide } from './index.js';

// Place a market order
const executionEvent = await client.newOrder(accountId, {
  symbolId: 1, // EUR/USD
  orderType: OrderType.MARKET,
  tradeSide: TradeSide.BUY,
  volume: CTraderClient.lotsToVolume(0.1), // 0.1 lots
  comment: 'My first trade',
});

console.log('Order executed:', executionEvent);
```

### 3. Getting Historical Data

```javascript
import { TrendbarPeriod } from './index.js';

// Get daily candles for EUR/USD
const { trendbar, hasMore } = await client.getTrendbars(accountId, {
  symbolId: 1, // EUR/USD
  period: TrendbarPeriod.D1, // Daily
  fromTimestamp: Date.now() - (30 * 24 * 60 * 60 * 1000), // 30 days ago
  count: 100, // Get 100 candles
});

console.log(`Retrieved ${trendbar.length} candles`);
```

## Configuration Options

The CTraderClient constructor accepts various configuration options:

```javascript
const client = new CTraderClient({
  // Required
  clientId: 'your_CTRADER_CLIENT_ID',
  clientSecret: 'your_CTRADER_CLIENT_SECRET',
  
  // Optional
  env: 'demo', // 'demo' or 'live'
  wsUrl: 'wss://custom.ctraderapi.com:5035', // Custom WebSocket URL
  requestTimeoutMs: 10000, // Request timeout in milliseconds
  heartbeatIntervalMs: 10000, // Heartbeat interval
  autoReconnect: true, // Enable automatic reconnection
  reconnectDelayMs: 5000, // Base delay for reconnection attempts
  maxReconnectAttempts: 10, // Maximum reconnection attempts
  debug: false, // Enable debug logging
  WebSocket: CustomWebSocketClass, // Custom WebSocket implementation
});
```

## Error Handling

The library provides comprehensive error handling:

```javascript
// Listen for client errors
client.on('error', (error) => {
  if (error.errorCode === 'AUTHENTICATION_FAILED') {
    console.log('Authentication failed - check your credentials');
  } else if (error.errorCode === 'CONNECTION_LOST') {
    console.log('Connection lost - attempting to reconnect');
  } else {
    console.log('Error:', error.message);
  }
});

// Handle trading errors
try {
  await client.newOrder(accountId, {
    symbolId: 1,
    orderType: OrderType.MARKET,
    tradeSide: TradeSide.BUY,
    volume: CTraderClient.lotsToVolume(0.1),
  });
} catch (error) {
  if (error.errorCode === 'INSUFFICIENT_BALANCE') {
    console.log('Insufficient balance for this trade');
  } else if (error.errorCode === 'MARKET_CLOSED') {
    console.log('Market is currently closed');
  } else {
    console.log('Trade failed:', error.message);
  }
}
```

## Environment-Specific Setup

### Node.js

```javascript
// No special setup needed - uses native WebSocket in Node.js 18+
import { CTraderClient } from './index.js';
```

### Browser

```html
<!DOCTYPE html>
<html>
<head>
    <title>cTrader Example</title>
</head>
<body>
    <script type="module">
        import { CTraderClient } from './index.js';
        
        // Use the client in browser environment
        const client = new CTraderClient({
            clientId: 'your_CTRADER_CLIENT_ID',
            clientSecret: 'your_CTRADER_CLIENT_SECRET',
            env: 'demo',
        });
        
        // ... rest of your code
    </script>
</body>
</html>
```

### Cloudflare Workers

```javascript
// worker.js
import { CTraderClient } from './index.js';

export default {
  async fetch(request, env, ctx) {
    const client = new CTraderClient({
      clientId: env.CTRADER_CLIENT_ID,
      clientSecret: env.CTRADER_CLIENT_SECRET,
      env: env.CTRADER_ENV ?? 'demo',
      autoReconnect: false, // One-shot pattern for Workers
    });

    try {
      await client.connect();
      const { ctidTraderAccount } = await client.getAccountsByToken(env.CTRADER_ACCESS_TOKEN);
      
      // Do your work here...
      
      return Response.json({ success: true });
    } finally {
      ctx.waitUntil(client.disconnect());
    }
  },
};
```

## Next Steps

Now that you have a basic understanding of how to use the ctrader-js library:

1. **Explore the API Reference**: Check out the full API documentation
2. **Run the Examples**: Try the examples in the `examples/` directory
3. **Build Your Application**: Start building your trading application
4. **Read the Architecture Guide**: Understand how the library works internally

## Troubleshooting

### Common Issues

1. **Authentication Failed**
   - Check your CTRADER_CLIENT_ID and CTRADER_CLIENT_SECRET
   - Verify your CTRADER_ACCESS_TOKEN is valid and not expired
   - Ensure you're using the correct environment (demo/live)

2. **Connection Issues**
   - Check your internet connection
   - Verify firewall settings allow WebSocket connections
   - Try with debug mode enabled to see detailed logs

3. **Trading Errors**
   - Check if the market is open
   - Verify you have sufficient balance
   - Ensure the symbol ID is correct

### Getting Help

- Check the [API Reference](./API_REFERENCE.md) for detailed method documentation
- Review the [Error Handling Guide](./ERROR_HANDLING.md) for common error scenarios
- Look at the examples in the `examples/` directory
- Check the cTrader Open API documentation at https://help.ctrader.com/open-api/