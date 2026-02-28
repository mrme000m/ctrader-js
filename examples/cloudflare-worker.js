/**
 * Cloudflare Worker: cTrader Account Summary
 *
 * GET /?accessToken=<token>
 *
 * Returns a JSON object with account balance, open positions, and
 * pending orders for the first account associated with the token.
 *
 * Deploy with Wrangler:
 *   wrangler deploy
 *
 * wrangler.toml (minimum):
 *   name = "ctrader-account"
 *   main = "examples/cloudflare-worker.js"
 *   compatibility_date = "2026-01-01"
 *   [vars]
 *   CTRADER_CLIENT_ID     = ""   # override with wrangler secret put CTRADER_CLIENT_ID
 *   CTRADER_CLIENT_SECRET = ""
 *   CTRADER_ENV   = "demo"
 */

import { CTraderClient } from '../index.js';

export default {
  /**
   * @param {Request} request
   * @param {object}  env        - Bindings from wrangler.toml / secrets
   * @param {object}  ctx        - ExecutionContext
   * @returns {Promise<Response>}
   */
  async fetch(request, env, ctx) {
    const url         = new URL(request.url);
    const accessToken = url.searchParams.get('accessToken');
    if (!accessToken) {
      return new Response(JSON.stringify({ error: 'accessToken query param required' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const client = new CTraderClient({
      clientId:        env.CTRADER_CLIENT_ID,
      clientSecret:    env.CTRADER_CLIENT_SECRET,
      env:             env.CTRADER_ENV ?? 'demo',
      requestTimeoutMs: 15_000,
      autoReconnect:   false, // one-shot for CF Workers
    });

    try {
      await client.connect();

      const { ctidTraderAccount } = await client.getAccountsByToken(accessToken);
      if (!ctidTraderAccount?.length) {
        return json({ error: 'No accounts found for this token' }, 404);
      }

      const accountId = ctidTraderAccount[0].ctidTraderAccountId;
      await client.authorizeAccount(accountId, accessToken);

      const [traderRes, reconcileRes] = await Promise.all([
        client.getTrader(accountId),
        client.reconcile(accountId),
      ]);

      const { trader }         = traderRes;
      const { position, order } = reconcileRes;
      const moneyDigits         = trader.moneyDigits ?? 2;

      return json({
        accountId,
        balance:        CTraderClient.normalizeMoneyValue(trader.balance, moneyDigits),
        currency:       trader.depositAssetId,
        openPositions:  position?.length ?? 0,
        pendingOrders:  order?.length ?? 0,
        positions:      (position ?? []).map((p) => ({
          positionId: p.positionId,
          symbolId:   p.tradeData?.symbolId,
          side:       p.tradeData?.tradeSide === 1 ? 'BUY' : 'SELL',
          volume:     CTraderClient.normalizeLots(p.tradeData?.volume ?? 0),
          openPrice:  p.price,
        })),
        orders: (order ?? []).map((o) => ({
          orderId:    o.orderId,
          symbolId:   o.tradeData?.symbolId,
          type:       o.orderType,
          side:       o.tradeData?.tradeSide === 1 ? 'BUY' : 'SELL',
          volume:     CTraderClient.normalizeLots(o.tradeData?.volume ?? 0),
          limitPrice: o.limitPrice,
          stopPrice:  o.stopPrice,
        })),
      });
    } catch (err) {
      return json({ error: err.message, code: err.errorCode }, 500);
    } finally {
      // Always close the connection – kept alive for the lifetime of the request
      ctx.waitUntil(client.disconnect());
    }
  },
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
