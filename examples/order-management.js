/**
 * Example: Order Management
 *
 * Demonstrates various order operations including:
 * - Creating different order types (market, limit, stop, stop-limit)
 * - Amending orders
 * - Canceling orders
 * - Getting order lists and details
 *
 * Usage:
 *   ENV=demo node examples/order-management.js
 */

import { CTraderClient, OrderType, TradeSide, TimeInForce } from '../index.js';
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

    // Get current orders
    console.log('\n=== Getting current orders ===');
    const orderList = await client.getOrderList(accountId);
    console.log(`Current orders: ${orderList.order?.length || 0}`);

    // Place a LIMIT order
    console.log('\n=== Placing LIMIT BUY order ===');
    const limitPrice = 1.05000; // Example limit price
    const limitOrder = await client.limitOrder(
      accountId,
      symbolId,
      TradeSide.BUY,
      volume,
      limitPrice,
      {
        comment: 'Example limit order',
        timeInForce: TimeInForce.GOOD_TILL_CANCEL,
      }
    );
    console.log('Limit order placed:', limitOrder.orderId);

    // Place a STOP order
    console.log('\n=== Placing STOP SELL order ===');
    const stopPrice = 1.04000; // Example stop price
    const stopOrder = await client.stopOrder(
      accountId,
      symbolId,
      TradeSide.SELL,
      volume,
      stopPrice,
      {
        comment: 'Example stop order',
        timeInForce: TimeInForce.GOOD_TILL_CANCEL,
      }
    );
    console.log('Stop order placed:', stopOrder.orderId);

    // Place a STOP-LIMIT order
    console.log('\n=== Placing STOP-LIMIT BUY order ===');
    const stopLimitPrice = 1.06000; // Example limit price for stop-limit
    const stopLimitStopPrice = 1.05500; // Example stop price for stop-limit
    const stopLimitOrder = await client.stopLimitOrder(
      accountId,
      symbolId,
      TradeSide.BUY,
      volume,
      stopLimitStopPrice,
      stopLimitPrice,
      {
        comment: 'Example stop-limit order',
        timeInForce: TimeInForce.GOOD_TILL_CANCEL,
      }
    );
    console.log('Stop-limit order placed:', stopLimitOrder.orderId);

    // Wait a moment for orders to be processed
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Get updated order list
    console.log('\n=== Getting updated order list ===');
    const updatedOrderList = await client.getOrderList(accountId);
    console.log(`Updated orders: ${updatedOrderList.order?.length || 0}`);
    if (updatedOrderList.order) {
      updatedOrderList.order.forEach(order => {
        console.log(`  Order ${order.orderId}: ${order.orderType} ${order.tradeSide} ${order.symbolId}`);
      });
    }

    // Amend the limit order
    if (limitOrder.orderId) {
      console.log('\n=== Amending limit order ===');
      const newLimitPrice = limitPrice + 0.00100; // Move limit up
      const amendedOrder = await client.amendOrder(accountId, limitOrder.orderId, {
        limitPrice: newLimitPrice,
      });
      console.log('Amended order price to:', newLimitPrice);
    }

    // Get order details
    if (stopOrder.orderId) {
      console.log('\n=== Getting order details ===');
      const orderDetails = await client.getOrderDetails(accountId, stopOrder.orderId);
      console.log('Order details:', {
        orderId: orderDetails.orderId,
        orderType: orderDetails.orderType,
        tradeSide: orderDetails.tradeSide,
        volume: orderDetails.volume,
        limitPrice: orderDetails.limitPrice,
        stopPrice: orderDetails.stopPrice,
      });
    }

    // Cancel all pending orders
    console.log('\n=== Canceling all pending orders ===');
    const finalOrderList = await client.getOrderList(accountId);
    if (finalOrderList.order) {
      for (const order of finalOrderList.order) {
        if (order.orderStatus === 'LIMIT' || order.orderStatus === 'STOP') {
          await client.cancelOrder(accountId, order.orderId);
          console.log(`Canceled order: ${order.orderId}`);
        }
      }
    }

    // Final order list check
    const finalCheck = await client.getOrderList(accountId);
    console.log(`Final order count: ${finalCheck.order?.length || 0}`);

  } catch (error) {
    console.error('Error in order management:', error.message);
  }

  await client.disconnect();
  console.log('✓ Disconnected');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});