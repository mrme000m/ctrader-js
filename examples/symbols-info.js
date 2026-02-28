/**
 * Example: Get Symbols Information
 *
 * Demonstrates how to retrieve symbol information, categories,
 * and symbol details from the cTrader API.
 *
 * Usage:
 *   ENV=demo node examples/symbols-info.js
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
    // Get all symbols
    console.log('\n=== Getting all symbols ===');
    const symbolsResponse = await client.getSymbols(accountId);
    const symbols = symbolsResponse.symbol || [];
    console.log(`Found ${symbols.length} symbols`);
    
    // Display first 10 symbols
    console.log('First 10 symbols:');
    symbols.slice(0, 10).forEach(symbol => {
      console.log(`  ${symbol.symbolId}: ${symbol.symbolName} (${symbol.assetClass?.assetClassName})`);
    });

    // Get symbols by IDs
    console.log('\n=== Getting symbols by IDs ===');
    const symbolIds = [1, 2, 3]; // EUR/USD, GBP/USD, USD/JPY typically
    const symbolsByIdResponse = await client.getSymbolsById(accountId, symbolIds);
    const symbolsById = symbolsByIdResponse.symbol || [];
    console.log('Symbols by ID:');
    symbolsById.forEach(symbol => {
      console.log(`  ${symbol.symbolId}: ${symbol.symbolName}`);
    });

    // Get symbol details for EUR/USD (ID 1)
    console.log('\n=== Getting symbol details for EUR/USD ===');
    const symbolDetail = await client.getSymbolDetail(accountId, 1);
    if (symbolDetail) {
      console.log('Symbol details:');
      console.log(`  Name: ${symbolDetail.symbolName}`);
      console.log(`  Digits: ${symbolDetail.digits}`);
      console.log(`  Pip position: ${symbolDetail.pipPosition}`);
      console.log(`  Min volume: ${symbolDetail.minVolume}`);
      console.log(`  Max volume: ${symbolDetail.maxVolume}`);
      console.log(`  Volume step: ${symbolDetail.volumeStep}`);
    }

    // Get symbols for conversion
    console.log('\n=== Getting symbols for conversion ===');
    const conversionResponse = await client.getSymbolsForConversion(accountId, 1, 2); // EUR to USD
    const conversionSymbols = conversionResponse.symbol || [];
    console.log('Conversion symbols:');
    conversionSymbols.forEach(symbol => {
      console.log(`  ${symbol.symbolId}: ${symbol.symbolName}`);
    });

    // Resolve symbol by name
    console.log('\n=== Resolving symbol by name ===');
    const resolvedSymbol = await client.resolveSymbol(accountId, 'EURUSD');
    if (resolvedSymbol) {
      console.log(`Resolved EURUSD to symbol ID: ${resolvedSymbol.symbolId}`);
    }

  } catch (error) {
    console.error('Error getting symbols:', error.message);
  }

  await client.disconnect();
  console.log('✓ Disconnected');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});