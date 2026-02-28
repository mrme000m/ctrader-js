/**
 * Environment configuration loader for cTrader examples
 * Automatically loads environment variables from .env file
 */

import { config as dotenvConfig } from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env from the project root
dotenvConfig({ path: join(__dirname, '..', '.env') });

/**
 * Get required environment variable or throw error
 * @param {string} name - Environment variable name
 * @returns {string} Environment variable value
 */
export function getRequiredEnv(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

/**
 * Get optional environment variable with default
 * @param {string} name - Environment variable name
 * @param {string} defaultValue - Default value if not found
 * @returns {string} Environment variable value or default
 */
export function getOptionalEnv(name, defaultValue = '') {
  return process.env[name] || defaultValue;
}

/**
 * Common configuration for examples
 */
export const config = {
  clientId: getRequiredEnv('CTRADER_CLIENT_ID'),
  clientSecret: getRequiredEnv('CTRADER_CLIENT_SECRET'),
  accessToken: getRequiredEnv('CTRADER_ACCESS_TOKEN'),
  accountId: getRequiredEnv('CTRADER_ACCOUNT_ID'),
  host: getOptionalEnv('CTRADER_HOST', 'live.ctraderapi.com'),
  port: parseInt(getOptionalEnv('CTRADER_PORT', '5035')),
  useSsl: getOptionalEnv('CTRADER_USE_SSL', 'true') === 'true',
};

export default config;