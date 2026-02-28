# TypeScript Support

ctrader-js provides comprehensive TypeScript definitions for type safety and enhanced developer experience. This document covers how to use the library with TypeScript and explains the available types and interfaces.

## Table of Contents

- [Installation](#installation)
- [Basic Usage](#basic-usage)
- [Type Definitions](#type-definitions)
- [Interfaces](#interfaces)
- [Enums and Constants](#enums-and-constants)
- [Event Types](#event-types)
- [Advanced TypeScript Features](#advanced-typescript-features)
- [Examples](#examples)

## Installation

The TypeScript definitions are included with the main package. No additional installation is required.

```bash
npm install ctrader-js
```

Ensure your `tsconfig.json` is configured properly:

```json
{
  "compilerOptions": {
    "module": "ESNext",
    "moduleResolution": "node",
    "target": "ES2020",
    "lib": ["ES2020", "DOM"],
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["node_modules/ctrader-js/index.d.ts"]
}
```

## Basic Usage

### Importing Types

```typescript
import { 
  CTraderClient, 
  CTraderError,
  OrderType, 
  TradeSide,
  type CTraderClientOptions,
  type NewOrderParams,
  type ExecutionEvent
} from 'ctrader-js';
```

### Creating a Typed Client

```typescript
const client = new CTraderClient({
  clientId: process.env.CTRADER_CLIENT_ID,
  clientSecret: process.env.CTRADER_CLIENT_SECRET,
  env: 'demo',
  debug: true,
} as CTraderClientOptions);
```

### Typed Method Calls

```typescript
async function placeTrade(accountId: number): Promise<ExecutionEvent> {
  try {
    const execution = await client.newOrder(accountId, {
      symbolId: 1,
      orderType: OrderType.MARKET,
      tradeSide: TradeSide.BUY,
      volume: CTraderClient.lotsToVolume(0.1),
      comment: 'TypeScript trade',
    } as NewOrderParams);
    
    return execution;
  } catch (error) {
    if (error instanceof CTraderError) {
      console.error(`Trade failed: ${error.errorCode} - ${error.description}`);
      throw error;
    }
    throw error;
  }
}
```

## Type Definitions

### CTraderClientOptions

Configuration options for the CTraderClient constructor:

```typescript
interface CTraderClientOptions {
  /** OAuth application Client ID */
  clientId: string;
  /** OAuth application Client Secret */
  clientSecret: string;
  /** Target environment - 'demo' or 'live' */
  env?: 'demo' | 'live';
  /** Custom WebSocket URL */
  wsUrl?: string;
  /** Per-request timeout in milliseconds */
  requestTimeoutMs?: number;
  /** Heartbeat interval in milliseconds */
  heartbeatIntervalMs?: number;
  /** Enable automatic reconnection */
  autoReconnect?: boolean;
  /** Base reconnection delay in milliseconds */
  reconnectDelayMs?: number;
  /** Maximum reconnection attempts */
  maxReconnectAttempts?: number;
  /** Custom WebSocket class implementation */
  WebSocket?: new (url: string) => WebSocket;
  /** Enable debug logging */
  debug?: boolean;
}
```

### NewOrderParams

Parameters for placing a new order:

```typescript
interface NewOrderParams {
  /** Symbol ID to trade */
  symbolId: number;
  /** Order type */
  orderType: OrderType;
  /** Trade direction */
  tradeSide: TradeSide;
  /** Order volume in base units */
  volume: number;
  /** Limit price (for limit orders) */
  limitPrice?: number;
  /** Stop price (for stop orders) */
  stopPrice?: number;
  /** Stop loss price */
  stopLoss?: number;
  /** Take profit price */
  takeProfit?: number;
  /** Order comment */
  comment?: string;
  /** Expiration timestamp */
  expirationTime?: number;
  /** Time in force type */
  timeInForce?: TimeInForce;
  /** Trailing stop loss points */
  trailingStopLoss?: number;
}
```

### ExecutionEvent

Response from order execution:

```typescript
interface ExecutionEvent {
  /** Execution type */
  executionType: ExecutionType;
  /** Order information */
  order?: Order;
  /** Position information */
  position?: Position;
  /** Deal information */
  deal?: Deal;
  /** Execution timestamp */
  executionTime: number;
  /** Execution price */
  executionPrice: number;
  /** Execution volume */
  executionVolume: number;
  /** Account ID */
  ctidTraderAccountId: number;
  /** Symbol ID */
  symbolId: number;
}
```

### Trader

Account information:

```typescript
interface Trader {
  /** Account ID */
  ctidTraderAccountId: number;
  /** Account type */
  accountType: AccountType;
  /** Account currency */
  currency: string;
  /** Balance */
  balance: number;
  /** Equity */
  equity: number;
  /** Used margin */
  margin: number;
  /** Free margin */
  freeMargin: number;
  /** Margin level */
  marginLevel?: number;
  /** Leverage */
  leverageInCents?: number;
  /** Number of decimal places for money */
  moneyDigits: number;
  /** Is swap enabled */
  swapEnabled: boolean;
  /** Is account disabled */
  disabled: boolean;
}
```

### Symbol

Symbol information:

```typescript
interface Symbol {
  /** Symbol ID */
  symbolId: number;
  /** Symbol name */
  symbolName: string;
  /** Description */
  description: string;
  /** Asset class */
  assetClass: string;
  /** Base asset ID */
  baseAssetId: number;
  /** Quote asset ID */
  quoteAssetId: number;
  /** Minimum volume */
  minVolume: number;
  /** Maximum volume */
  maxVolume: number;
  /** Volume step */
  volumeStep: number;
  /** Pip size */
  pipSize: number;
  /** Digits after decimal */
  digits: number;
  /** Is market closed */
  marketClosed: boolean;
  /** Minimum stop loss distance */
  minStopLossDistance: number;
  /** Minimum take profit distance */
  minTakeProfitDistance: number;
}
```

## Interfaces

### Position

Open position information:

```typescript
interface Position {
  /** Position ID */
  positionId: number;
  /** Symbol ID */
  symbolId: number;
  /** Trade direction */
  tradeSide: TradeSide;
  /** Position volume */
  volume: number;
  /** Entry price */
  executionPrice: number;
  /** Current profit/loss */
  profit: number;
  /** Commission */
  commission: number;
  /** Swap */
  swap: number;
  /** Open time */
  openTime: number;
  /** Position status */
  positionStatus: PositionStatus;
  /** Stop loss price */
  stopLoss?: number;
  /** Take profit price */
  takeProfit?: number;
}
```

### Order

Pending order information:

```typescript
interface Order {
  /** Order ID */
  orderId: number;
  /** Symbol ID */
  symbolId: number;
  /** Order type */
  orderType: OrderType;
  /** Trade direction */
  tradeSide: TradeSide;
  /** Order volume */
  volume: number;
  /** Limit price */
  limitPrice?: number;
  /** Stop price */
  stopPrice?: number;
  /** Stop loss price */
  stopLoss?: number;
  /** Take profit price */
  takeProfit?: number;
  /** Order status */
  orderStatus: OrderStatus;
  /** Creation time */
  creationTime: number;
  /** Expiration time */
  expirationTime?: number;
  /** Order comment */
  comment?: string;
}
```

### Trendbar

Historical price bar:

```typescript
interface Trendbar {
  /** Symbol ID */
  symbolId: number;
  /** Bar period */
  period: TrendbarPeriod;
  /** Open timestamp */
  ctidTraderAccount: number;
  /** Open price */
  open: number;
  /** High price */
  high: number;
  /** Low price */
  low: number;
  /** Close price */
  close: number;
  /** Volume */
  volume: number;
  /** Bar timestamp */
  timestamp: number;
}
```

## Enums and Constants

### OrderType

```typescript
enum OrderType {
  MARKET = 'MARKET',
  LIMIT = 'LIMIT',
  STOP = 'STOP',
  STOP_LIMIT = 'STOP_LIMIT',
  MARKET_RANGE = 'MARKET_RANGE',
  MARKET_NO_SLIPPAGE = 'MARKET_NO_SLIPPAGE',
}
```

### TradeSide

```typescript
enum TradeSide {
  BUY = 'BUY',
  SELL = 'SELL',
}
```

### TimeInForce

```typescript
enum TimeInForce {
  GOOD_TILL_CANCEL = 'GOOD_TILL_CANCEL',
  IMMEDIATE_OR_CANCEL = 'IMMEDIATE_OR_CANCEL',
  FILL_OR_KILL = 'FILL_OR_KILL',
  GOOD_TILL_DATE = 'GOOD_TILL_DATE',
  GOOD_TILL_TIME = 'GOOD_TILL_TIME',
}
```

### TrendbarPeriod

```typescript
enum TrendbarPeriod {
  TICK = 'TICK',
  M1 = 'M1',    // 1 minute
  M5 = 'M5',    // 5 minutes
  M15 = 'M15',  // 15 minutes
  M30 = 'M30',  // 30 minutes
  H1 = 'H1',    // 1 hour
  H4 = 'H4',    // 4 hours
  D1 = 'D1',    // 1 day
  W1 = 'W1',    // 1 week
  MN1 = 'MN1',  // 1 month
}
```

### ExecutionType

```typescript
enum ExecutionType {
  ORDER_ACCEPTED = 'ORDER_ACCEPTED',
  ORDER_CANCELLED = 'ORDER_CANCELLED',
  ORDER_REJECTED = 'ORDER_REJECTED',
  POSITION_OPENED = 'POSITION_OPENED',
  POSITION_CLOSED = 'POSITION_CLOSED',
  POSITION_MODIFIED = 'POSITION_MODIFIED',
  MARGIN_CALL = 'MARGIN_CALL',
}
```

## Event Types

### SpotEvent

Real-time price update:

```typescript
interface SpotEvent {
  /** Symbol ID */
  symbolId: number;
  /** Bid price */
  bid: number;
  /** Ask price */
  ask: number;
  /** Update timestamp */
  timestamp: number;
}
```

### DepthEvent

Market depth update:

```typescript
interface DepthEvent {
  /** Symbol ID */
  symbolId: number;
  /** Price levels */
  priceLevels: PriceLevel[];
  /** Update timestamp */
  timestamp: number;
}

interface PriceLevel {
  /** Price */
  price: number;
  /** Volume at this price */
  volume: number;
  /** Side (bid/ask) */
  side: 'bid' | 'ask';
}
```

## Advanced TypeScript Features

### Generic Types

The library uses generic types for flexible API responses:

```typescript
interface ApiResponse<T> {
  payload: T;
  clientMsgId: string;
  payloadType: number;
}

// Usage
type TraderResponse = ApiResponse<Trader>;
type SymbolsResponse = ApiResponse<{ symbol: Symbol[]; archivedSymbol: Symbol[] }>;
```

### Type Guards

Create type guards for better type safety:

```typescript
function isSpotEvent(event: any): event is SpotEvent {
  return event && typeof event.symbolId === 'number' && 
         typeof event.bid === 'number' && 
         typeof event.ask === 'number';
}

function isExecutionEvent(event: any): event is ExecutionEvent {
  return event && typeof event.executionType === 'string' && 
         typeof event.ctidTraderAccountId === 'number';
}

// Usage
client.on('spot', (event) => {
  if (isSpotEvent(event)) {
    console.log(`Price update for ${event.symbolId}: ${event.bid}/${event.ask}`);
  }
});
```

### Custom Types

Create custom types for your application:

```typescript
interface TradingStrategy {
  name: string;
  symbolIds: number[];
  parameters: Record<string, any>;
}

interface PositionWithMetrics extends Position {
  /** Unrealized P&L in percentage */
  unrealizedPnLPercent: number;
  /** Risk/reward ratio */
  riskRewardRatio?: number;
  /** Time in position */
  timeInPosition: number;
}

function enrichPosition(position: Position, currentPrice: number): PositionWithMetrics {
  const unrealizedPnLPercent = (position.profit / (position.volume * position.executionPrice)) * 100;
  const timeInPosition = Date.now() - position.openTime;
  
  return {
    ...position,
    unrealizedPnLPercent,
    timeInPosition,
  };
}
```

### Utility Types

Use TypeScript utility types for better type management:

```typescript
// Make all properties optional
type PartialOrderParams = Partial<NewOrderParams>;

// Pick specific properties
type OrderEssentialParams = Pick<NewOrderParams, 'symbolId' | 'orderType' | 'tradeSide' | 'volume'>;

// Omit specific properties
type OrderWithoutOptional = Omit<NewOrderParams, 'comment' | 'expirationTime'>;

// Create a type with required properties
type RequiredOrderParams = Required<Pick<NewOrderParams, 'symbolId' | 'orderType' | 'tradeSide' | 'volume'>> & 
                         Partial<Omit<NewOrderParams, 'symbolId' | 'orderType' | 'tradeSide' | 'volume'>>;
```

## Examples

### Typed Trading Bot

```typescript
class TradingBot {
  private client: CTraderClient;
  private accountId: number;
  private positions: Map<number, Position> = new Map();
  
  constructor(config: CTraderClientOptions) {
    this.client = new CTraderClient(config);
    this.setupEventHandlers();
  }
  
  private setupEventHandlers(): void {
    this.client.on('spot', (event: SpotEvent) => {
      this.handlePriceUpdate(event);
    });
    
    this.client.on('execution', (event: ExecutionEvent) => {
      this.handleExecution(event);
    });
  }
  
  private handlePriceUpdate(event: SpotEvent): void {
    // Type-safe price update handling
    const { symbolId, bid, ask } = event;
    console.log(`Price update for ${symbolId}: ${bid}/${ask}`);
  }
  
  private handleExecution(event: ExecutionEvent): void {
    // Type-safe execution handling
    if (event.position) {
      this.positions.set(event.position.positionId, event.position);
    }
  }
  
  async placeOrder(params: NewOrderParams): Promise<ExecutionEvent> {
    try {
      const execution = await this.client.newOrder(this.accountId, params);
      return execution;
    } catch (error) {
      if (error instanceof CTraderError) {
        throw new Error(`Order failed: ${error.errorCode} - ${error.description}`);
      }
      throw error;
    }
  }
  
  async getPositions(): Promise<Position[]> {
    const { position } = await this.client.reconcile(this.accountId);
    return position || [];
  }
}
```

### Type-Safe API Wrapper

```typescript
class CTraderApiWrapper {
  constructor(private client: CTraderClient) {}
  
  async getAccountBalance(accountId: number): Promise<number> {
    const { trader } = await this.client.getTrader(accountId);
    return CTraderClient.normalizeMoneyValue(trader.balance, trader.moneyDigits);
  }
  
  async getOpenPositions(accountId: number): Promise<Position[]> {
    const { position } = await this.client.reconcile(accountId);
    return position || [];
  }
  
  async placeMarketOrder(
    accountId: number,
    symbolId: number,
    tradeSide: TradeSide,
    lots: number,
    options?: {
      stopLoss?: number;
      takeProfit?: number;
      comment?: string;
    }
  ): Promise<ExecutionEvent> {
    const params: NewOrderParams = {
      symbolId,
      orderType: OrderType.MARKET,
      tradeSide,
      volume: CTraderClient.lotsToVolume(lots),
      ...options,
    };
    
    return this.client.newOrder(accountId, params);
  }
  
  async subscribeToSymbols(
    accountId: number,
    symbolIds: number[],
    onPriceUpdate: (event: SpotEvent) => void
  ): Promise<void> {
    this.client.on('spot', onPriceUpdate);
    await this.client.subscribeSpots(accountId, symbolIds);
  }
}
```

### Error Handling with Types

```typescript
class CTraderErrorHandler {
  static handleApiError(error: unknown): never {
    if (error instanceof CTraderError) {
      switch (error.errorCode) {
        case 'AUTHENTICATION_FAILED':
          throw new Error('Invalid credentials provided');
        case 'INSUFFICIENT_BALANCE':
          throw new Error('Insufficient account balance');
        case 'MARKET_CLOSED':
          throw new Error('Market is currently closed');
        case 'INVALID_SYMBOL':
          throw new Error('Invalid trading symbol');
        default:
          throw new Error(`Trading error: ${error.description}`);
      }
    }
    
    if (error instanceof Error) {
      throw new Error(`Unexpected error: ${error.message}`);
    }
    
    throw new Error('Unknown error occurred');
  }
}

// Usage
try {
  await client.newOrder(accountId, orderParams);
} catch (error) {
  CTraderErrorHandler.handleApiError(error);
}
```

The TypeScript definitions provide comprehensive type coverage for the ctrader-js library, enabling type-safe development with better IDE support, compile-time error checking, and improved code maintainability.