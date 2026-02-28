/**
 * Example: Stream Spot Prices
 *
 * Connects, subscribes to spot prices for a symbol, and logs bid/ask
 * until Ctrl-C is pressed.
 *
 * Usage:
 *   CTRADER_CLIENT_ID=xxx CTRADER_CLIENT_SECRET=yyy CTRADER_ACCESS_TOKEN=zzz SYMBOL_ID=1 \
 *     ENV=demo node examples/stream-spots.js
 */
import { CTraderClient } from '../index.js';

const client = new CTraderClient({
  clientId:     process.env.CTRADER_CLIENT_ID,
  clientSecret: process.env.CTRADER_CLIENT_SECRET,
  env:          process.env.ENV ?? 'demo',
  debug:        process.env.DEBUG === '1',
});

const accessToken = process.env.CTRADER_ACCESS_TOKEN;
const symbolId    = Number(process.env.SYMBOL_ID ?? 1);

client.on('error',        (err) => console.error('[error]', err.message));
client.on('reconnecting', ({ attempt, delayMs }) =>
  console.log(`[reconnecting] attempt=${attempt} delay=${delayMs}ms`));

// ─── Spot handler ──────────────────────────────────────────────────────────
client.on('spot', (evt) => {
  const bid = evt.bid != null ? (evt.bid / 100_000).toFixed(5) : '-';
  const ask = evt.ask != null ? (evt.ask / 100_000).toFixed(5) : '-';
  const ts  = evt.timestamp ? new Date(evt.timestamp).toISOString() : '';
  console.log(`[spot] symbolId=${evt.symbolId}  bid=${bid}  ask=${ask}  ${ts}`);
});

// ─── Execution handler (server-pushed) ───────────────────────────────────
client.on('execution', (evt) => {
  if (evt.isServerEvent) {
    console.log('[server execution]', evt.executionType, evt.position?.positionId ?? '');
  }
});

async function main() {
  await client.connect();
  console.log('✓ Connected');

  const { ctidTraderAccount } = await client.getAccountsByToken(accessToken);
  if (!ctidTraderAccount?.length) throw new Error('No accounts found');

  const accountId = ctidTraderAccount[0].ctidTraderAccountId;
  await client.authorizeAccount(accountId, accessToken);
  console.log(`✓ Authorised account ${accountId}`);

  await client.subscribeSpots(accountId, [symbolId], true /* include timestamp */);
  console.log(`✓ Subscribed to spots for symbolId=${symbolId}  (Ctrl-C to stop)`);
}

// ─── Graceful shutdown ─────────────────────────────────────────────────────
const cleanup = async () => {
  console.log('\nShutting down...');
  await client.disconnect();
  process.exit(0);
};
process.on('SIGINT',  cleanup);
process.on('SIGTERM', cleanup);

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
