/**
 * Example: Historical Data
 *
 * Demonstrates how to retrieve historical market data including:
 * - Trendbars (candlestick data)
 * - Tick data
 * - Deal history
 * - Cash flow history
 *
 * Usage:
 *   ENV=demo node examples/historical-data.js
 */

import { CTraderClient, TrendbarPeriod } from '../index.js';
import { config } from './config.js';

const client = new CTraderClient({
  clientId: config.clientId,
  clientSecret: config.clientSecret,
  env: process.env.ENV ?? 'demo',
  debug: process.env.DEBUG === '1',
});

client.on('error', (err) => console.error('[error]', err.message));

async function main() {
  await client.connect();
  console.log('✓ Connected');

  const { ctidTraderAccount } = await client.getAccountsByToken(config.accessToken);
  if (!ctidTraderAccount?.length) throw new Error('No accounts found');

  const accountId = ctidTraderAccount[0].ctidTraderAccountId;
  await client.authorizeAccount(accountId, config.accessToken);
  console.log(`✓ Authorised account ${accountId}`);

  try {
    const symbolId = 1; // EUR/USD

    // Get trendbars (candlestick data)
    console.log('\n=== Getting trendbars (M1) ===');
    const now = Date.now();
    const oneDayAgo = now - (24 * 60 * 60 * 1000); // 24 hours ago

    const m1Trendbars = await client.getTrendbars(accountId, {
      symbolId,
      period: TrendbarPeriod.M1,
      fromTimestamp: oneDayAgo,
      toTimestamp: now,
    });

    console.log(`Retrieved ${m1Trendbars.trendbar?.length || 0} M1 trendbars`);
    if (m1Trendbars.trendbar && m1Trendbars.trendbar.length > 0) {
      const latest = m1Trendbars.trendbar[m1Trendbars.trendbar.length - 1];
      console.log('Latest M1 candle:', {
        timestamp: new Date(latest.timestamp).toISOString(),
        open: latest.open / 100000,
        high: latest.high / 100000,
        low: latest.low / 100000,
        close: latest.close / 100000,
        volume: latest.volume,
      });
    }

    // Get H1 trendbars
    console.log('\n=== Getting trendbars (H1) ===');
    const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000); // 7 days ago

    const h1Trendbars = await client.getTrendbars(accountId, {
      symbolId,
      period: TrendbarPeriod.H1,
      fromTimestamp: oneWeekAgo,
      toTimestamp: now,
    });

    console.log(`Retrieved ${h1Trendbars.trendbar?.length || 0} H1 trendbars`);
    if (h1Trendbars.trendbar && h1Trendbars.trendbar.length > 0) {
      const latest = h1Trendbars.trendbar[h1Trendbars.trendbar.length - 1];
      console.log('Latest H1 candle:', {
        timestamp: new Date(latest.timestamp).toISOString(),
        open: latest.open / 100000,
        high: latest.high / 100000,
        low: latest.low / 100000,
        close: latest.close / 100000,
        volume: latest.volume,
      });
    }

    // Get tick data
    console.log('\n=== Getting tick data ===');
    const twoHoursAgo = now - (2 * 60 * 60 * 1000); // 2 hours ago

    const tickData = await client.getTickData(accountId, {
      symbolId,
      fromTimestamp: twoHoursAgo,
      toTimestamp: now,
    });

    console.log(`Retrieved ${tickData.tickData?.length || 0} ticks`);
    if (tickData.tickData && tickData.tickData.length > 0) {
      const latest = tickData.tickData[tickData.tickData.length - 1];
      console.log('Latest tick:', {
        timestamp: new Date(latest.timestamp).toISOString(),
        bid: latest.bid / 100000,
        ask: latest.ask / 100000,
      });
    }

    // Get deal history
    console.log('\n=== Getting deal history ===');
    const oneMonthAgo = now - (30 * 24 * 60 * 60 * 1000); // 30 days ago

    const dealList = await client.getDealList(accountId, {
      fromTimestamp: oneMonthAgo,
      toTimestamp: now,
    });

    console.log(`Retrieved ${dealList.deal?.length || 0} deals`);
    if (dealList.deal && dealList.deal.length > 0) {
      console.log('Recent deals:');
      dealList.deal.slice(-5).forEach(deal => {
        console.log(`  ${deal.dealId}: ${deal.symbolId} ${deal.tradeSide} ${deal.volume} @ ${deal.price / 100000}`);
      });
    }

    // Get cash flow history
    console.log('\n=== Getting cash flow history ===');
    const cashFlowHistory = await client.getCashFlowHistory(accountId, oneMonthAgo, now);
    
    console.log(`Retrieved ${cashFlowHistory.cashFlowHistory?.length || 0} cash flow entries`);
    if (cashFlowHistory.cashFlowHistory && cashFlowHistory.cashFlowHistory.length > 0) {
      console.log('Recent cash flows:');
      cashFlowHistory.cashFlowHistory.slice(-5).forEach(flow => {
        console.log(`  ${new Date(flow.timestamp).toISOString()}: ${flow.comment} ${flow.amount / 100000}`);
      });
    }

    // Get deal list by position ID (if there are positions)
    const reconcile = await client.reconcile(accountId);
    if (reconcile.position && reconcile.position.length > 0) {
      const positionId = reconcile.position[0].positionId;
      
      console.log('\n=== Getting deals for position ===');
      const positionDeals = await client.getDealListByPositionId(accountId, positionId);
      console.log(`Retrieved ${positionDeals.deal?.length || 0} deals for position ${positionId}`);
      
      if (positionDeals.deal && positionDeals.deal.length > 0) {
        positionDeals.deal.forEach(deal => {
          console.log(`  ${deal.dealId}: ${deal.tradeSide} ${deal.volume} @ ${deal.price / 100000}`);
        });
      }
    }

  } catch (error) {
    console.error('Error getting historical data:', error.message);
  }

  await client.disconnect();
  console.log('✓ Disconnected');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});