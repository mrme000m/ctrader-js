/**
 * Example: Position Management
 *
 * Demonstrates position operations including:
 * - Getting position information
 * - Modifying stop loss and take profit
 * - Closing positions (by lots, by percent, all)
 * - Getting position P&L
 *
 * Usage:
 *   ENV=demo node examples/position-management.js
 */

import { CTraderClient, OrderType, TradeSide } from '../index.js';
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
    const volume = CTraderClient.lotsToVolume(0.01); // 0.01 lots

    // Get current positions
    console.log('\n=== Getting current positions ===');
    const reconcile = await client.reconcile(accountId);
    const positions = reconcile.position || [];
    console.log(`Current positions: ${positions.length}`);
    positions.forEach(pos => {
      console.log(`  Position ${pos.positionId}: ${pos.symbolId} ${pos.tradeSide} ${pos.volume}`);
    });

    // Open a test position if none exist
    let testPositionId;
    if (positions.length === 0) {
      console.log('\n=== Opening test position ===');
      const execEvt = await client.marketOrder(
        accountId,
        symbolId,
        TradeSide.BUY,
        volume,
        {
          comment: 'Test position for management example',
        }
      );
      
      if (execEvt.position) {
        testPositionId = execEvt.position.positionId;
        console.log(`Opened test position: ${testPositionId}`);
      } else {
        console.log('Failed to open test position');
        return;
      }
    } else {
      testPositionId = positions[0].positionId;
    }

    // Get position unrealized P&L
    console.log('\n=== Getting position P&L ===');
    const pnlData = await client.getPositionUnrealizedPnL(accountId);
    if (pnlData.positionUnrealizedPnL) {
      pnlData.positionUnrealizedPnL.forEach(pnl => {
        console.log(`Position ${pnl.positionId}: P&L = ${pnl.unrealizedPnL}`);
      });
    }

    // Get position details
    console.log('\n=== Getting position details ===');
    const updatedReconcile = await client.reconcile(accountId);
    const targetPosition = updatedReconcile.position?.find(p => p.positionId === testPositionId);
    
    if (targetPosition) {
      console.log('Position details:', {
        positionId: targetPosition.positionId,
        symbolId: targetPosition.symbolId,
        tradeSide: targetPosition.tradeSide,
        volume: targetPosition.volume,
        price: targetPosition.price,
        currentPrice: targetPosition.currentPrice,
        grossPnL: targetPosition.grossPnL,
        netPnL: targetPosition.netPnL,
      });

      // Calculate SL/TP from pips
      const pipDistance = 20; // 20 pips
      const slTpFromPips = CTraderClient.slTpFromPips(
        targetPosition.price,
        targetPosition.tradeSide,
        pipDistance,
        targetPosition.digits || 5
      );
      
      console.log(`Calculated SL/TP for ${pipDistance} pips:`, {
        stopLoss: slTpFromPips.stopLoss,
        takeProfit: slTpFromPips.takeProfit,
      });

      // Set stop loss and take profit
      console.log('\n=== Setting SL/TP ===');
      await client.amendPositionSltp(accountId, testPositionId, {
        stopLoss: slTpFromPips.stopLoss,
        takeProfit: slTpFromPips.takeProfit,
      });
      console.log('Set SL/TP successfully');

      // Set SL/TP using pips helper
      console.log('\n=== Setting SL/TP using pips helper ===');
      await client.setSlTpInPips(
        accountId,
        testPositionId,
        targetPosition.price,
        targetPosition.tradeSide,
        targetPosition.digits || 5,
        {
          stopLossPips: 30,
          takeProfitPips: 50,
        }
      );
      console.log('Set SL/TP using pips helper successfully');

      // Close position by lots
      console.log('\n=== Closing position by lots ===');
      const closeVolume = CTraderClient.lotsToVolume(0.005); // Close 0.005 lots
      const closeEvt = await client.closePositionByLots(accountId, testPositionId, closeVolume);
      console.log('Closed 0.005 lots');

      // Get updated position
      const finalReconcile = await client.reconcile(accountId);
      const finalPosition = finalReconcile.position?.find(p => p.positionId === testPositionId);
      
      if (finalPosition) {
        console.log('Remaining position volume:', finalPosition.volume);
        
        // Close remaining position by percentage
        if (finalPosition.volume > 0) {
          console.log('\n=== Closing remaining position by percentage ===');
          await client.closePositionByPercent(accountId, testPositionId, finalPosition.volume, 100);
          console.log('Closed remaining position');
        }
      }
    }

    // Final position check
    console.log('\n=== Final position check ===');
    const finalCheck = await client.reconcile(accountId);
    console.log(`Final positions: ${finalCheck.position?.length || 0}`);

  } catch (error) {
    console.error('Error in position management:', error.message);
  }

  await client.disconnect();
  console.log('✓ Disconnected');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});