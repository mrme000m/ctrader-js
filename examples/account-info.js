/**
 * Example: Account Info
 *
 * 1. Authenticate the application
 * 2. Retrieve all accounts for an access token
 * 3. Authorise the first account and print trader details
 *
 * Usage:
 *   CTRADER_CLIENT_ID=xxx CTRADER_CLIENT_SECRET=yyy CTRADER_ACCESS_TOKEN=zzz \
 *     ENV=demo node examples/account-info.js
 */
import { CTraderClient, CTraderClient as CTC } from '../index.js';

const client = new CTraderClient({
  clientId:     process.env.CTRADER_CLIENT_ID,
  clientSecret: process.env.CTRADER_CLIENT_SECRET,
  env:          process.env.ENV ?? 'demo',
  debug:        process.env.DEBUG === '1',
});

client.on('error', (err) => console.error('[error]', err.message));

async function main() {
  await client.connect();
  console.log('✓ Connected and app authenticated');

  // Get accounts for the access token
  const accessToken = process.env.CTRADER_ACCESS_TOKEN;
  const { ctidTraderAccount } = await client.getAccountsByToken(accessToken);
  console.log('Accounts:', ctidTraderAccount);

  if (!ctidTraderAccount?.length) {
    console.log('No accounts found for this token.');
    await client.disconnect();
    return;
  }

  const accountId = ctidTraderAccount[0].ctidTraderAccountId;
  await client.authorizeAccount(accountId, accessToken);
  console.log(`✓ Authorised account ${accountId}`);

  const { trader } = await client.getTrader(accountId);
  console.log('Trader info:');
  console.log('  Balance:', CTC.normalizeMoneyValue(trader.balance, trader.moneyDigits ?? 2));
  console.log('  Account type:', trader.accountType);
  console.log('  Leverage:', trader.leverageInCents ? trader.leverageInCents / 100 : 'dynamic');

  const { position, order } = await client.reconcile(accountId);
  console.log(`Open positions: ${position?.length ?? 0}`);
  console.log(`Pending orders: ${order?.length ?? 0}`);

  await client.disconnect();
  console.log('✓ Disconnected');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
