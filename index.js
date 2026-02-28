/**
 * ctrader-openapi  – Universal cTrader Open API client
 *
 * Re-exports everything consumers need.
 */

export { CTraderClient, CTraderError } from './src/CTraderClient.js';
export { EventEmitter }                from './src/EventEmitter.js';
export { Logger, createLogger, NULL_LOGGER } from './src/logger.js';
export {
  PayloadType,
  PayloadTypeName,
  HEARTBEAT_PAYLOAD_TYPE,
  OrderType,
  TradeSide,
  TimeInForce,
  TrendbarPeriod,
  QuoteType,
  ExecutionType,
  OrderStatus,
  OrderTriggerMethod,
  PositionStatus,
  AccountType,
  AccessRights,
  PermissionScope,
  NotificationType,
  Hosts,
} from './src/constants.js';
