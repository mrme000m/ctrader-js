/**
 * Example: Advanced Trading Strategies
 *
 * Demonstrates advanced trading operations including:
 * - Market range orders
 * - Complex order management
 * - Risk management with SL/TP
 * - Position monitoring and adjustment
 * - Trading workflow automation
 *
 * Usage:
 *   ENV=demo node examples/advanced-trading.js
 */

import { CTraderClient, OrderType, TradeSide, TimeInForce, TrendbarPeriod } from '../index.js';
import { config } from './config.js';

const client = new CTraderClient({
  clientId: config.clientId,
  clientSecret: config.clientSecret,
  env: process.env.ENV ?? 'demo',
  debug: process.env.DEBUG === '1',
});

// Event handlers for real-time monitoring
client.on('error', (err) => console.error('[error]', err.message));
client.on('execution', (evt) => {
  if (evt.isServerEvent) {
    console.log(`[execution] ${evt.executionType} - Position: ${evt.position?.positionId || 'N/A'}`);
  }
});

client.on('spot', (evt) => {
  if (evt.symbolId === 1) { // Monitor EUR/USD
    const bid = evt.bid ? (evt.bid / 100000).toFixed(5) : 'N/A';
    const ask = evt.ask ? (evt.ask / 100000).toFixed(5) : 'N/A';
    console.log(`[price] EUR/USD: ${bid}/${ask}`);
  }
});

class TradingBot {
  constructor(accountId) {
    this.accountId = accountId;
    this.positions = new Map();
    this.orders = new Map();
    this.riskPerTrade = 0.02; // 2% risk per trade
  }

  async initialize() {
    // Get current account state
    const trader = await client.getTrader(this.accountId);
    this.balance = trader.trader.balance / 100000;
    this.equity = trader.trader.equity / 100000;
    
    console.log(`Account initialized - Balance: ${this.balance}, Equity: ${this.equity}`);
    
    // Get current positions
    const reconcile = await client.reconcile(this.accountId);
    if (reconcile.position) {
      reconcile.position.forEach(pos => {
        this.positions.set(pos.positionId, pos);
      });
    }
    
    console.log(`Current positions: ${this.positions.size}`);
  }

  calculatePositionSize(entryPrice, stopLoss, digits = 5) {
    // Calculate position size based on risk management
    const riskAmount = this.balance * this.riskPerTrade;
    const pipValue = 0.0001; // For EUR/USD
    const stopLossDistance = Math.abs(entryPrice - stopLoss);
    const positionSize = riskAmount / (stopLossDistance / pipValue);
    
    // Convert to lots and round to 0.01
    const lots = Math.floor(positionSize * 100) / 100;
    return Math.max(0.01, Math.min(lots, 1.0)); // Min 0.01, Max 1.0 lots
  }

  async placeMarketRangeOrder(symbolId, tradeSide, volume, rangePips = 5) {
    const range = rangePips * 10; // Convert pips to price units
    
    const order = await client.marketRangeOrder(
      this.accountId,
      symbolId,
      tradeSide,
      volume,
      -range, // Negative for buy (below market)
      range,  // Positive for sell (above market)
      {
        comment: 'Market range order',
        timeInForce: TimeInForce.IMMEDIATE_OR_CANCEL,
      }
    );
    
    console.log(`Market range order placed: ${order.orderId}`);
    return order;
  }

  async placeBracketOrder(symbolId, tradeSide, volume, entryPrice, stopLossPips, takeProfitPips) {
    const digits = 5; // EUR/USD digits
    
    // Calculate SL/TP prices
    const pipValue = 0.0001;
    const stopLossPrice = tradeSide === TradeSide.BUY 
      ? entryPrice - (stopLossPips * pipValue)
      : entryPrice + (stopLossPips * pipValue);
    const takeProfitPrice = tradeSide === TradeSide.BUY
      ? entryPrice + (takeProfitPips * pipValue)
      : entryPrice - (takeProfitPips * pipValue);

    // Place main order
    const order = await client.newOrder(this.accountId, {
      symbolId,
      orderType: OrderType.LIMIT,
      tradeSide,
      volume,
      limitPrice: entryPrice,
      stopLoss: Math.round(stopLossPrice * 100000),
      takeProfit: Math.round(takeProfitPrice * 100000),
      comment: `Bracket order - SL:${stopLossPips}pips TP:${takeProfitPips}pips`,
      timeInForce: TimeInForce.GOOD_TILL_CANCEL,
    });

    console.log(`Bracket order placed: ${order.orderId}`);
    this.orders.set(order.orderId, {
      symbolId,
      tradeSide,
      volume,
      entryPrice,
      stopLossPrice,
      takeProfitPrice,
    });

    return order;
  }

  async monitorPositions() {
    const reconcile = await client.reconcile(this.accountId);
    const currentPositions = reconcile.position || [];

    // Check for position changes
    for (const position of currentPositions) {
      if (!this.positions.has(position.positionId)) {
        // New position opened
        console.log(`🟢 New position: ${position.positionId} - ${position.symbolId} ${position.tradeSide}`);
        this.positions.set(position.positionId, position);
      } else {
        // Check for SL/TP adjustments
        const oldPosition = this.positions.get(position.positionId);
        if (oldPosition.stopLoss !== position.stopLoss || oldPosition.takeProfit !== position.takeProfit) {
          console.log(`🔄 Position ${position.positionId} SL/TP updated`);
        }
      }
    }

    // Check for closed positions
    for (const [positionId, position] of this.positions) {
      if (!currentPositions.find(p => p.positionId === positionId)) {
        console.log(`🔴 Position closed: ${positionId}`);
        this.positions.delete(positionId);
      }
    }

    this.positions.clear();
    currentPositions.forEach(pos => this.positions.set(pos.positionId, pos));
  }

  async trailingStop(positionId, trailingPips = 20) {
    const position = this.positions.get(positionId);
    if (!position) return;

    const pipValue = 0.0001;
    const currentPrice = position.currentPrice / 100000;
    const currentSL = position.stopLoss ? position.stopLoss / 100000 : null;

    let newStopLoss = currentSL;

    if (position.tradeSide === TradeSide.BUY) {
      // For long positions, move SL up as price increases
      const trailingDistance = trailingPips * pipValue;
      const potentialSL = currentPrice - trailingDistance;
      
      if (!currentSL || potentialSL > currentSL) {
        newStopLoss = potentialSL;
      }
    } else {
      // For short positions, move SL down as price decreases
      const trailingDistance = trailingPips * pipValue;
      const potentialSL = currentPrice + trailingDistance;
      
      if (!currentSL || potentialSL < currentSL) {
        newStopLoss = potentialSL;
      }
    }

    if (newStopLoss && newStopLoss !== currentSL) {
      await client.amendPositionSltp(this.accountId, positionId, {
        stopLoss: Math.round(newStopLoss * 100000),
      });
      console.log(`📍 Trailing stop updated for position ${positionId}: ${newStopLoss.toFixed(5)}`);
    }
  }

  async getMarketAnalysis(symbolId) {
    // Get recent trendbars for basic analysis
    const now = Date.now();
    const oneDayAgo = now - (24 * 60 * 60 * 1000);

    const trendbars = await client.getTrendbars(this.accountId, {
      symbolId,
      period: TrendbarPeriod.H1,
      fromTimestamp: oneDayAgo,
      toTimestamp: now,
    });

    if (!trendbars.trendbar || trendbars.trendbar.length < 20) {
      return null;
    }

    const candles = trendbars.trendbar.slice(-20); // Last 20 candles
    const closes = candles.map(c => c.close / 100000);
    
    // Simple moving average
    const sma = closes.reduce((sum, price) => sum + price, 0) / closes.length;
    const currentPrice = closes[closes.length - 1];
    
    // Price action analysis
    const high = Math.max(...candles.map(c => c.high / 100000));
    const low = Math.min(...candles.map(c => c.low / 100000));
    const range = high - low;
    
    return {
      currentPrice,
      sma,
      high,
      low,
      range,
      trend: currentPrice > sma ? 'bullish' : 'bearish',
      position: (currentPrice - low) / range, // Position within range (0-1)
    };
  }
}

async function main() {
  await client.connect();
  console.log('✓ Connected');

  const { ctidTraderAccount } = await client.getAccountsByToken(config.accessToken);
  if (!ctidTraderAccount?.length) throw new Error('No accounts found');

  const accountId = ctidTraderAccount[0].ctidTraderAccountId;
  await client.authorizeAccount(accountId, config.accessToken);
  console.log(`✓ Authorised account ${accountId}`);

  try {
    // Initialize trading bot
    const bot = new TradingBot(accountId);
    await bot.initialize();

    // Subscribe to market data for monitoring
    await client.subscribeSpots(accountId, [1]); // EUR/USD
    console.log('✓ Subscribed to EUR/USD price feed');

    // Market analysis
    console.log('\n=== Market Analysis ===');
    const analysis = await bot.getMarketAnalysis(1); // EUR/USD
    if (analysis) {
      console.log(`Current Price: ${analysis.currentPrice.toFixed(5)}`);
      console.log(`SMA (20 H1): ${analysis.sma.toFixed(5)}`);
      console.log(`Trend: ${analysis.trend}`);
      console.log(`Range Position: ${(analysis.position * 100).toFixed(1)}%`);
    }

    // Example 1: Market range order
    console.log('\n=== Example 1: Market Range Order ===');
    const volume = CTraderClient.lotsToVolume(0.01);
    const rangeOrder = await bot.placeMarketRangeOrder(1, TradeSide.BUY, volume, 3);
    
    // Wait for execution
    await new Promise(resolve => setTimeout(resolve, 2000));
    await bot.monitorPositions();

    // Example 2: Bracket order with risk management
    console.log('\n=== Example 2: Bracket Order ===');
    if (analysis) {
      const entryPrice = analysis.currentPrice;
      const positionSize = bot.calculatePositionSize(entryPrice, entryPrice - 0.0020); // 20 pips SL
      const bracketVolume = CTraderClient.lotsToVolume(positionSize);
      
      const bracketOrder = await bot.placeBracketOrder(
        1, // EUR/USD
        TradeSide.SELL,
        bracketVolume,
        entryPrice + 0.0010, // Entry 10 pips above current
        20, // 20 pips stop loss
        40  // 40 pips take profit
      );
    }

    // Example 3: Trailing stop demonstration
    console.log('\n=== Example 3: Trailing Stop Management ===');
    if (bot.positions.size > 0) {
      const positionId = Array.from(bot.positions.keys())[0];
      console.log(`Applying trailing stop to position ${positionId}`);
      
      // Monitor and update trailing stop for a few iterations
      for (let i = 0; i < 5; i++) {
        await new Promise(resolve => setTimeout(resolve, 3000));
        await bot.trailingStop(positionId, 15); // 15 pip trailing stop
      }
    }

    // Example 4: Position monitoring and risk assessment
    console.log('\n=== Example 4: Risk Assessment ===');
    await bot.monitorPositions();
    
    if (bot.positions.size > 0) {
      let totalRisk = 0;
      for (const [positionId, position] of bot.positions) {
        const pnl = position.grossPnL / 100000;
        const riskAmount = Math.abs(pnl);
        totalRisk += riskAmount;
        
        console.log(`Position ${positionId}: P&L = ${pnl.toFixed(2)}, Risk = ${riskAmount.toFixed(2)}`);
      }
      
      const riskPercent = (totalRisk / bot.equity) * 100;
      console.log(`Total portfolio risk: ${riskPercent.toFixed(2)}%`);
      
      if (riskPercent > 5) {
        console.log('⚠️  High portfolio risk - consider reducing positions');
      }
    }

    console.log('\n=== Advanced Trading Examples Complete ===');
    console.log('Note: This is for demonstration purposes only.');
    console.log('Always implement proper risk management in live trading.');

  } catch (error) {
    console.error('Error in advanced trading:', error.message);
  }

  await client.disconnect();
  console.log('✓ Disconnected');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});