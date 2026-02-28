/**
 * Example: Market Data Subscriptions
 *
 * Demonstrates real-time market data subscriptions including:
 * - Spot price subscriptions
 * - Live trendbar subscriptions
 * - Depth quote subscriptions
 * - Handling real-time events
 *
 * Usage:
 *   ENV=demo node examples/market-data-subscriptions.js
 */

import { CTraderClient, TrendbarPeriod } from '../index.js';
import { config } from './config.js';

const client = new CTraderClient({
  clientId: config.clientId,
  clientSecret: config.clientSecret,
  env: process.env.ENV ?? 'demo',
  debug: process.env.DEBUG === '1',
});

// Event handlers
client.on('error', (err) => console.error('[error]', err.message));
client.on('reconnecting', ({ attempt, delayMs }) =>
  console.log(`[reconnecting] attempt=${attempt} delay=${delayMs}ms`));

// Spot price handler
client.on('spot', (evt) => {
  const bid = evt.bid != null ? (evt.bid / 100_000).toFixed(5) : '-';
  const ask = evt.ask != null ? (evt.ask / 100_000).toFixed(5) : '-';
  const ts = evt.timestamp ? new Date(evt.timestamp).toISOString() : '';
  console.log(`[spot] symbolId=${evt.symbolId}  bid=${bid}  ask=${ask}  ${ts}`);
});

// Live trendbar handler
client.on('liveTrendbar', (evt) => {
  const period = Object.keys(TrendbarPeriod).find(key => TrendbarPeriod[key] === evt.period) || evt.period;
  const open = (evt.open / 100_000).toFixed(5);
  const high = (evt.high / 100_000).toFixed(5);
  const low = (evt.low / 100_000).toFixed(5);
  const close = (evt.close / 100_000).toFixed(5);
  const ts = new Date(evt.timestamp).toISOString();
  console.log(`[trendbar] symbolId=${evt.symbolId}  period=${period}  OHLC=${open}/${high}/${low}/${close}  ${ts}`);
});

// Depth quote handler
client.on('depthQuote', (evt) => {
  console.log(`[depth] symbolId=${evt.symbolId}  bids=${evt.depth?.bids?.length || 0}  asks=${evt.depth?.asks?.length || 0}`);
  if (evt.depth?.bids?.length > 0) {
    const bestBid = evt.depth.bids[0];
    console.log(`  Best bid: ${bestBid.volume} @ ${bestBid.price / 100_000}`);
  }
  if (evt.depth?.asks?.length > 0) {
    const bestAsk = evt.depth.asks[0];
    console.log(`  Best ask: ${bestAsk.volume} @ ${bestAsk.price / 100_000}`);
  }
});

// Execution handler (server-pushed)
client.on('execution', (evt) => {
  if (evt.isServerEvent) {
    console.log('[server execution]', evt.executionType, evt.position?.positionId ?? '');
  }
});

async function main() {
  await client.connect();
  console.log('✓ Connected');

  const { ctidTraderAccount } = await client.getAccountsByToken(config.accessToken);
  if (!ctidTraderAccount?.length) throw new Error('No accounts found');

  const accountId = ctidTraderAccount[0].ctidTraderAccountId;
  await client.authorizeAccount(accountId, config.accessToken);
  console.log(`✓ Authorised account ${accountId}`);

  try {
    const symbolIds = [1, 2]; // EUR/USD, GBP/USD

    // Subscribe to spot prices
    console.log('\n=== Subscribing to spot prices ===');
    await client.subscribeSpots(accountId, symbolIds, true /* include timestamp */);
    console.log(`✓ Subscribed to spots for symbols: ${symbolIds.join(', ')}`);

    // Subscribe to live M1 trendbars
    console.log('\n=== Subscribing to live M1 trendbars ===');
    await client.subscribeLiveTrendbar(accountId, 1, TrendbarPeriod.M1);
    console.log('✓ Subscribed to M1 trendbars for EUR/USD');

    // Subscribe to live H1 trendbars
    console.log('\n=== Subscribing to live H1 trendbars ===');
    await client.subscribeLiveTrendbar(accountId, 1, TrendbarPeriod.H1);
    console.log('✓ Subscribed to H1 trendbars for EUR/USD');

    // Subscribe to depth quotes
    console.log('\n=== Subscribing to depth quotes ===');
    await client.subscribeDepthQuotes(accountId, [1]);
    console.log('✓ Subscribed to depth quotes for EUR/USD');

    console.log('\n=== Streaming market data (Ctrl-C to stop) ===');
    console.log('Waiting for market data events...');

    // Keep the connection alive and streaming
    await new Promise(resolve => {
      // Graceful shutdown handlers
      const cleanup = async () => {
        console.log('\n=== Unsubscribing from all data ===');
        
        try {
          await client.unsubscribeSpots(accountId, symbolIds);
          console.log('✓ Unsubscribed from spots');
          
          await client.unsubscribeLiveTrendbar(accountId, 1, TrendbarPeriod.M1);
          await client.unsubscribeLiveTrendbar(accountId, 1, TrendbarPeriod.H1);
          console.log('✓ Unsubscribed from trendbars');
          
          await client.unsubscribeDepthQuotes(accountId, [1]);
          console.log('✓ Unsubscribed from depth quotes');
        } catch (error) {
          console.error('Error unsubscribing:', error.message);
        }
        
        await client.disconnect();
        console.log('✓ Disconnected');
        resolve();
      };

      process.on('SIGINT', cleanup);
      process.on('SIGTERM', cleanup);
    });

  } catch (error) {
    console.error('Error in market data subscriptions:', error.message);
    await client.disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});