# Examples and Use Cases

This document provides comprehensive examples and real-world use cases for the ctrader-js library. Each example demonstrates different aspects of the API and common trading scenarios.

## Table of Contents

- [Basic Examples](#basic-examples)
  - [Account Information](#account-information)
  - [Market Data Subscription](#market-data-subscription)
  - [Simple Trade](#simple-trade)
- [Advanced Examples](#advanced-examples)
  - [Multi-Symbol Trading Bot](#multi-symbol-trading-bot)
  - [Risk Management System](#risk-management-system)
  - [Portfolio Analyzer](#portfolio-analyzer)
  - [Market Scanner](#market-scanner)
- [Environment-Specific Examples](#environment-specific-examples)
  - [Browser Application](#browser-application)
  - [Cloudflare Workers](#cloudflare-workers)
  - [Node.js Backend](#nodejs-backend)
- [Integration Examples](#integration-examples)
  - [Database Integration](#database-integration)
  - [Webhook Integration](#webhook-integration)
  - [Third-Party APIs](#third-party-apis)

## Basic Examples

### Account Information

Retrieve and display detailed account information including balance, equity, and open positions.

```javascript
/**
 * Example: Comprehensive Account Information
 */
import { CTraderClient } from '../index.js';

const client = new CTraderClient({
  clientId: process.env.CTRADER_CLIENT_ID,
  clientSecret: process.env.CTRADER_CLIENT_SECRET,
  env: process.env.ENV || 'demo',
  debug: process.env.DEBUG === '1',
});

async function getAccountInfo() {
  try {
    await client.connect();
    console.log('✓ Connected to cTrader API');

    // Get accounts
    const { ctidTraderAccount } = await client.getAccountsByToken(process.env.CTRADER_ACCESS_TOKEN);
    if (!ctidTraderAccount?.length) {
      throw new Error('No accounts found');
    }

    const accountId = ctidTraderAccount[0].ctidTraderAccountId;
    await client.authorizeAccount(accountId, process.env.CTRADER_ACCESS_TOKEN);
    console.log(`✓ Authorized account ${accountId}`);

    // Get detailed trader information
    const { trader } = await client.getTrader(accountId);
    
    // Display account summary
    console.log('\n=== ACCOUNT SUMMARY ===');
    console.log(`Account ID: ${accountId}`);
    console.log(`Account Type: ${trader.accountType}`);
    console.log(`Currency: ${trader.currency}`);
    console.log(`Balance: ${CTraderClient.normalizeMoneyValue(trader.balance, trader.moneyDigits)} ${trader.currency}`);
    console.log(`Equity: ${CTraderClient.normalizeMoneyValue(trader.equity, trader.moneyDigits)} ${trader.currency}`);
    console.log(`Margin: ${CTraderClient.normalizeMoneyValue(trader.margin, trader.moneyDigits)} ${trader.currency}`);
    console.log(`Free Margin: ${CTraderClient.normalizeMoneyValue(trader.freeMargin, trader.moneyDigits)} ${trader.currency}`);
    console.log(`Margin Level: ${trader.marginLevel?.toFixed(2)}%`);
    console.log(`Leverage: ${trader.leverageInCents ? trader.leverageInCents / 100 : 'Dynamic'}`);

    // Get open positions and orders
    const { position, order } = await client.reconcile(accountId);
    
    console.log('\n=== OPEN POSITIONS ===');
    if (position?.length) {
      position.forEach(pos => {
        const profit = CTraderClient.normalizeMoneyValue(pos.profit, trader.moneyDigits);
        console.log(`${pos.symbolId}: ${pos.tradeSide} ${CTraderClient.normalizeLots(pos.volume)} lots | P/L: ${profit} ${trader.currency}`);
      });
    } else {
      console.log('No open positions');
    }

    console.log('\n=== PENDING ORDERS ===');
    if (order?.length) {
      order.forEach(ord => {
        console.log(`${ord.symbolId}: ${ord.orderType} ${ord.tradeSide} ${CTraderClient.normalizeLots(ord.volume)} lots @ ${ord.limitPrice || ord.stopPrice}`);
      });
    } else {
      console.log('No pending orders');
    }

    await client.disconnect();
    console.log('\n✓ Disconnected');

  } catch (error) {
    console.error('Error:', error.message);
    await client.disconnect();
  }
}

getAccountInfo();
```

### Market Data Subscription

Subscribe to real-time market data for multiple symbols and display price updates.

```javascript
/**
 * Example: Real-time Market Data Subscription
 */
import { CTraderClient } from '../index.js';

const client = new CTraderClient({
  clientId: process.env.CTRADER_CLIENT_ID,
  clientSecret: process.env.CTRADER_CLIENT_SECRET,
  env: process.env.ENV || 'demo',
});

// Store latest prices
const latestPrices = new Map();

// Handle spot price updates
client.on('spot', (spotEvent) => {
  const { symbolId, bid, ask, timestamp } = spotEvent;
  const bidPrice = bid / 100000;
  const askPrice = ask / 100000;
  const spread = askPrice - bidPrice;
  
  latestPrices.set(symbolId, { bid: bidPrice, ask: askPrice, spread, timestamp });
  
  console.log(`${new Date(timestamp).toISOString()} | Symbol ${symbolId} | Bid: ${bidPrice.toFixed(5)} | Ask: ${askPrice.toFixed(5)} | Spread: ${spread.toFixed(5)}`);
});

// Handle connection events
client.on('connected', () => console.log('✓ Connected'));
client.on('disconnected', () => console.log('✗ Disconnected'));
client.on('error', (err) => console.error('Error:', err.message));

async function subscribeToMarketData() {
  try {
    await client.connect();

    // Get accounts and authorize
    const { ctidTraderAccount } = await client.getAccountsByToken(process.env.CTRADER_ACCESS_TOKEN);
    const accountId = ctidTraderAccount[0].ctidTraderAccountId;
    await client.authorizeAccount(accountId, process.env.CTRADER_ACCESS_TOKEN);

    // Get available symbols
    const { symbol } = await client.getSymbols(accountId);
    const majorPairs = symbol
      .filter(s => s.symbolName.includes('USD') && s.symbolName.length === 7)
      .slice(0, 5) // Get first 5 major pairs
      .map(s => s.symbolId);

    console.log(`Subscribing to symbols: ${majorPairs.join(', ')}`);

    // Subscribe to spot prices
    await client.subscribeSpots(accountId, majorPairs);

    // Display price updates every 10 seconds
    setInterval(() => {
      console.log('\n=== PRICE SUMMARY ===');
      latestPrices.forEach((price, symbolId) => {
        console.log(`Symbol ${symbolId}: ${price.bid.toFixed(5)} / ${price.ask.toFixed(5)} (Spread: ${price.spread.toFixed(5)})`);
      });
    }, 10000);

    // Keep the process running
    process.on('SIGINT', async () => {
      console.log('\nUnsubscribing and disconnecting...');
      await client.unsubscribeSpots(accountId, majorPairs);
      await client.disconnect();
      process.exit(0);
    });

  } catch (error) {
    console.error('Error:', error.message);
    await client.disconnect();
  }
}

subscribeToMarketData();
```

### Simple Trade

Place a market order with proper risk management and monitoring.

```javascript
/**
 * Example: Simple Trade with Risk Management
 */
import { CTraderClient, OrderType, TradeSide } from '../index.js';

const client = new CTraderClient({
  clientId: process.env.CTRADER_CLIENT_ID,
  clientSecret: process.env.CTRADER_CLIENT_SECRET,
  env: process.env.ENV || 'demo',
});

async function placeSimpleTrade() {
  try {
    await client.connect();

    // Get account
    const { ctidTraderAccount } = await client.getAccountsByToken(process.env.CTRADER_ACCESS_TOKEN);
    const accountId = ctidTraderAccount[0].ctidTraderAccountId;
    await client.authorizeAccount(accountId, process.env.CTRADER_ACCESS_TOKEN);

    // Get account info for risk calculation
    const { trader } = await client.getTrader(accountId);
    const balance = CTraderClient.normalizeMoneyValue(trader.balance, trader.moneyDigits);
    
    // Risk management: risk 1% of balance per trade
    const riskAmount = balance * 0.01;
    const stopLossPips = 20; // 20 pips stop loss
    const pipValue = 10; // For standard lot on EUR/USD (adjust per symbol)
    
    // Calculate position size based on risk
    const positionSize = Math.floor((riskAmount / stopLossPips) * pipValue);
    
    console.log(`Account Balance: ${balance} ${trader.currency}`);
    console.log(`Risk Amount: ${riskAmount} ${trader.currency} (1%)`);
    console.log(`Position Size: ${CTraderClient.normalizeLots(positionSize)} lots`);

    // Place market order
    const symbolId = 1; // EUR/USD
    const execution = await client.newOrder(accountId, {
      symbolId,
      orderType: OrderType.MARKET,
      tradeSide: TradeSide.BUY,
      volume: positionSize,
      stopLoss: 0, // Will be set after position opens
      takeProfit: 0, // Will be set after position opens
      comment: 'Simple trade example',
    });

    console.log('Order executed:', execution);

    // If position was opened, set stop loss and take profit
    if (execution.position) {
      const positionId = execution.position.positionId;
      const entryPrice = execution.position.executionPrice / 100000;
      
      // Calculate SL/TP levels
      const stopLossPrice = entryPrice - (stopLossPips / 100000);
      const takeProfitPrice = entryPrice + (stopLossPips * 2 / 100000); // 1:2 risk/reward
      
      console.log(`Position opened at ${entryPrice.toFixed(5)}`);
      console.log(`Setting SL at ${stopLossPrice.toFixed(5)} and TP at ${takeProfitPrice.toFixed(5)}`);
      
      // Set stop loss and take profit
      await client.amendPositionSltp(accountId, positionId, {
        stopLoss: Math.round(stopLossPrice * 100000),
        takeProfit: Math.round(takeProfitPrice * 100000),
      });
      
      console.log('✓ Stop loss and take profit set');
    }

    await client.disconnect();

  } catch (error) {
    console.error('Trade failed:', error.message);
    await client.disconnect();
  }
}

placeSimpleTrade();
```

## Advanced Examples

### Multi-Symbol Trading Bot

A sophisticated trading bot that monitors multiple symbols and executes trades based on technical indicators.

```javascript
/**
 * Example: Multi-Symbol Trading Bot with Technical Analysis
 */
import { CTraderClient, OrderType, TradeSide, TrendbarPeriod } from '../index.js';

class TradingBot {
  constructor(config) {
    this.client = new CTraderClient({
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      env: config.env || 'demo',
      debug: config.debug || false,
    });
    
    this.accountId = null;
    this.symbols = new Map(); // symbolId -> symbol info
    this.prices = new Map(); // symbolId -> latest price
    this.positions = new Map(); // symbolId -> position info
    this.indicators = new Map(); // symbolId -> indicator values
    this.config = config;
    
    this.setupEventHandlers();
  }
  
  setupEventHandlers() {
    this.client.on('spot', (spotEvent) => {
      const { symbolId, bid, ask, timestamp } = spotEvent;
      this.prices.set(symbolId, {
        bid: bid / 100000,
        ask: ask / 100000,
        timestamp,
      });
      
      // Update indicators when new price arrives
      this.updateIndicators(symbolId);
      
      // Check for trading signals
      this.checkTradingSignals(symbolId);
    });
    
    this.client.on('execution', (executionEvent) => {
      console.log('Execution event:', executionEvent);
      this.updatePositions();
    });
    
    this.client.on('error', (error) => {
      console.error('Bot error:', error.message);
    });
  }
  
  async start() {
    try {
      await this.client.connect();
      console.log('✓ Trading bot connected');
      
      // Setup account
      const { ctidTraderAccount } = await this.client.getAccountsByToken(this.config.accessToken);
      this.accountId = ctidTraderAccount[0].ctidTraderAccountId;
      await this.client.authorizeAccount(this.accountId, this.config.accessToken);
      
      // Load symbols
      await this.loadSymbols();
      
      // Subscribe to market data
      await this.subscribeToMarketData();
      
      // Load existing positions
      await this.updatePositions();
      
      // Start monitoring
      this.startMonitoring();
      
      console.log('✓ Trading bot started');
      
    } catch (error) {
      console.error('Failed to start bot:', error.message);
      throw error;
    }
  }
  
  async loadSymbols() {
    const { symbol } = await this.client.getSymbols(this.accountId);
    
    // Filter symbols based on configuration
    const targetSymbols = symbol.filter(s => 
      this.config.symbols.includes(s.symbolName)
    );
    
    targetSymbols.forEach(s => {
      this.symbols.set(s.symbolId, s);
    });
    
    console.log(`Loaded ${targetSymbols.length} symbols`);
  }
  
  async subscribeToMarketData() {
    const symbolIds = Array.from(this.symbols.keys());
    await this.client.subscribeSpots(this.accountId, symbolIds);
    console.log(`Subscribed to ${symbolIds.length} symbols`);
  }
  
  async updatePositions() {
    const { position } = await this.client.reconcile(this.accountId);
    this.positions.clear();
    
    position?.forEach(pos => {
      this.positions.set(pos.symbolId, {
        positionId: pos.positionId,
        tradeSide: pos.tradeSide,
        volume: pos.volume,
        entryPrice: pos.executionPrice / 100000,
        profit: pos.profit,
      });
    });
  }
  
  async updateIndicators(symbolId) {
    const price = this.prices.get(symbolId);
    if (!price) return;
    
    // Get historical data for indicators
    const { trendbar } = await this.client.getTrendbars(this.accountId, {
      symbolId,
      period: TrendbarPeriod.M15, // 15-minute bars
      count: 100, // Last 100 bars
    });
    
    if (trendbar.length < 20) return; // Need enough data for indicators
    
    // Calculate moving averages
    const closes = trendbar.map(bar => bar.close / 100000);
    const sma20 = this.calculateSMA(closes, 20);
    const sma50 = this.calculateSMA(closes, 50);
    
    // Calculate RSI
    const rsi = this.calculateRSI(closes, 14);
    
    this.indicators.set(symbolId, {
      sma20: sma20[sma20.length - 1],
      sma50: sma50[sma50.length - 1],
      rsi: rsi[rsi.length - 1],
      trend: sma20[sma20.length - 1] > sma50[sma50.length - 1] ? 'up' : 'down',
    });
  }
  
  calculateSMA(data, period) {
    const sma = [];
    for (let i = period - 1; i < data.length; i++) {
      const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      sma.push(sum / period);
    }
    return sma;
  }
  
  calculateRSI(data, period) {
    const rsi = [];
    const gains = [];
    const losses = [];
    
    for (let i = 1; i < data.length; i++) {
      const change = data[i] - data[i - 1];
      gains.push(change > 0 ? change : 0);
      losses.push(change < 0 ? Math.abs(change) : 0);
    }
    
    for (let i = period - 1; i < gains.length; i++) {
      const avgGain = gains.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period;
      const avgLoss = losses.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0) / period;
      
      if (avgLoss === 0) {
        rsi.push(100);
      } else {
        const rs = avgGain / avgLoss;
        rsi.push(100 - (100 / (1 + rs)));
      }
    }
    
    return rsi;
  }
  
  checkTradingSignals(symbolId) {
    const indicators = this.indicators.get(symbolId);
    const position = this.positions.get(symbolId);
    const price = this.prices.get(symbolId);
    
    if (!indicators || !price) return;
    
    // Trading logic
    if (!position) {
      // No open position - check for entry signals
      if (indicators.trend === 'up' && indicators.rsi < 70) {
        this.openPosition(symbolId, TradeSide.BUY);
      } else if (indicators.trend === 'down' && indicators.rsi > 30) {
        this.openPosition(symbolId, TradeSide.SELL);
      }
    } else {
      // Have open position - check for exit signals
      const shouldClose = this.shouldClosePosition(symbolId, position, indicators);
      if (shouldClose) {
        this.closePosition(symbolId, position.positionId);
      }
    }
  }
  
  shouldClosePosition(symbolId, position, indicators) {
    // Exit if trend reverses
    if (position.tradeSide === TradeSide.BUY && indicators.trend === 'down') {
      return true;
    }
    if (position.tradeSide === TradeSide.SELL && indicators.trend === 'up') {
      return true;
    }
    
    // Exit if RSI is overbought/oversold
    if (position.tradeSide === TradeSide.BUY && indicators.rsi > 80) {
      return true;
    }
    if (position.tradeSide === TradeSide.SELL && indicators.rsi < 20) {
      return true;
    }
    
    return false;
  }
  
  async openPosition(symbolId, tradeSide) {
    try {
      const symbol = this.symbols.get(symbolId);
      const price = this.prices.get(symbolId);
      
      // Calculate position size (1% risk)
      const { trader } = await this.client.getTrader(this.accountId);
      const balance = CTraderClient.normalizeMoneyValue(trader.balance, trader.moneyDigits);
      const riskAmount = balance * 0.01;
      const stopLossPips = 20;
      const volume = Math.floor((riskAmount / stopLossPips) * 10); // Simplified calculation
      
      console.log(`Opening ${tradeSide} position on ${symbol.symbolName} at ${price.ask.toFixed(5)}`);
      
      const execution = await this.client.newOrder(this.accountId, {
        symbolId,
        orderType: OrderType.MARKET,
        tradeSide,
        volume,
        comment: 'Trading bot',
      });
      
      console.log('Position opened:', execution.position?.positionId);
      
    } catch (error) {
      console.error(`Failed to open position on ${symbolId}:`, error.message);
    }
  }
  
  async closePosition(symbolId, positionId) {
    try {
      const position = this.positions.get(symbolId);
      console.log(`Closing position ${positionId} on ${symbolId}`);
      
      await client.closePosition(this.accountId, positionId, position.volume);
      console.log('Position closed');
      
    } catch (error) {
      console.error(`Failed to close position ${positionId}:`, error.message);
    }
  }
  
  startMonitoring() {
    // Log status every 30 seconds
    setInterval(() => {
      console.log('\n=== BOT STATUS ===');
      console.log(`Active positions: ${this.positions.size}`);
      console.log(`Monitored symbols: ${this.symbols.size}`);
      
      this.positions.forEach((pos, symbolId) => {
        const symbol = this.symbols.get(symbolId);
        const price = this.prices.get(symbolId);
        const profit = CTraderClient.normalizeMoneyValue(pos.profit, 2);
        console.log(`${symbol.symbolName}: ${pos.tradeSide} ${CTraderClient.normalizeLots(pos.volume)} lots | P/L: ${profit}`);
      });
    }, 30000);
  }
  
  async stop() {
    console.log('Stopping trading bot...');
    await this.client.disconnect();
    console.log('✓ Trading bot stopped');
  }
}

// Bot configuration
const botConfig = {
  clientId: process.env.CTRADER_CLIENT_ID,
  clientSecret: process.env.CTRADER_CLIENT_SECRET,
  accessToken: process.env.CTRADER_ACCESS_TOKEN,
  env: process.env.ENV || 'demo',
  symbols: ['EUR/USD', 'GBP/USD', 'USD/JPY', 'USD/CHF'], // Symbols to trade
  debug: process.env.DEBUG === '1',
};

// Start the bot
const bot = new TradingBot(botConfig);
bot.start().catch(console.error);

// Graceful shutdown
process.on('SIGINT', async () => {
  await bot.stop();
  process.exit(0);
});
```

### Risk Management System

A comprehensive risk management system that monitors account health and automatically manages risk.

```javascript
/**
 * Example: Risk Management System
 */
import { CTraderClient, OrderType, TradeSide } from '../index.js';

class RiskManager {
  constructor(config) {
    this.client = new CTraderClient({
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      env: config.env || 'demo',
    });
    
    this.accountId = null;
    this.config = config;
    this.riskMetrics = {
      maxDrawdown: config.maxDrawdown || 0.1, // 10%
      maxDailyLoss: config.maxDailyLoss || 0.05, // 5%
      maxPositionSize: config.maxPositionSize || 0.02, // 2% per position
      maxTotalExposure: config.maxTotalExposure || 0.1, // 10% total
      dailyPnL: 0,
      peakEquity: 0,
      currentDrawdown: 0,
    };
    
    this.setupEventHandlers();
  }
  
  setupEventHandlers() {
    this.client.on('execution', (executionEvent) => {
      this.updateRiskMetrics();
    });
    
    this.client.on('traderUpdate', (traderEvent) => {
      this.updateRiskMetrics();
    });
  }
  
  async start() {
    await this.client.connect();
    
    const { ctidTraderAccount } = await this.client.getAccountsByToken(this.config.accessToken);
    this.accountId = ctidTraderAccount[0].ctidTraderAccountId;
    await this.client.authorizeAccount(this.accountId, this.config.accessToken);
    
    // Initialize risk metrics
    const { trader } = await this.client.getTrader(this.accountId);
    this.riskMetrics.peakEquity = trader.equity;
    
    // Start monitoring
    this.startMonitoring();
    
    console.log('✓ Risk management system started');
  }
  
  async updateRiskMetrics() {
    try {
      const { trader } = await this.client.getTrader(this.accountId);
      const { position } = await this.client.reconcile(this.accountId);
      
      // Update daily P&L
      const currentEquity = trader.equity;
      this.riskMetrics.dailyPnL = currentEquity - this.riskMetrics.peakEquity;
      
      // Update drawdown
      if (currentEquity > this.riskMetrics.peakEquity) {
        this.riskMetrics.peakEquity = currentEquity;
        this.riskMetrics.currentDrawdown = 0;
      } else {
        this.riskMetrics.currentDrawdown = (this.riskMetrics.peakEquity - currentEquity) / this.riskMetrics.peakEquity;
      }
      
      // Check risk limits
      await this.checkRiskLimits(trader, position);
      
    } catch (error) {
      console.error('Error updating risk metrics:', error.message);
    }
  }
  
  async checkRiskLimits(trader, positions) {
    const balance = trader.balance;
    const equity = trader.equity;
    
    // Check maximum drawdown
    if (this.riskMetrics.currentDrawdown > this.riskMetrics.maxDrawdown) {
      console.warn(`⚠️ Maximum drawdown exceeded: ${(this.riskMetrics.currentDrawdown * 100).toFixed(2)}%`);
      await this.emergencyCloseAll(positions);
      return;
    }
    
    // Check daily loss limit
    if (this.riskMetrics.dailyPnL < -balance * this.riskMetrics.maxDailyLoss) {
      console.warn(`⚠️ Daily loss limit exceeded: ${this.riskMetrics.dailyPnL}`);
      await this.emergencyCloseAll(positions);
      return;
    }
    
    // Check position sizes
    for (const pos of positions) {
      const positionValue = Math.abs(pos.volume) * 100000; // Simplified calculation
      const positionRisk = positionValue / equity;
      
      if (positionRisk > this.riskMetrics.maxPositionSize) {
        console.warn(`⚠️ Position size too large: ${(positionRisk * 100).toFixed(2)}%`);
        await this.reducePositionSize(pos);
      }
    }
    
    // Check total exposure
    const totalExposure = this.calculateTotalExposure(positions, equity);
    if (totalExposure > this.riskMetrics.maxTotalExposure) {
      console.warn(`⚠️ Total exposure too high: ${(totalExposure * 100).toFixed(2)}%`);
      await this.reduceTotalExposure(positions);
    }
  }
  
  calculateTotalExposure(positions, equity) {
    let totalValue = 0;
    positions.forEach(pos => {
      totalValue += Math.abs(pos.volume) * 100000; // Simplified
    });
    return totalValue / equity;
  }
  
  async emergencyCloseAll(positions) {
    console.log('🚨 EMERGENCY: Closing all positions');
    
    for (const pos of positions) {
      try {
        await this.client.closePosition(this.accountId, pos.positionId, pos.volume);
        console.log(`Closed position ${pos.positionId}`);
      } catch (error) {
        console.error(`Failed to close position ${pos.positionId}:`, error.message);
      }
    }
    
    // Cancel all pending orders
    const { order } = await this.client.reconcile(this.accountId);
    for (const ord of order) {
      try {
        await this.client.cancelOrder(this.accountId, ord.orderId);
        console.log(`Cancelled order ${ord.orderId}`);
      } catch (error) {
        console.error(`Failed to cancel order ${ord.orderId}:`, error.message);
      }
    }
  }
  
  async reducePositionSize(position) {
    const reductionAmount = Math.floor(position.volume * 0.5); // Reduce by 50%
    
    try {
      await this.client.closePosition(this.accountId, position.positionId, reductionAmount);
      console.log(`Reduced position ${position.positionId} by ${CTraderClient.normalizeLots(reductionAmount)} lots`);
    } catch (error) {
      console.error(`Failed to reduce position ${position.positionId}:`, error.message);
    }
  }
  
  async reduceTotalExposure(positions) {
    // Close the smallest positions first
    const sortedPositions = positions.sort((a, b) => Math.abs(a.volume) - Math.abs(b.volume));
    const targetReduction = Math.floor(sortedPositions.length * 0.3); // Close 30% of positions
    
    for (let i = 0; i < targetReduction; i++) {
      await this.closePosition(sortedPositions[i]);
    }
  }
  
  async closePosition(position) {
    try {
      await this.client.closePosition(this.accountId, position.positionId, position.volume);
      console.log(`Closed position ${position.positionId}`);
    } catch (error) {
      console.error(`Failed to close position ${position.positionId}:`, error.message);
    }
  }
  
  startMonitoring() {
    // Update risk metrics every 10 seconds
    setInterval(() => {
      this.updateRiskMetrics();
    }, 10000);
    
    // Log risk status every minute
    setInterval(() => {
      this.logRiskStatus();
    }, 60000);
  }
  
  async logRiskStatus() {
    try {
      const { trader } = await this.client.getTrader(this.accountId);
      const { position } = await this.client.reconcile(this.accountId);
      
      console.log('\n=== RISK STATUS ===');
      console.log(`Balance: ${CTraderClient.normalizeMoneyValue(trader.balance, trader.moneyDigits)}`);
      console.log(`Equity: ${CTraderClient.normalizeMoneyValue(trader.equity, trader.moneyDigits)}`);
      console.log(`Daily P&L: ${this.riskMetrics.dailyPnL.toFixed(2)}`);
      console.log(`Current Drawdown: ${(this.riskMetrics.currentDrawdown * 100).toFixed(2)}%`);
      console.log(`Open Positions: ${position.length}`);
      console.log(`Total Exposure: ${(this.calculateTotalExposure(position, trader.equity) * 100).toFixed(2)}%`);
      
    } catch (error) {
      console.error('Error logging risk status:', error.message);
    }
  }
  
  getRiskMetrics() {
    return { ...this.riskMetrics };
  }
}

// Usage
const riskManager = new RiskManager({
  clientId: process.env.CTRADER_CLIENT_ID,
  clientSecret: process.env.CTRADER_CLIENT_SECRET,
  accessToken: process.env.CTRADER_ACCESS_TOKEN,
  env: process.env.ENV || 'demo',
  maxDrawdown: 0.1, // 10%
  maxDailyLoss: 0.05, // 5%
  maxPositionSize: 0.02, // 2%
  maxTotalExposure: 0.1, // 10%
});

riskManager.start().catch(console.error);
```

## Environment-Specific Examples

### Browser Application

A complete browser-based trading dashboard with real-time charts and position management.

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>cTrader Trading Dashboard</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; }
        .card { background: white; padding: 20px; margin: 10px 0; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .header { text-align: center; color: #333; }
        .status { padding: 10px; border-radius: 4px; margin: 10px 0; }
        .status.connected { background: #d4edda; color: #155724; }
        .status.disconnected { background: #f8d7da; color: #721c24; }
        .positions { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 10px; }
        .position { border: 1px solid #ddd; padding: 10px; border-radius: 4px; }
        .profit { color: #28a745; }
        .loss { color: #dc3545; }
        button { background: #007bff; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; }
        button:hover { background: #0056b3; }
        .form-group { margin: 10px 0; }
        label { display: block; margin-bottom: 5px; }
        input, select { width: 100%; padding: 8px; border: 1px solid #ddd; border-radius: 4px; }
        .price-ticker { font-family: monospace; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <h1 class="header">cTrader Trading Dashboard</h1>
        
        <div id="connectionStatus" class="status disconnected">Disconnected</div>
        
        <div class="card">
            <h2>Account Information</h2>
            <div id="accountInfo">Loading...</div>
        </div>
        
        <div class="card">
            <h2>Market Prices</h2>
            <div id="priceTicker" class="price-ticker">Loading...</div>
        </div>
        
        <div class="card">
            <h2>Open Positions</h2>
            <div id="positions" class="positions">Loading...</div>
        </div>
        
        <div class="card">
            <h2>Place Order</h2>
            <form id="orderForm">
                <div class="form-group">
                    <label for="symbol">Symbol:</label>
                    <select id="symbol" required>
                        <option value="">Select Symbol</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="orderType">Order Type:</label>
                    <select id="orderType" required>
                        <option value="MARKET">Market</option>
                        <option value="LIMIT">Limit</option>
                        <option value="STOP">Stop</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="tradeSide">Direction:</label>
                    <select id="tradeSide" required>
                        <option value="BUY">Buy</option>
                        <option value="SELL">Sell</option>
                    </select>
                </div>
                <div class="form-group">
                    <label for="volume">Volume (lots):</label>
                    <input type="number" id="volume" step="0.01" min="0.01" value="0.01" required>
                </div>
                <div class="form-group" id="priceGroup" style="display: none;">
                    <label for="price">Price:</label>
                    <input type="number" id="price" step="0.00001" required>
                </div>
                <button type="submit">Place Order</button>
            </form>
        </div>
    </div>

    <script type="module">
        import { CTraderClient, OrderType, TradeSide } from './index.js';

        class TradingDashboard {
            constructor() {
                this.client = new CTraderClient({
                    clientId: 'your_CTRADER_CLIENT_ID', // Replace with actual client ID
                    clientSecret: 'your_CTRADER_CLIENT_SECRET', // Replace with actual client secret
                    env: 'demo',
                });
                
                this.accountId = null;
                this.symbols = new Map();
                this.prices = new Map();
                
                this.setupEventHandlers();
                this.setupUI();
            }
            
            setupEventHandlers() {
                this.client.on('connected', () => {
                    this.updateConnectionStatus(true);
                    this.loadAccountInfo();
                });
                
                this.client.on('disconnected', () => {
                    this.updateConnectionStatus(false);
                });
                
                this.client.on('spot', (spotEvent) => {
                    this.updatePrice(spotEvent);
                });
                
                this.client.on('execution', (executionEvent) => {
                    this.loadPositions();
                });
                
                this.client.on('error', (error) => {
                    console.error('Client error:', error.message);
                    this.showError(error.message);
                });
            }
            
            setupUI() {
                // Order form handling
                const orderForm = document.getElementById('orderForm');
                const orderTypeSelect = document.getElementById('orderType');
                const priceGroup = document.getElementById('priceGroup');
                
                orderTypeSelect.addEventListener('change', () => {
                    const orderType = orderTypeSelect.value;
                    priceGroup.style.display = orderType === 'MARKET' ? 'none' : 'block';
                });
                
                orderForm.addEventListener('submit', (e) => {
                    e.preventDefault();
                    this.placeOrder();
                });
                
                // Connect button
                const connectButton = document.createElement('button');
                connectButton.textContent = 'Connect';
                connectButton.onclick = () => this.connect();
                document.querySelector('.header').after(connectButton);
            }
            
            async connect() {
                try {
                    // In a real application, get these from secure storage
                    const accessToken = 'your_CTRADER_ACCESS_TOKEN'; // Replace with actual token
                    
                    await this.client.connect();
                    
                    const { ctidTraderAccount } = await this.client.getAccountsByToken(accessToken);
                    this.accountId = ctidTraderAccount[0].ctidTraderAccountId;
                    await this.client.authorizeAccount(this.accountId, accessToken);
                    
                    await this.loadSymbols();
                    await this.subscribeToPrices();
                    await this.loadPositions();
                    
                } catch (error) {
                    this.showError(`Connection failed: ${error.message}`);
                }
            }
            
            async loadSymbols() {
                try {
                    const { symbol } = await this.client.getSymbols(this.accountId);
                    const symbolSelect = document.getElementById('symbol');
                    
                    symbolSelect.innerHTML = '<option value="">Select Symbol</option>';
                    
                    symbol.forEach(s => {
                        this.symbols.set(s.symbolId, s);
                        const option = document.createElement('option');
                        option.value = s.symbolId;
                        option.textContent = s.symbolName;
                        symbolSelect.appendChild(option);
                    });
                    
                } catch (error) {
                    console.error('Failed to load symbols:', error.message);
                }
            }
            
            async subscribeToPrices() {
                const symbolIds = Array.from(this.symbols.keys()).slice(0, 10); // Subscribe to first 10
                await this.client.subscribeSpots(this.accountId, symbolIds);
            }
            
            async loadAccountInfo() {
                try {
                    const { trader } = await this.client.getTrader(this.accountId);
                    const accountInfo = document.getElementById('accountInfo');
                    
                    accountInfo.innerHTML = `
                        <p><strong>Balance:</strong> ${this.formatMoney(trader.balance, trader.moneyDigits)}</p>
                        <p><strong>Equity:</strong> ${this.formatMoney(trader.equity, trader.moneyDigits)}</p>
                        <p><strong>Margin:</strong> ${this.formatMoney(trader.margin, trader.moneyDigits)}</p>
                        <p><strong>Free Margin:</strong> ${this.formatMoney(trader.freeMargin, trader.moneyDigits)}</p>
                        <p><strong>Margin Level:</strong> ${trader.marginLevel?.toFixed(2)}%</p>
                    `;
                    
                } catch (error) {
                    console.error('Failed to load account info:', error.message);
                }
            }
            
            async loadPositions() {
                try {
                    const { position } = await this.client.reconcile(this.accountId);
                    const positionsDiv = document.getElementById('positions');
                    
                    if (!position.length) {
                        positionsDiv.innerHTML = '<p>No open positions</p>';
                        return;
                    }
                    
                    positionsDiv.innerHTML = position.map(pos => {
                        const profit = this.formatMoney(pos.profit, 2);
                        const profitClass = pos.profit >= 0 ? 'profit' : 'loss';
                        const symbol = this.symbols.get(pos.symbolId);
                        
                        return `
                            <div class="position">
                                <h4>${symbol?.symbolName || pos.symbolId}</h4>
                                <p><strong>Type:</strong> ${pos.tradeSide}</p>
                                <p><strong>Volume:</strong> ${this.formatLots(pos.volume)}</p>
                                <p><strong>Entry:</strong> ${this.formatPrice(pos.executionPrice)}</p>
                                <p><strong>Profit:</strong> <span class="${profitClass}">${profit}</span></p>
                                <button onclick="dashboard.closePosition(${pos.positionId}, ${pos.volume})">Close</button>
                            </div>
                        `;
                    }).join('');
                    
                } catch (error) {
                    console.error('Failed to load positions:', error.message);
                }
            }
            
            updatePrice(spotEvent) {
                const { symbolId, bid, ask, timestamp } = spotEvent;
                const symbol = this.symbols.get(symbolId);
                
                if (!symbol) return;
                
                this.prices.set(symbolId, {
                    bid: bid / 100000,
                    ask: ask / 100000,
                    timestamp,
                });
                
                this.updatePriceTicker();
            }
            
            updatePriceTicker() {
                const tickerDiv = document.getElementById('priceTicker');
                const priceRows = Array.from(this.prices.entries())
                    .map(([symbolId, price]) => {
                        const symbol = this.symbols.get(symbolId);
                        const spread = (price.ask - price.bid).toFixed(5);
                        return `${symbol.symbolName}: ${price.bid.toFixed(5)} / ${price.ask.toFixed(5)} (Spread: ${spread})`;
                    })
                    .join('<br>');
                
                tickerDiv.innerHTML = priceRows || 'No price data available';
            }
            
            async placeOrder() {
                try {
                    const form = document.getElementById('orderForm');
                    const formData = new FormData(form);
                    
                    const symbolId = parseInt(formData.get('symbol'));
                    const orderType = OrderType[formData.get('orderType')];
                    const tradeSide = TradeSide[formData.get('tradeSide')];
                    const volume = this.client.lotsToVolume(parseFloat(formData.get('volume')));
                    
                    const orderParams = {
                        symbolId,
                        orderType,
                        tradeSide,
                        volume,
                    };
                    
                    if (orderType !== OrderType.MARKET) {
                        orderParams.limitPrice = Math.round(parseFloat(formData.get('price')) * 100000);
                    }
                    
                    const execution = await this.client.newOrder(this.accountId, orderParams);
                    
                    this.showSuccess('Order placed successfully');
                    this.loadPositions();
                    
                } catch (error) {
                    this.showError(`Order failed: ${error.message}`);
                }
            }
            
            async closePosition(positionId, volume) {
                try {
                    await this.client.closePosition(this.accountId, positionId, volume);
                    this.showSuccess('Position closed');
                    this.loadPositions();
                } catch (error) {
                    this.showError(`Failed to close position: ${error.message}`);
                }
            }
            
            updateConnectionStatus(connected) {
                const statusDiv = document.getElementById('connectionStatus');
                statusDiv.textContent = connected ? 'Connected' : 'Disconnected';
                statusDiv.className = `status ${connected ? 'connected' : 'disconnected'}`;
            }
            
            showError(message) {
                alert(`Error: ${message}`);
            }
            
            showSuccess(message) {
                alert(`Success: ${message}`);
            }
            
            formatMoney(value, digits) {
                return this.client.normalizeMoneyValue(value, digits).toFixed(digits);
            }
            
            formatLots(volume) {
                return this.client.normalizeLots(volume).toFixed(2);
            }
            
            formatPrice(price) {
                return (price / 100000).toFixed(5);
            }
        }
        
        // Initialize dashboard
        const dashboard = new TradingDashboard();
        window.dashboard = dashboard; // Make available for onclick handlers
    </script>
</body>
</html>
```

## Integration Examples

### Database Integration

Example of integrating ctrader-js with a database for logging trades and analytics.

```javascript
/**
 * Example: Database Integration for Trade Logging
 */
import { CTraderClient } from '../index.js';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

class TradeLogger {
  constructor(config) {
    this.client = new CTraderClient({
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      env: config.env || 'demo',
    });
    
    this.db = null;
    this.accountId = null;
    this.config = config;
  }
  
  async initialize() {
    // Initialize database
    this.db = await open({
      filename: this.config.databasePath || './trading.db',
      driver: sqlite3.Database
    });
    
    // Create tables
    await this.createTables();
    
    // Connect to cTrader
    await this.client.connect();
    
    const { ctidTraderAccount } = await this.client.getAccountsByToken(this.config.accessToken);
    this.accountId = ctidTraderAccount[0].ctidTraderAccountId;
    await this.client.authorizeAccount(this.accountId, this.config.accessToken);
    
    // Setup event handlers
    this.setupEventHandlers();
    
    console.log('✓ Trade logger initialized');
  }
  
  async createTables() {
    await this.db.exec(`
      CREATE TABLE IF NOT EXISTS trades (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        position_id INTEGER,
        symbol_id INTEGER,
        symbol_name TEXT,
        trade_side TEXT,
        volume INTEGER,
        entry_price REAL,
        exit_price REAL,
        profit REAL,
        commission REAL,
        swap REAL,
        open_time INTEGER,
        close_time INTEGER,
        comment TEXT,
        created_at INTEGER DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS account_snapshots (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_id INTEGER,
        balance REAL,
        equity REAL,
        margin REAL,
        free_margin REAL,
        margin_level REAL,
        open_positions INTEGER,
        timestamp INTEGER DEFAULT CURRENT_TIMESTAMP
      );
      
      CREATE TABLE IF NOT EXISTS price_data (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        symbol_id INTEGER,
        symbol_name TEXT,
        bid REAL,
        ask REAL,
        timestamp INTEGER DEFAULT CURRENT_TIMESTAMP
      );
    `);
  }
  
  setupEventHandlers() {
    // Log executions (trade opens/closes)
    this.client.on('execution', async (executionEvent) => {
      await this.logExecution(executionEvent);
    });
    
    // Log price data
    this.client.on('spot', async (spotEvent) => {
      await this.logPriceData(spotEvent);
    });
    
    // Periodic account snapshots
    setInterval(async () => {
      await this.logAccountSnapshot();
    }, 60000); // Every minute
  }
  
  async logExecution(executionEvent) {
    try {
      const { executionType, position, order, symbolId } = executionEvent;
      
      if (executionType === 'ORDER_ACCEPTED' && position) {
        // New position opened
        await this.db.run(`
          INSERT INTO trades (
            position_id, symbol_id, symbol_name, trade_side, volume,
            entry_price, open_time, comment
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `, [
          position.positionId,
          symbolId,
          await this.getSymbolName(symbolId),
          position.tradeSide,
          position.volume,
          position.executionPrice / 100000,
          position.executionTime,
          position.comment,
        ]);
        
        console.log(`Logged new position: ${position.positionId}`);
        
      } else if (executionType === 'POSITION_CLOSED' && position) {
        // Position closed
        await this.db.run(`
          UPDATE trades SET
            exit_price = ?,
            profit = ?,
            commission = ?,
            swap = ?,
            close_time = ?
          WHERE position_id = ?
        `, [
          position.executionPrice / 100000,
          position.profit,
          position.commission,
          position.swap,
          position.executionTime,
          position.positionId,
        ]);
        
        console.log(`Updated closed position: ${position.positionId}`);
      }
      
    } catch (error) {
      console.error('Failed to log execution:', error.message);
    }
  }
  
  async logPriceData(spotEvent) {
    try {
      const { symbolId, bid, ask } = spotEvent;
      const symbolName = await this.getSymbolName(symbolId);
      
      await this.db.run(`
        INSERT INTO price_data (symbol_id, symbol_name, bid, ask)
        VALUES (?, ?, ?, ?)
      `, [symbolId, symbolName, bid / 100000, ask / 100000]);
      
    } catch (error) {
      console.error('Failed to log price data:', error.message);
    }
  }
  
  async logAccountSnapshot() {
    try {
      const { trader } = await this.client.getTrader(this.accountId);
      const { position } = await this.client.reconcile(this.accountId);
      
      await this.db.run(`
        INSERT INTO account_snapshots (
          account_id, balance, equity, margin, free_margin, margin_level, open_positions
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `, [
        this.accountId,
        trader.balance,
        trader.equity,
        trader.margin,
        trader.freeMargin,
        trader.marginLevel,
        position?.length || 0,
      ]);
      
    } catch (error) {
      console.error('Failed to log account snapshot:', error.message);
    }
  }
  
  async getSymbolName(symbolId) {
    // Cache symbol names
    if (!this.symbolNames) {
      const { symbol } = await this.client.getSymbols(this.accountId);
      this.symbolNames = new Map(symbol.map(s => [s.symbolId, s.symbolName]));
    }
    
    return this.symbolNames.get(symbolId) || `Symbol ${symbolId}`;
  }
  
  async getTradeHistory(limit = 100) {
    return await this.db.all(`
      SELECT * FROM trades
      ORDER BY created_at DESC
      LIMIT ?
    `, [limit]);
  }
  
  async getAccountHistory(hours = 24) {
    const since = Date.now() - (hours * 60 * 60 * 1000);
    
    return await this.db.all(`
      SELECT * FROM account_snapshots
      WHERE timestamp > ?
      ORDER BY timestamp ASC
    `, [since]);
  }
  
  async getPriceHistory(symbolId, hours = 24) {
    const since = Date.now() - (hours * 60 * 60 * 1000);
    
    return await this.db.all(`
      SELECT * FROM price_data
      WHERE symbol_id = ? AND timestamp > ?
      ORDER BY timestamp ASC
    `, [symbolId, since]);
  }
  
  async getPerformanceMetrics() {
    const trades = await this.db.all(`
      SELECT 
        COUNT(*) as total_trades,
        SUM(CASE WHEN profit > 0 THEN 1 ELSE 0 END) as winning_trades,
        SUM(CASE WHEN profit < 0 THEN 1 ELSE 0 END) as losing_trades,
        SUM(profit) as total_profit,
        AVG(profit) as avg_profit,
        MAX(profit) as best_trade,
        MIN(profit) as worst_trade
      FROM trades
      WHERE close_time IS NOT NULL
    `);
    
    const metrics = trades[0];
    metrics.win_rate = metrics.total_trades > 0 ? (metrics.winning_trades / metrics.total_trades) * 100 : 0;
    metrics.profit_factor = metrics.losing_trades > 0 ? 
      Math.abs(metrics.total_profit / metrics.total_profit) : 0;
    
    return metrics;
  }
}

// Usage
const tradeLogger = new TradeLogger({
  clientId: process.env.CTRADER_CLIENT_ID,
  clientSecret: process.env.CTRADER_CLIENT_SECRET,
  accessToken: process.env.CTRADER_ACCESS_TOKEN,
  env: process.env.ENV || 'demo',
  databasePath: './trading.db',
});

tradeLogger.initialize().then(() => {
  console.log('Trade logging started');
  
  // Example queries
  setTimeout(async () => {
    const metrics = await tradeLogger.getPerformanceMetrics();
    console.log('Performance Metrics:', metrics);
    
    const recentTrades = await tradeLogger.getTradeHistory(10);
    console.log('Recent Trades:', recentTrades);
  }, 60000);
}).catch(console.error);
```

These examples demonstrate the versatility and power of the ctrader-js library across different use cases and environments. Each example can be adapted and extended to meet specific requirements and trading strategies.