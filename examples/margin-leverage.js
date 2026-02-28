/**
 * Example: Margin and Leverage Management
 *
 * Demonstrates margin and leverage operations including:
 * - Getting expected margin for trades
 * - Managing margin calls
 * - Getting dynamic leverage information
 * - Updating margin call settings
 *
 * Usage:
 *   ENV=demo node examples/margin-leverage.js
 */

import { CTraderClient } from '../index.js';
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

    // Get trader information to check current margin situation
    console.log('\n=== Getting trader information ===');
    const trader = await client.getTrader(accountId);
    console.log('Trader info:', {
      balance: trader.trader.balance / 100000,
      equity: trader.trader.equity / 100000,
      marginUsed: trader.trader.marginUsed / 100000,
      marginFree: trader.trader.marginFree / 100000,
      marginLevel: trader.trader.marginLevel,
      leverageInCents: trader.trader.leverageInCents,
    });

    // Get expected margin for different volumes
    console.log('\n=== Getting expected margin ===');
    const volumes = [
      CTraderClient.lotsToVolume(0.01), // 0.01 lots
      CTraderClient.lotsToVolume(0.1),  // 0.1 lots
      CTraderClient.lotsToVolume(1.0),  // 1 lot
    ];

    for (const volume of volumes) {
      const expectedMargin = await client.getExpectedMargin(accountId, symbolId, [volume]);
      if (expectedMargin.expectedMargin && expectedMargin.expectedMargin.length > 0) {
        const margin = expectedMargin.expectedMargin[0];
        console.log(`Expected margin for ${CTraderClient.volumeToLots(volume)} lots: ${margin.margin / 100000}`);
      }
    }

    // Get expected margin for multiple symbols
    console.log('\n=== Getting expected margin for multiple symbols ===');
    const multiSymbolMargin = await client.getExpectedMargin(accountId, [1, 2], volumes);
    if (multiSymbolMargin.expectedMargin) {
      multiSymbolMargin.expectedMargin.forEach(margin => {
        console.log(`Symbol ${margin.symbolId}, volume ${CTraderClient.volumeToLots(margin.volume)}: ${margin.margin / 100000}`);
      });
    }

    // Get dynamic leverage information
    console.log('\n=== Getting dynamic leverage ===');
    const traderInfo = await client.getTrader(accountId);
    if (traderInfo.trader.leverageId) {
      const dynamicLeverage = await client.getDynamicLeverage(accountId, traderInfo.trader.leverageId);
      if (dynamicLeverage.leverageTier) {
        console.log('Dynamic leverage tiers:');
        dynamicLeverage.leverageTier.forEach(tier => {
          console.log(`  ${tier.fromVolume} - ${tier.toVolume}: ${tier.leverage}x`);
        });
      }
    }

    // Get margin call information
    console.log('\n=== Getting margin call settings ===');
    if (traderInfo.trader.marginCall) {
      const marginCall = traderInfo.trader.marginCall;
      console.log('Current margin call settings:', {
        stopOutLevel: marginCall.stopOutLevel,
        marginCallLevel: marginCall.marginCallLevel,
        isMarginCallEnabled: marginCall.isMarginCallEnabled,
      });
    }

    // Update margin call settings (demo only - be careful in production!)
    console.log('\n=== Updating margin call settings ===');
    try {
      const newMarginCallSettings = {
        stopOutLevel: 20,    // Stop out at 20% margin level
        marginCallLevel: 50, // Margin call at 50% margin level
        isMarginCallEnabled: true,
      };

      const updateResult = await client.updateMarginCall(accountId, newMarginCallSettings);
      console.log('✓ Updated margin call settings');

      // Verify the update
      const updatedTrader = await client.getTrader(accountId);
      if (updatedTrader.trader.marginCall) {
        console.log('Updated margin call settings:', {
          stopOutLevel: updatedTrader.trader.marginCall.stopOutLevel,
          marginCallLevel: updatedTrader.trader.marginCall.marginCallLevel,
          isMarginCallEnabled: updatedTrader.trader.marginCall.isMarginCallEnabled,
        });
      }
    } catch (error) {
      console.log('Could not update margin call settings (may be restricted):', error.message);
    }

    // Calculate margin requirements for a potential position
    console.log('\n=== Margin calculation example ===');
    const potentialVolume = CTraderClient.lotsToVolume(0.5); // 0.5 lots
    const marginCalculation = await client.getExpectedMargin(accountId, symbolId, [potentialVolume]);
    
    if (marginCalculation.expectedMargin && marginCalculation.expectedMargin.length > 0) {
      const requiredMargin = marginCalculation.expectedMargin[0].margin / 100000;
      const availableMargin = trader.trader.marginFree / 100000;
      const marginUsagePercent = (requiredMargin / availableMargin) * 100;
      
      console.log(`For ${CTraderClient.volumeToLots(potentialVolume)} lots of EUR/USD:`);
      console.log(`  Required margin: ${requiredMargin}`);
      console.log(`  Available margin: ${availableMargin}`);
      console.log(`  Margin usage: ${marginUsagePercent.toFixed(2)}%`);
      
      if (marginUsagePercent > 50) {
        console.log('  ⚠️  High margin usage - consider smaller position size');
      } else {
        console.log('  ✓ Acceptable margin usage');
      }
    }

  } catch (error) {
    console.error('Error in margin/leverage management:', error.message);
  }

  await client.disconnect();
  console.log('✓ Disconnected');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});