# Error Handling and Troubleshooting

This guide covers common errors, troubleshooting techniques, and best practices for handling errors when using the ctrader-js library.

## Table of Contents

- [Error Types](#error-types)
- [Common Error Codes](#common-error-codes)
- [Error Handling Patterns](#error-handling-patterns)
- [Connection Issues](#connection-issues)
- [Authentication Errors](#authentication-errors)
- [Trading Errors](#trading-errors)
- [Data Retrieval Errors](#data-retrieval-errors)
- [Debugging Techniques](#debugging-techniques)
- [Best Practices](#best-practices)

## Error Types

The ctrader-js library uses several types of errors to indicate different failure scenarios:

### CTraderError

The main error class for all cTrader API-related errors.

```javascript
try {
  await client.someMethod();
} catch (error) {
  if (error instanceof CTraderError) {
    console.log('Error Code:', error.errorCode);
    console.log('Description:', error.description);
    console.log('Raw Response:', error.raw);
  }
}
```

### Connection Errors

Errors related to WebSocket connectivity:

```javascript
client.on('error', (error) => {
  if (error.message.includes('WebSocket')) {
    console.log('Connection error:', error.message);
  }
});
```

### Timeout Errors

Errors that occur when requests exceed the timeout period:

```javascript
try {
  await client.getTrader(accountId);
} catch (error) {
  if (error.message.includes('timeout')) {
    console.log('Request timed out');
  }
}
```

## Common Error Codes

### Authentication Errors

| Error Code | Description | Common Cause |
|------------|-------------|--------------|
| `AUTHENTICATION_FAILED` | Application authentication failed | Invalid client ID/secret |
| `INVALID_CTRADER_ACCESS_TOKEN` | Access token is invalid or expired | Token expired or revoked |
| `ACCOUNT_AUTHORIZATION_FAILED` | Account authorization failed | Insufficient permissions |
| `TOKEN_EXPIRED` | Access token has expired | Token needs refresh |

### Trading Errors

| Error Code | Description | Common Cause |
|------------|-------------|--------------|
| `INSUFFICIENT_BALANCE` | Not enough balance for trade | Account balance too low |
| `MARKET_CLOSED` | Market is currently closed | Trading outside market hours |
| `INVALID_SYMBOL` | Symbol ID is invalid or not found | Incorrect symbol ID |
| `INVALID_VOLUME` | Volume is invalid or too small/large | Volume outside allowed range |
| `PRICE_OUT_OF_RANGE` | Price is outside allowed range | Limit/stop price too far from market |
| `MARGIN_CALL` | Account is in margin call | Insufficient margin |
| `POSITION_NOT_FOUND` | Position ID not found | Invalid position ID |
| `ORDER_NOT_FOUND` | Order ID not found | Invalid order ID |

### Connection Errors

| Error Code | Description | Common Cause |
|------------|-------------|--------------|
| `CONNECTION_FAILED` | Failed to establish connection | Network issues, server down |
| `CONNECTION_LOST` | Connection was lost | Network interruption |
| `RECONNECT_FAILED` | Failed to reconnect | Persistent network issues |
| `SERVER_UNAVAILABLE` | Server is temporarily unavailable | Server maintenance |

### Data Errors

| Error Code | Description | Common Cause |
|------------|-------------|--------------|
| `DATA_NOT_FOUND` | Requested data not found | Invalid parameters |
| `INVALID_TIME_RANGE` | Time range is invalid | From/to timestamps invalid |
| `TOO_MANY_REQUESTS` | Rate limit exceeded | Too many requests in short time |

## Error Handling Patterns

### 1. Global Error Handler

Set up a global error handler for all client errors:

```javascript
client.on('error', (error) => {
  console.error('CTrader Error:', error.message);
  
  if (error instanceof CTraderError) {
    switch (error.errorCode) {
      case 'AUTHENTICATION_FAILED':
        console.log('Please check your client credentials');
        break;
      case 'INVALID_CTRADER_ACCESS_TOKEN':
        console.log('Access token expired, please refresh');
        break;
      case 'CONNECTION_LOST':
        console.log('Connection lost, will attempt to reconnect');
        break;
      default:
        console.log('Unknown error:', error.errorCode);
    }
  }
});
```

### 2. Method-Specific Error Handling

Handle errors for specific operations:

```javascript
async function placeOrder(accountId, symbolId, volume) {
  try {
    const execution = await client.newOrder(accountId, {
      symbolId,
      orderType: OrderType.MARKET,
      tradeSide: TradeSide.BUY,
      volume,
    });
    
    console.log('Order placed successfully:', execution.positionId);
    return execution;
    
  } catch (error) {
    if (error instanceof CTraderError) {
      switch (error.errorCode) {
        case 'INSUFFICIENT_BALANCE':
          throw new Error('Insufficient balance for this trade');
        case 'MARKET_CLOSED':
          throw new Error('Market is currently closed');
        case 'INVALID_SYMBOL':
          throw new Error(`Invalid symbol ID: ${symbolId}`);
        case 'INVALID_VOLUME':
          throw new Error(`Invalid volume: ${volume}`);
        default:
          throw new Error(`Trade failed: ${error.description}`);
      }
    }
    throw error; // Re-throw non-CTrader errors
  }
}
```

### 3. Retry Pattern

Implement retry logic for transient errors:

```javascript
async function retryOperation(operation, maxRetries = 3, delay = 1000) {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      if (attempt === maxRetries) {
        throw error; // Final attempt failed
      }
      
      // Only retry on transient errors
      if (error.errorCode === 'CONNECTION_LOST' || 
          error.errorCode === 'TIMEOUT' ||
          error.errorCode === 'SERVER_UNAVAILABLE') {
        console.log(`Attempt ${attempt} failed, retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        delay *= 2; // Exponential backoff
      } else {
        throw error; // Don't retry on non-transient errors
      }
    }
  }
}

// Usage
const trader = await retryOperation(() => client.getTrader(accountId));
```

## Connection Issues

### Diagnosing Connection Problems

1. **Check Network Connectivity**
   ```javascript
   // Test basic connectivity
   try {
     await client.connect();
     console.log('Connection successful');
   } catch (error) {
     console.error('Connection failed:', error.message);
   }
   ```

2. **Monitor Connection Events**
   ```javascript
   client.on('connected', () => console.log('Connected'));
   client.on('disconnected', ({code, reason}) => {
     console.log(`Disconnected: ${code} - ${reason}`);
   });
   client.on('reconnecting', ({attempt, delayMs}) => {
     console.log(`Reconnecting attempt ${attempt} in ${delayMs}ms`);
   });
   ```

3. **Check WebSocket URL**
   ```javascript
   const client = new CTraderClient({
     clientId: 'your_CTRADER_CLIENT_ID',
     clientSecret: 'your_CTRADER_CLIENT_SECRET',
     env: 'demo',
     wsUrl: 'wss://demo.ctraderapi.com:5035', // Explicit URL
   });
   ```

### Common Connection Solutions

1. **Firewall Issues**
   - Ensure port 5035 is open for outbound connections
   - Check if WebSocket connections are allowed

2. **Proxy Configuration**
   ```javascript
   // If behind a proxy, you might need a custom WebSocket implementation
   const WebSocket = require('ws');
   const client = new CTraderClient({
     clientId: 'your_CTRADER_CLIENT_ID',
     clientSecret: 'your_CTRADER_CLIENT_SECRET',
     WebSocket, // Custom WebSocket class
   });
   ```

3. **Timeout Adjustments**
   ```javascript
   const client = new CTraderClient({
     clientId: 'your_CTRADER_CLIENT_ID',
     clientSecret: 'your_CTRADER_CLIENT_SECRET',
     requestTimeoutMs: 30000, // Increase timeout
     heartbeatIntervalMs: 15000, // Adjust heartbeat
   });
   ```

## Authentication Errors

### Debugging Authentication

1. **Verify Credentials**
   ```javascript
   // Test application authentication
   try {
     await client.connect();
     console.log('Application authentication successful');
   } catch (error) {
     if (error.errorCode === 'AUTHENTICATION_FAILED') {
       console.error('Invalid client credentials');
     }
   }
   ```

2. **Check Access Token**
   ```javascript
   try {
     const { ctidTraderAccount } = await client.getAccountsByToken(accessToken);
     console.log('Access token valid, found accounts:', ctidTraderAccount.length);
   } catch (error) {
     if (error.errorCode === 'INVALID_CTRADER_ACCESS_TOKEN') {
       console.error('Access token invalid or expired');
     }
   }
   ```

3. **Refresh Token**
   ```javascript
   async function getValidAccessToken(refreshToken) {
     try {
       const { accessToken, expiresIn } = await client.refreshToken(refreshToken);
       console.log('Token refreshed, expires in:', expiresIn);
       return accessToken;
     } catch (error) {
       console.error('Token refresh failed:', error.message);
       throw error;
     }
   }
   ```

## Trading Errors

### Common Trading Issues

1. **Market Hours**
   ```javascript
   // Check if market is open
   const { symbol } = await client.getSymbolsById(accountId, [symbolId]);
   if (symbol[0].marketClosed) {
     console.log('Market is closed for this symbol');
   }
   ```

2. **Volume Validation**
   ```javascript
   function validateVolume(volume, symbol) {
     const minVolume = symbol.minVolume;
     const maxVolume = symbol.maxVolume;
     const volumeStep = symbol.volumeStep;
     
     if (volume < minVolume) {
       throw new Error(`Volume too small, minimum: ${minVolume}`);
     }
     if (volume > maxVolume) {
       throw new Error(`Volume too large, maximum: ${maxVolume}`);
     }
     if (volume % volumeStep !== 0) {
       throw new Error(`Volume must be multiple of ${volumeStep}`);
     }
   }
   ```

3. **Price Validation**
   ```javascript
   function validatePrice(price, symbol, orderType) {
     const { pipSize, minStopLossDistance, minTakeProfitDistance } = symbol;
     
     if (orderType === OrderType.LIMIT || orderType === OrderType.STOP_LIMIT) {
       // Validate limit price
     }
     
     if (orderType === OrderType.STOP || orderType === OrderType.STOP_LIMIT) {
       // Validate stop price
     }
   }
   ```

## Data Retrieval Errors

### Handling Data Issues

1. **Symbol Validation**
   ```javascript
   async function validateSymbol(accountId, symbolId) {
     try {
       const { symbol } = await client.getSymbolsById(accountId, [symbolId]);
       if (!symbol.length) {
         throw new Error(`Symbol ${symbolId} not found`);
       }
       return symbol[0];
     } catch (error) {
       throw new Error(`Failed to validate symbol: ${error.message}`);
     }
   }
   ```

2. **Time Range Validation**
   ```javascript
   function validateTimeRange(fromTimestamp, toTimestamp) {
     const now = Date.now();
     const maxHistory = 365 * 24 * 60 * 60 * 1000; // 1 year
    
     if (fromTimestamp > toTimestamp) {
       throw new Error('From timestamp must be before to timestamp');
     }
     
     if (toTimestamp > now) {
       throw new Error('To timestamp cannot be in the future');
     }
     
     if (now - fromTimestamp > maxHistory) {
       throw new Error('Time range too large, maximum 1 year');
     }
   }
   ```

## Debugging Techniques

### 1. Enable Debug Logging

```javascript
const client = new CTraderClient({
  clientId: 'your_CTRADER_CLIENT_ID',
  clientSecret: 'your_CTRADER_CLIENT_SECRET',
  debug: true, // Enable debug logging
});
```

### 2. Monitor All Events

```javascript
// Log all events for debugging
client.onAny((event, ...args) => {
  console.log(`Event: ${event}`, args);
});
```

### 3. Request/Response Logging

```javascript
// Wrap client methods to log requests and responses
const originalNewOrder = client.newOrder.bind(client);
client.newOrder = async function(accountId, params) {
  console.log('Sending order:', params);
  try {
    const result = await originalNewOrder(accountId, params);
    console.log('Order result:', result);
    return result;
  } catch (error) {
    console.error('Order failed:', error);
    throw error;
  }
};
```

### 4. Connection State Monitoring

```javascript
setInterval(() => {
  console.log('Connection state:', {
    connected: client.connected,
    pendingRequests: client._pendingRequests?.size || 0,
    subscriptions: client._subscriptions?.size || 0,
  });
}, 5000);
```

## Best Practices

### 1. Graceful Degradation

```javascript
async function getAccountInfo(accountId) {
  try {
    const { trader } = await client.getTrader(accountId);
    return trader;
  } catch (error) {
    console.error('Failed to get trader info:', error.message);
    
    // Return cached or default data
    return {
      balance: 0,
      equity: 0,
      margin: 0,
      freeMargin: 0,
    };
  }
}
```

### 2. Circuit Breaker Pattern

```javascript
class CircuitBreaker {
  constructor(threshold = 5, timeout = 60000) {
    this.threshold = threshold;
    this.timeout = timeout;
    this.failureCount = 0;
    this.lastFailureTime = null;
    this.state = 'CLOSED'; // CLOSED, OPEN, HALF_OPEN
  }
  
  async execute(operation) {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = 'HALF_OPEN';
      } else {
        throw new Error('Circuit breaker is OPEN');
      }
    }
    
    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
  
  onSuccess() {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }
  
  onFailure() {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    
    if (this.failureCount >= this.threshold) {
      this.state = 'OPEN';
    }
  }
}

// Usage
const circuitBreaker = new CircuitBreaker();
const trader = await circuitBreaker.execute(() => client.getTrader(accountId));
```

### 3. Error Recovery

```javascript
async function resilientOperation(operation, maxRetries = 3) {
  let lastError;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      
      // Don't retry on certain errors
      if (error.errorCode === 'AUTHENTICATION_FAILED' ||
          error.errorCode === 'INVALID_CTRADER_ACCESS_TOKEN' ||
          error.errorCode === 'INSUFFICIENT_BALANCE') {
        break;
      }
      
      if (attempt < maxRetries) {
        const delay = Math.pow(2, attempt) * 1000; // Exponential backoff
        console.log(`Attempt ${attempt} failed, retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }
  
  throw lastError;
}
```

### 4. Health Monitoring

```javascript
class HealthMonitor {
  constructor(client) {
    this.client = client;
    this.healthy = true;
    this.lastCheck = null;
    
    this.setupMonitoring();
  }
  
  setupMonitoring() {
    // Monitor connection state
    this.client.on('connected', () => {
      this.healthy = true;
      this.lastCheck = Date.now();
    });
    
    this.client.on('disconnected', () => {
      this.healthy = false;
    });
    
    this.client.on('error', () => {
      this.healthy = false;
    });
    
    // Periodic health checks
    setInterval(() => this.checkHealth(), 30000);
  }
  
  async checkHealth() {
    try {
      if (this.client.connected) {
        await this.client.getVersion();
        this.healthy = true;
        this.lastCheck = Date.now();
      }
    } catch (error) {
      this.healthy = false;
      console.error('Health check failed:', error.message);
    }
  }
  
  isHealthy() {
    return this.healthy && 
           this.client.connected && 
           (Date.now() - this.lastCheck) < 60000;
  }
}

// Usage
const healthMonitor = new HealthMonitor(client);
if (!healthMonitor.isHealthy()) {
  console.log('Client is unhealthy, taking corrective action...');
}
```

By following these error handling patterns and best practices, you can build robust applications that gracefully handle errors and provide a good user experience even when things go wrong.