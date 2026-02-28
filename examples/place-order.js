/**
 * Example: Place a Market Order
 *
 * Opens a 0.01-lot BUY MARKET order on the specified symbol,
 * then immediately closes it.
 *
 * Usage (demo only!):
 *   CTRADER_CLIENT_ID=xxx CTRADER_CLIENT_SECRET=yyy CTRADER_ACCESS_TOKEN=zzz SYMBOL_ID=1 \
 *     ENV=demo node examples/place-order.js
 */
import { CTraderClient, OrderType, TradeSide } from '../index.js';

const client = new CTraderClient({
  clientId:     process.env.CTRADER_CLIENT_ID,
  clientSecret: process.env.CTRADER_CLIENT_SECRET,
  env:          process.env.ENV ?? 'demo',
  debug:        process.env.DEBUG === '1',
});

const accessToken = process.env.CTRADER_ACCESS_TOKEN;
const symbolId    = Number(process.env.SYMBOL_ID ?? 1);

client.on('error', (err) => console.error('[error]', err.message));

async function main() {
  await client.connect();
  console.log('✓ Connected');

  const { ctidTraderAccount } = await client.getAccountsByToken(accessToken);
  if (!ctidTraderAccount?.length) throw new Error('No accounts found');

  const accountId = ctidTraderAccount[0].ctidTraderAccountId;
  await client.authorizeAccount(accountId, accessToken);
  console.log(`✓ Authorised account ${accountId}`);

  // ── Place a 0.01-lot MARKET BUY ──────────────────────────────────────────
  const volume = CTraderClient.lotsToVolume(0.01); // 1000 raw = 0.01 lots

  console.log(`Placing BUY MARKET order  symbolId=${symbolId}  volume=${volume} (0.01 lots)...`);

  const execEvt = await client.newOrder(accountId, {
    symbolId,
    orderType: OrderType.MARKET,
    tradeSide: TradeSide.BUY,
    volume,
    comment: 'ctrader-openapi example',
  });

  console.log('Execution event:', JSON.stringify(execEvt, null, 2));

  const position = execEvt.position;
  if (!position) {
    console.log('No position in execution event – order may have been rejected.');
    await client.disconnect();
    return;
  }

  console.log(`✓ Position opened  positionId=${position.positionId}  price=${position.price}`);

  // ── Close immediately ─────────────────────────────────────────────────────
  console.log('Closing position...');
  const closeEvt = await client.closePosition(accountId, position.positionId, volume);
  console.log('Close event:', JSON.stringify(closeEvt, null, 2));
  console.log('✓ Position closed');

  await client.disconnect();
  console.log('✓ Done');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
