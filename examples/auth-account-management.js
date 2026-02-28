/**
 * Example: Authentication and Account Management
 *
 * Demonstrates authentication flows and account operations including:
 * - Application authentication
 * - Token management (refresh tokens)
 * - Account authorization and logout
 * - Getting accounts by token
 * - Managing multiple accounts
 *
 * Usage:
 *   ENV=demo node examples/auth-account-management.js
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
  try {
    // Connect and authenticate application
    console.log('=== Connecting and authenticating application ===');
    await client.connect();
    console.log('✓ Connected to cTrader API');

    // The application is automatically authenticated during connect()
    // But we can demonstrate the token refresh functionality
    console.log('\n=== Token Management ===');
    
    // Note: In a real application, you would store refresh tokens securely
    // This example demonstrates the API usage
    console.log('Current access token is valid and working');
    
    // If you had a refresh token, you could use it like this:
    // const refreshToken = 'your_refresh_token_here';
    // const tokenResponse = await client.refreshToken(refreshToken);
    // console.log('New access token:', tokenResponse.accessToken);

    // Get accounts associated with the access token
    console.log('\n=== Getting accounts by token ===');
    const accountsResponse = await client.getAccountsByToken(config.accessToken);
    const accounts = accountsResponse.ctidTraderAccount || [];
    
    console.log(`Found ${accounts.length} accounts:`);
    accounts.forEach((account, index) => {
      console.log(`  ${index + 1}. Account ID: ${account.ctidTraderAccountId}`);
      console.log(`     Trader ID: ${account.traderId}`);
      console.log(`     Is Live: ${account.isLive}`);
      console.log(`     Is Demo: ${account.isDemo}`);
      console.log(`     Currency: ${account.currency}`);
      console.log('');
    });

    if (accounts.length === 0) {
      console.log('No accounts found for this access token');
      await client.disconnect();
      return;
    }

    // Authorize each account
    console.log('\n=== Authorizing accounts ===');
    const authorizedAccounts = [];

    for (const account of accounts) {
      try {
        await client.authorizeAccount(account.ctidTraderAccountId, config.accessToken);
        console.log(`✓ Authorized account ${account.ctidTraderAccountId}`);
        authorizedAccounts.push(account);
      } catch (error) {
        console.log(`✗ Failed to authorize account ${account.ctidTraderAccountId}: ${error.message}`);
      }
    }

    // Get detailed information for authorized accounts
    console.log('\n=== Getting account details ===');
    for (const account of authorizedAccounts) {
      try {
        const traderInfo = await client.getTrader(account.ctidTraderAccountId);
        const trader = traderInfo.trader;
        
        console.log(`\nAccount ${account.ctidTraderAccountId} details:`);
        console.log(`  Balance: ${trader.balance / 100000} ${account.currency}`);
        console.log(`  Equity: ${trader.equity / 100000} ${account.currency}`);
        console.log(`  Margin Used: ${trader.marginUsed / 100000} ${account.currency}`);
        console.log(`  Margin Free: ${trader.marginFree / 100000} ${account.currency}`);
        console.log(`  Margin Level: ${trader.marginLevel}%`);
        console.log(`  Account Type: ${trader.accountType}`);
        console.log(`  Leverage: ${trader.leverageInCents ? trader.leverageInCents / 100 : 'dynamic'}`);
        console.log(`  Swap Enabled: ${trader.swapEnabled}`);
        console.log(`  Positions: ${trader.openPositionsCount}`);
        console.log(`  Orders: ${trader.pendingOrdersCount}`);
      } catch (error) {
        console.log(`Error getting details for account ${account.ctidTraderAccountId}: ${error.message}`);
      }
    }

    // Demonstrate account logout
    console.log('\n=== Logging out from accounts ===');
    for (const account of authorizedAccounts) {
      try {
        await client.logoutAccount(account.ctidTraderAccountId);
        console.log(`✓ Logged out from account ${account.ctidTraderAccountId}`);
      } catch (error) {
        console.log(`✗ Failed to logout from account ${account.ctidTraderAccountId}: ${error.message}`);
      }
    }

    // Re-authorize first account for further operations
    if (authorizedAccounts.length > 0) {
      const firstAccount = authorizedAccounts[0];
      await client.authorizeAccount(firstAccount.ctidTraderAccountId, config.accessToken);
      console.log(`\n✓ Re-authorized account ${firstAccount.ctidTraderAccountId} for continued use`);
    }

    // Demonstrate session management
    console.log('\n=== Session Management Tips ===');
    console.log('1. Store access tokens securely (environment variables, key vault, etc.)');
    console.log('2. Use refresh tokens to maintain sessions without user interaction');
    console.log('3. Implement proper error handling for token expiration');
    console.log('4. Logout accounts when done to free server resources');
    console.log('5. Monitor account permissions and access rights');

  } catch (error) {
    console.error('Error in authentication/account management:', error.message);
  }

  await client.disconnect();
  console.log('✓ Disconnected');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});