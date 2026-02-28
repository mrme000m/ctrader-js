# cTrader-JS Examples

This directory contains comprehensive examples demonstrating all the features and capabilities of the ctrader-js library.

## 📋 Prerequisites

Before running any example, make sure you have:

1. **Environment Variables**: Copy `.env.example` to `.env` and fill in your credentials:
   ```bash
   cp .env.example .env
   # Edit .env with your cTrader API credentials
   ```

2. **Dependencies**: Install the required packages:
   ```bash
   npm install
   ```

3. **Node.js**: Version 18 or higher recommended

## 🚀 Quick Start

All examples automatically load environment variables from the `.env` file using the shared `config.js` module.

```bash
# Run any example
ENV=demo node examples/account-info.js
```

## 📁 Example Categories

### 🔐 Authentication & Account Management
- **[`auth-account-management.js`](./auth-account-management.js)** - Complete authentication flow, token management, and multi-account operations

### 📊 Market Data
- **[`symbols-info.js`](./symbols-info.js)** - Retrieve symbol information, categories, and details
- **[`stream-spots.js`](./stream-spots.js)** - Real-time spot price streaming
- **[`market-data-subscriptions.js`](./market-data-subscriptions.js)** - Comprehensive market data subscriptions (spots, trendbars, depth)
- **[`historical-data.js`](./historical-data.js)** - Retrieve historical trendbars, tick data, and deal history

### 💼 Trading Operations
- **[`place-order.js`](./place-order.js)** - Basic market order placement and immediate closure
- **[`order-management.js`](./order-management.js)** - Advanced order operations (limit, stop, stop-limit, amend, cancel)
- **[`position-management.js`](./position-management.js)** - Position operations, SL/TP management, and P&L tracking
- **[`advanced-trading.js`](./advanced-trading.js)** - Sophisticated trading strategies with risk management

### 💰 Risk & Margin Management
- **[`margin-leverage.js`](./margin-leverage.js)** - Margin calculations, leverage tiers, and margin call management

### 📈 Account Information
- **[`account-info.js`](./account-info.js)** - Basic account information and balance retrieval

### ☁️ Cloudflare Workers
- **[`cloudflare-worker.js`](./cloudflare-worker.js)** - Example implementation for Cloudflare Workers environment

## 🔧 Configuration

All examples use the shared configuration system in [`config.js`](./config.js):

```javascript
import { config } from './config.js';

// Automatically loads:
// - CTRADER_CLIENT_ID
// - CTRADER_CLIENT_SECRET  
// - CTRADER_ACCESS_TOKEN
// - CTRADER_ACCOUNT_ID
// - CTRADER_HOST (default: live.ctraderapi.com)
// - CTRADER_PORT (default: 5035)
// - CTRADER_USE_SSL (default: true)
```

## 🎯 Example Usage Patterns

### Basic Trading Workflow
```javascript
import { CTraderClient } from '../index.js';
import { config } from './config.js';

const client = new CTraderClient({
  clientId: config.clientId,
  clientSecret: config.clientSecret,
  env: 'demo'
});

await client.connect();
await client.authorizeAccount(config.accountId, config.accessToken);

// Place order
const result = await client.marketOrder(accountId, symbolId, TradeSide.BUY, volume);

await client.disconnect();
```

### Real-time Data Streaming
```javascript
// Subscribe to events
client.on('spot', (evt) => {
  console.log(`Price: ${evt.bid / 100000}/${evt.ask / 100000}`);
});

client.on('execution', (evt) => {
  console.log(`Execution: ${evt.executionType}`);
});

// Subscribe to data
await client.subscribeSpots(accountId, [1, 2, 3]);
```

### Risk Management
```javascript
// Calculate position size based on risk
const riskPercent = 0.02; // 2% risk
const accountBalance = trader.balance / 100000;
const riskAmount = accountBalance * riskPercent;

// Set SL/TP using pips helper
await client.setSlTpInPips(accountId, positionId, entryPrice, tradeSide, digits, {
  stopLossPips: 20,
  takeProfitPips: 40
});
```

## 🛡️ Safety Notes

- **Demo Environment**: Always test in demo environment first using `ENV=demo`
- **Risk Management**: Never risk more than you can afford to lose
- **Error Handling**: All examples include proper error handling
- **Connection Management**: Always disconnect properly to free server resources

## 📚 Learning Path

1. **Start with**: `account-info.js` - Basic connection and account info
2. **Market Data**: `symbols-info.js` → `stream-spots.js` → `market-data-subscriptions.js`
3. **Trading**: `place-order.js` → `order-management.js` → `position-management.js`
4. **Advanced**: `advanced-trading.js` → `margin-leverage.js`
5. **Deployment**: `cloudflare-worker.js`

## 🔍 Debugging

Enable debug mode by setting the environment variable:

```bash
DEBUG=1 ENV=demo node examples/account-info.js
```

This will provide detailed logging of API requests and responses.

## ❓ Troubleshooting

### Common Issues

1. **"Missing required environment variable"**
   - Ensure your `.env` file is properly configured
   - Check that all required variables are present

2. **"No accounts found for this token"**
   - Verify your access token is valid
   - Check that the token has the required permissions

3. **Connection timeouts**
   - Check your internet connection
   - Verify the host and port settings
   - Try with demo environment first

4. **Order rejections**
   - Verify symbol ID is correct
   - Check trading hours for the symbol
   - Ensure sufficient margin is available

### Getting Help

- Check the [main documentation](../docs/)
- Review the [API reference](../docs/API_REFERENCE.md)
- Examine the [error handling guide](../docs/ERROR_HANDLING.md)

## 🤝 Contributing

Have an idea for a new example? Please:

1. Follow the existing code style
2. Use the shared configuration system
3. Include comprehensive error handling
4. Add clear documentation and comments
5. Test thoroughly in demo environment

Submit a pull request with your example!