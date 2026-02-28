# Architecture Overview

## Introduction

ctrader-js is a universal JavaScript client for the cTrader Open API that works across multiple environments including browsers, Node.js, and Cloudflare Workers. This document provides an in-depth look at the architecture and design principles behind the library.

## Core Components

### 1. CTraderClient

The main client class that handles all communication with the cTrader Open API servers. It provides:

- WebSocket connection management
- Protocol message encoding/decoding
- Request/response correlation
- Event handling for server-pushed data
- Automatic reconnection and heartbeat management

### 2. Protocol Layer

The protocol layer handles the binary protobuf protocol used by cTrader:

- **Message Framing**: Each message is wrapped in a `ProtoMessage` containing payload type, payload bytes, and client message ID
- **Encoding/Decoding**: Uses protobufjs library to serialize/deserialize protocol buffers
- **Transport**: WebSocket with binary frames for efficient communication

### 3. Event System

Built on a custom EventEmitter implementation that provides:

- Server-pushed event handling (spot prices, executions, etc.)
- Client lifecycle events (connection, disconnection, reconnection)
- Error propagation and handling

### 4. Constants and Types

Comprehensive type definitions and constants for:

- Message payload types
- Order types, sides, and statuses
- Time in force options
- Trendbar periods
- Account types and permissions

## Communication Flow

### Connection Establishment

1. **WebSocket Connection**: Establishes WebSocket connection to cTrader servers
2. **Application Authentication**: Authenticates the application using client credentials
3. **Account Authorization**: Authorizes specific trading accounts using access tokens

### Request/Response Pattern

```mermaid
sequenceDiagram
    participant Client
    participant Server
    
    Client->>Server: Request (with clientMsgId)
    Server->>Client: Response (with matching clientMsgId)
    
    Note over Client,Server: All requests are promise-based
    Note over Client,Server: Automatic correlation of request/response pairs
```

### Event Streaming

```mermaid
sequenceDiagram
    participant Client
    participant Server
    
    Client->>Server: Subscribe to events
    Server->>Client: Continuous event stream
    
    Note over Client,Server: Events are emitted via EventEmitter
    Note over Client,Server: No request/response correlation needed
```

## Design Principles

### 1. Environment Agnostic

The library is designed to work across multiple JavaScript environments:

- **Browsers**: Uses native WebSocket API
- **Node.js**: Uses global WebSocket or custom implementation
- **Cloudflare Workers**: Uses Workers WebSocket API

### 2. Promise-Based API

All client operations return promises for modern async/await patterns:

```javascript
const result = await client.getTrader(accountId);
```

### 3. Type Safety

While written in JavaScript, the library provides:

- Comprehensive JSDoc type annotations
- Enum-like constants for all protocol values
- Clear parameter and return type documentation

### 4. Error Handling

Robust error handling with:

- Custom error types for different failure scenarios
- Detailed error codes and descriptions
- Proper error propagation through promise chains

### 5. Automatic Reconnection

Built-in resilience with:

- Automatic connection recovery
- Configurable backoff strategy
- Connection state tracking

## Message Processing Pipeline

### Outgoing Messages

1. **Parameter Validation**: Validate input parameters
2. **Message Construction**: Build protobuf message
3. **Frame Creation**: Wrap in ProtoMessage with clientMsgId
4. **Encoding**: Serialize to binary
5. **Transmission**: Send via WebSocket

### Incoming Messages

1. **Reception**: Receive binary frame from WebSocket
2. **Decoding**: Deserialize protobuf message
3. **Frame Parsing**: Extract payload type and clientMsgId
4. **Routing**: Route to appropriate handler
   - **Response**: Resolve pending promise
   - **Event**: Emit via EventEmitter

## Performance Considerations

### 1. Binary Protocol

- Uses protobuf for efficient serialization
- Binary frames reduce bandwidth usage
- Minimal parsing overhead

### 2. Connection Pooling

- Single WebSocket connection per client instance
- Efficient multiplexing of multiple operations

### 3. Memory Management

- Automatic cleanup of pending requests
- Event listener management
- Proper resource disposal on disconnect

## Security Considerations

### 1. Credential Management

- Client credentials used only for application authentication
- Access tokens used for account authorization
- No credential persistence in the library

### 2. Transport Security

- WebSocket connections use WSS (secure WebSocket)
- All communication encrypted

### 3. Token Validation

- Proper token expiration handling
- Refresh token support
- Account token invalidation events

## Extensibility

### 1. Custom WebSocket Implementation

The library accepts custom WebSocket implementations:

```javascript
const client = new CTraderClient({
  WebSocket: CustomWebSocketClass,
  // ... other options
});
```

### 2. Logging Integration

Pluggable logging system:

```javascript
import { Logger } from 'ctrader-js';

const customLogger = new Logger({
  level: 'debug',
  // Custom logging implementation
});
```

### 3. Event Handling

Flexible event system allows for:

- Custom event handlers
- Event filtering and transformation
- Integration with other event systems

## Testing Strategy

### 1. Unit Tests

- Individual component testing
- Message encoding/decoding validation
- Error condition testing

### 2. Integration Tests

- End-to-end API testing
- Real server communication
- Event stream validation

### 3. Environment Tests

- Cross-environment compatibility
- Browser testing
- Cloudflare Workers testing

## Future Considerations

### 1. TypeScript Support

- Native TypeScript definitions
- Enhanced type safety
- Better IDE integration

### 2. Additional Features

- Rate limiting
- Request queuing
- Advanced retry strategies

### 3. Performance Optimizations

- Message batching
- Compression support
- Connection pooling for high-throughput scenarios