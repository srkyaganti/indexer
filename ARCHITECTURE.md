# Coinshift Indexer - Architecture & Design

A comprehensive guide to the architecture, design patterns, and implementation details of the Coinshift Indexer service.

## Table of Contents

- [System Overview](#system-overview)
- [Layered Architecture](#layered-architecture)
- [Core Components](#core-components)
- [Data Flow](#data-flow)
- [Design Patterns](#design-patterns)
- [Integration Points](#integration-points)
- [Scalability Considerations](#scalability-considerations)
- [Error Handling Strategy](#error-handling-strategy)

## System Overview

Coinshift Indexer is designed as a **distributed, event-driven system** that bridges blockchain data with application infrastructure. The core challenge it solves is: **How to reliably capture and process 100% of blockchain transactions across multiple chains in near real-time?**

### Key Architectural Principles

1. **Separation of Concerns**: Each layer handles specific responsibilities
2. **Asynchronous Processing**: Event-driven design for non-blocking operations
3. **Fault Tolerance**: Automatic retry logic and idempotent operations
4. **Scalability**: Horizontal scaling via SQS consumers
5. **Observability**: Structured logging throughout the system

## Layered Architecture

```
┌─────────────────────────────────────────────────┐
│         HTTP API Layer (Express.js)             │
│  ├─ GET  /health                               │
│  └─ POST /api/v1/indexing                      │
├─────────────────────────────────────────────────┤
│         Controller & Router Layer               │
│  indexRequestsController.ts                    │
│  ├─ Validates request structure                │
│  ├─ Extracts indexed parameters                │
│  └─ Delegates to service layer                 │
├─────────────────────────────────────────────────┤
│         Service Layer (Business Logic)          │
│  ├─ IndexingConsumer Service                   │
│  │  └─ Creates indexing job requests           │
│  ├─ IndexingProcessor Service                  │
│  │  └─ Processes SQS events                    │
│  ├─ BlockExplorer Service                      │
│  │  └─ Queries Etherscan APIs                  │
│  ├─ QuickNode Services                         │
│  │  ├─ Webhooks Service                        │
│  │  ├─ Notifications Service                   │
│  │  ├─ Destinations Service                    │
│  │  └─ ProcessWebhookItems Service             │
│  └─ AccountService                             │
│     └─ Maintains account cache                 │
├─────────────────────────────────────────────────┤
│         Accessor/Adapter Layer                  │
│  ├─ BlockExplorer Accessor                     │
│  ├─ QuickNode Accessor                         │
│  ├─ CoinshiftCore Accessor                     │
│  ├─ SQS Accessor                               │
│  ├─ DynamoDB Accessor                          │
│  └─ Cassandra Accessor                         │
├─────────────────────────────────────────────────┤
│         Infrastructure/Commons Layer            │
│  ├─ HTTP Client (axios wrapper)                │
│  ├─ Logger (Pino)                              │
│  ├─ Configuration Manager                      │
│  ├─ Event Service (SQS wrapper)                │
│  └─ Error Handling                             │
└─────────────────────────────────────────────────┘
```

## Core Components

### 1. HTTP API Layer

**File:** `src/server.ts`

```typescript
// Express server setup
app.get('/health', healthCheckHandler)
app.post('/api/v1/indexing', indexingRequestHandler)
```

**Responsibilities:**
- Accept incoming HTTP requests
- Validate request payloads
- Return JSON responses with proper status codes
- Handle CORS and security headers

**Key Endpoints:**
- `GET /health` - Health check for load balancers
- `POST /api/v1/indexing` - Create new indexing requests

### 2. Controller Layer

**File:** `src/controllers/indexRequestsController.ts`

```typescript
// Request validation and service delegation
export const createIndexingRequest = async (req, res) => {
  // 1. Validate request format
  // 2. Extract accounts and chains
  // 3. Call IndexingConsumer service
  // 4. Return response with request IDs
}
```

**Responsibilities:**
- Request validation and sanitization
- Extract and transform request data
- Call appropriate service methods
- Format and return responses

### 3. Service Layer

#### 3.1 IndexingConsumer Service

**File:** `src/services/indexing/indexingConsumer.ts`

```typescript
// Creates indexing requests
export const createIndexingRequest = async (accounts, chains) => {
  // 1. Validate accounts exist
  // 2. Create immediate indexing request (historical)
  // 3. Create delayed indexing request (future, +10 min)
  // 4. Publish to SQS EVENT_PROCESSING queue
}
```

**Dual Indexing Strategy:**

The service creates two indexing requests per account/chain pair:

**Immediate Indexing (T+0)**
- Fetches historical data from block 0 to current block
- Captures all past transactions
- Published immediately

**Delayed Indexing (T+10 minutes)**
- Fetches data from current block onwards
- Captures future transactions
- Delayed 10 minutes to ensure transaction finality

This dual approach ensures:
- Complete historical capture
- No gap between historical and real-time data
- Resilience against temporary outages

#### 3.2 IndexingProcessor Service

**File:** `src/services/indexing/indexingProcessor.ts`

```typescript
// Processes indexing requests from SQS queue
export const processIndexingRequest = async (message) => {
  // 1. Consume event from SQS
  // 2. Call BlockExplorer service
  // 3. Parse and aggregate results
  // 4. Publish to COINSHIFT_CORE queue
}
```

**Responsibilities:**
- Consume events from EVENT_PROCESSING SQS queue
- Invoke BlockExplorer service for each request type
- Handle pagination for large result sets
- Publish transaction results to COINSHIFT_CORE queue

**Flow:**
```
SQS Message (indexing request)
        ↓
Load message details
        ↓
Call BlockExplorer service
        ↓
Aggregate results from all action types:
├─ txlist (regular transactions)
├─ txlistinternal (internal transactions)
├─ tokentx (ERC20 transfers)
├─ tokennfttx (ERC721 transfers)
└─ token1155tx (ERC1155 transfers)
        ↓
Paginate if >10k results
        ↓
Create message with tx hashes
        ↓
Publish to COINSHIFT_CORE SQS queue
```

#### 3.3 BlockExplorer Service

**File:** `src/services/blockExplorer/index.ts`

```typescript
// Queries Etherscan V2 APIs for transactions
export const getAccountTransactions = async (
  address,
  chainId,
  action,  // txlist, txlistinternal, tokentx, etc.
  blockStart?,
  blockEnd?
) => {
  // 1. Build API request for specific action
  // 2. Call Etherscan V2 API
  // 3. Handle pagination if needed
  // 4. Return aggregated results
}
```

**Supported Actions:**
- `txlist` - Regular blockchain transactions
- `txlistinternal` - Internal transactions (contract execution)
- `tokentx` - ERC20 token transfers
- `tokennfttx` - ERC721 NFT transfers
- `token1155tx` - ERC1155 multi-token transfers

**Pagination Strategy:**

When results exceed 10,000 (API limit):
```
1. Split into smaller block ranges
2. Recursive API calls with depth limit (DEPTH_INDEX_STOP_LIMIT)
3. Merge results
4. Return aggregated list
```

**Rate-Limit Handling:**
```
1. Monitor HTTP status 429 (rate limited)
2. Check Retry-After header
3. Exponential backoff with jitter
4. Automatic retry up to 3 times
```

#### 3.4 QuickNode Services

**4.4.1 Webhooks Service**

**File:** `src/services/quickNode/webhooks.ts`

Manages QuickNode webhook destinations per network:

```typescript
// Create/manage webhook destinations for each chain
export const ensureDestination = async (chainId) => {
  // 1. Check if destination exists in DynamoDB
  // 2. If not, create via QuickNode API
  // 3. Store destination ID in DynamoDB
  // 4. Return destination reference
}
```

**Responsibilities:**
- Create webhook destinations on QuickNode
- Store destination metadata in DynamoDB
- Handle destination lifecycle (create, update, delete)
- Manage one destination per supported chain

**4.4.2 Notifications Service**

**File:** `src/services/quickNode/notifications.ts`

Manages notification subscriptions (webhook filters):

```typescript
// Create notification subscriptions with filtering
export const ensureNotification = async (chainId, filterExpression) => {
  // 1. Build filter expression from log topics
  // 2. Check if notification exists
  // 3. Create via QuickNode API if needed
  // 4. Store metadata in DynamoDB
}
```

**Responsibilities:**
- Subscribe to specific log events on each chain
- Create expression-based filters for relevant events
- Store notification metadata in DynamoDB
- Update subscriptions when filter rules change

**Filter Expression Strategy:**

QuickNode uses encoded log topic expressions:
```typescript
// Example: Listen for ERC20 Transfer events
// Topic 0: Transfer(address indexed from, address indexed to, uint256 value)
const filterExpression = encodeExpression({
  topics: [TRANSFER_TOPIC_HASH],
  // Optional: address constraints
})
```

**4.4.3 ProcessWebhookItems Service**

**File:** `src/services/quickNode/processWebhookItems.ts`

```typescript
// Process incoming webhook notifications
export const processWebhookEvent = async (webhookBody) => {
  // 1. Extract transaction receipt
  // 2. Parse logs
  // 3. Filter by registered accounts
  // 4. Publish to COINSHIFT_CORE queue
}
```

**Webhook Processing Flow:**
```
QuickNode Webhook Notification
        ↓
Parse transaction receipt from Cassandra Keyspaces
        ↓
Extract logs from receipt
        ↓
Decode log events (using ethers/web3.js)
        ↓
Extract involved addresses
        ↓
Check each address against registered accounts cache
        ↓
Only process if address is registered
        ↓
Create and publish message to COINSHIFT_CORE queue
```

**Event Decoding:**

Different event types have different signatures:

```typescript
// ERC20 Transfer: Transfer(address indexed from, address indexed to, uint256 value)
// ERC721 Transfer: Transfer(address indexed from, address indexed to, uint256 indexed tokenId)
// Approval: Approval(address indexed owner, address indexed spender, uint256 value)
```

#### 3.5 AccountService

**File:** `src/services/common/accountService.ts`

```typescript
// Maintains cached list of registered accounts
export const getRegisteredAccounts = async () => {
  // 1. Check cache age
  // 2. If cache expired, fetch from Coinshift Core
  // 3. Group accounts by chain
  // 4. Return cached accounts
}
```

**Caching Strategy:**

```
┌─────────────────────────┐
│   Account Cache         │
│                         │
│ ┌─────────────────────┐ │
│ │ Chain 1             │ │
│ │ ├─ 0xABCD...       │ │
│ │ └─ 0xEF12...       │ │
│ ├─────────────────────┤ │
│ │ Chain 10            │ │
│ │ ├─ 0x1234...       │ │
│ │ └─ 0x5678...       │ │
│ │...                  │ │
│ └─────────────────────┘ │
│                         │
│ TTL: 5 minutes          │
│ Updated: Every 5 min    │
└─────────────────────────┘
```

**Responsibilities:**
- Fetch registered accounts from Coinshift Core
- Cache accounts in memory with 5-minute TTL
- Filter events to only registered accounts
- Prevent processing of unregistered addresses

### 4. Accessor/Adapter Layer

Accessors handle external API communication:

#### 4.1 BlockExplorer Accessor

**File:** `src/accessors/blockExplorerAccessor.ts`

```typescript
// Low-level Etherscan V2 API calls
export const queryEtherscan = async (
  action,
  params
): Promise<EtherscanResponse> => {
  // 1. Build query string
  // 2. Add rate limit handling
  // 3. Make HTTP request
  // 4. Parse and return response
}
```

**Features:**
- Automatic retry with exponential backoff
- Rate-limit aware (respects Retry-After headers)
- Request deduplication for same parameters
- Structured error responses

#### 4.2 QuickNode Accessor

**File:** `src/accessors/quickNodeAccessor.ts`

```typescript
// QuickNode REST API integration
export const createDestination = async (config) => { /* */ }
export const createNotification = async (config) => { /* */ }
export const listNotifications = async (chainId) => { /* */ }
```

#### 4.3 SQS Accessor

**File:** `src/accessors/sqsAccessor.ts`

```typescript
// AWS SQS queue operations
export const sendMessage = async (queueUrl, message) => { /* */ }
export const receiveMessages = async (queueUrl) => { /* */ }
export const deleteMessage = async (queueUrl, receiptHandle) => { /* */ }
```

#### 4.4 Data Storage Accessors

- **DynamoDB Accessor**: Metadata (destinations, notifications)
- **Cassandra Accessor**: Transaction receipts and webhook payloads

## Data Flow

### Flow 1: Indexing Request (Historical + Future)

```
Client (Coinshift Core)
        ↓
POST /api/v1/indexing
        ↓
indexRequestsController.ts
        ├─ Validate request
        └─ Call IndexingConsumer
                ↓
                ├─→ Create Immediate Indexing Request
                │   ├─ Type: "immediate"
                │   ├─ BlockStart: 0
                │   └─ BlockEnd: current block
                │           ↓
                │   Publish to EVENT_PROCESSING SQS
                │
                └─→ Create Delayed Indexing Request (T+10 min)
                    ├─ Type: "delayed"
                    ├─ BlockStart: current block + 1
                    └─ BlockEnd: latest
                            ↓
                        Publish to EVENT_PROCESSING SQS
                                ↓
IndexingProcessor Service
        ├─ Consume message from SQS
        ├─ Call BlockExplorer.getAccountTransactions()
        │   └─ Hits Etherscan V2 API for:
        │       ├─ txlist
        │       ├─ txlistinternal
        │       ├─ tokentx
        │       ├─ tokennfttx
        │       └─ token1155tx
        ├─ Aggregate all results
        ├─ Parse tx hashes
        └─ Publish to COINSHIFT_CORE SQS
                ↓
Message in COINSHIFT_CORE queue
```

### Flow 2: Real-Time Webhook Processing

```
QuickNode Webhook Service
        ↓
Detects transaction matching filter expression
        ↓
POST /webhooks/quicknode (to your WEBHOOK_BASE_URL)
        ↓
processWebhookItems Service
        ├─ Parse webhook body
        ├─ Extract transaction receipt
        │   └─ Query Cassandra Keyspaces for full receipt
        ├─ Decode logs
        ├─ Extract involved addresses
        │   └─ Check against AccountService cache
        ├─ Filter to registered accounts only
        └─ Publish to COINSHIFT_CORE SQS
                ↓
Message in COINSHIFT_CORE queue
```

## Design Patterns

### 1. Event-Driven Architecture

**Pattern:** Asynchronous event processing via SQS

**Benefits:**
- Decouples request creation from processing
- Enables horizontal scaling
- Provides built-in retry mechanism
- Natural load balancing

**Implementation:**
```
POST /api/v1/indexing (fast, returns immediately)
        ↓
Publish to SQS
        ↓
Multiple processors consume queue
        ↓
Process independently
```

### 2. Account Caching with TTL

**Pattern:** In-memory cache with periodic refresh

**Benefits:**
- Reduces API calls to Coinshift Core
- Fast account lookups for filtering
- Graceful degradation if API is slow

**Implementation:**
```typescript
// Check cache age
if (cache && Date.now() - cache.timestamp < 5 * 60 * 1000) {
  return cache.accounts  // Return cached
}

// Fetch fresh data
const accounts = await fetchFromCoinshiftCore()
cache = {
  accounts,
  timestamp: Date.now()
}
return accounts
```

### 3. Exponential Backoff with Jitter

**Pattern:** Retry mechanism for transient failures

**Benefits:**
- Handles temporary API outages
- Prevents thundering herd problem
- Rate-limit aware

**Implementation:**
```typescript
const maxRetries = 3
const baseDelay = 500  // ms

for (let attempt = 0; attempt < maxRetries; attempt++) {
  try {
    return await apiCall()
  } catch (error) {
    if (attempt === maxRetries - 1) throw error

    const jitter = Math.random() * baseDelay
    const delay = baseDelay * Math.pow(2, attempt) + jitter
    await sleep(delay)
  }
}
```

### 4. Pagination with Depth Limit

**Pattern:** Handle large datasets without unbounded recursion

**Benefits:**
- Prevents stack overflow
- Controlled API call volume
- Graceful handling of edge cases

**Implementation:**
```typescript
async function paginate(startBlock, endBlock, depth = 0) {
  if (depth > MAX_DEPTH) {
    // Log remaining blocks and return
    logger.warn(`Depth limit reached: ${endBlock - startBlock} blocks remaining`)
    return []
  }

  const results = await queryRange(startBlock, endBlock)

  if (results.length >= API_LIMIT) {
    // Split and recursively query
    const mid = (startBlock + endBlock) / 2
    return [
      ...await paginate(startBlock, mid, depth + 1),
      ...await paginate(mid + 1, endBlock, depth + 1)
    ]
  }

  return results
}
```

### 5. Dual Indexing Strategy

**Pattern:** Immediate + Delayed requests for gap-free coverage

**Benefits:**
- Captures historical data completely
- No gaps between indexing runs
- Resilient to temporary failures

**Implementation:**
```
Immediate Request: 0 → currentBlock
        ↓
Process starts immediately

Delayed Request: currentBlock + 1 → latest (in 10 minutes)
        ↓
Process after 10 minutes (transaction finality)
```

### 6. Service Locator Pattern

**Pattern:** Centralized configuration and service access

**Benefits:**
- Easy to mock for testing
- Centralized configuration
- Dependency management

**Implementation:**
```typescript
// services/index.ts
export const getIndexingConsumer = () => services.indexingConsumer
export const getBlockExplorer = () => services.blockExplorer
```

## Integration Points

### 1. Coinshift Core Service

**Integration Type:** REST API

**Endpoints Used:**
- `GET /api/v1/accounts/admin` - Fetch registered accounts
- Auth: Bearer token in Authorization header

**Usage:**
- Initial account fetch on startup
- Periodic refresh every 5 minutes
- Real-time cache invalidation on account changes

### 2. Etherscan V2 API

**Integration Type:** REST API

**Endpoints:**
- `GET https://api.etherscan.io/v2/api`
- Query parameters: module, action, address, etc.
- Rate limits: 5 calls/second (free tier)

**Actions Queried:**
- `account.txlist` - Regular transactions
- `account.txlistinternal` - Internal transactions
- `account.tokentx` - ERC20 transfers
- `account.tokennfttx` - ERC721 transfers
- `account.token1155tx` - ERC1155 transfers

### 3. QuickNode Alerts API

**Integration Type:** REST API + Webhooks

**REST Endpoints:**
- `POST /quickalerts/rest/v1/destinations` - Create webhooks
- `POST /quickalerts/rest/v1/notifications` - Create subscriptions
- `GET /quickalerts/rest/v1/notifications` - List subscriptions

**Webhook Endpoint:**
- `POST {WEBHOOK_BASE_URL}/webhooks/quicknode`
- Receives transaction receipts matching filters
- Stored in Cassandra Keyspaces for later retrieval

### 4. AWS Services

**SQS (Queue Service):**
- `EVENT_PROCESSING` - Internal event queue
- `COINSHIFT_CORE` - Results queue for core service

**DynamoDB (NoSQL Database):**
- `quicknode_destinations` - Webhook destination metadata
- `quicknode_notifications` - Subscription metadata

**Cassandra Keyspaces (Wide-Column Store):**
- `webhook_events` - Full transaction receipts
- Used for webhook event storage and retrieval

**RPC Nodes:**
- Per-network RPC endpoints for block number queries

## Scalability Considerations

### Horizontal Scaling

**Current Architecture:**
```
Load Balancer
        ↓
    ┌───┴────┬─────────┐
    ↓        ↓         ↓
  Pod 1    Pod 2     Pod 3
    └───┬────┴─────────┘
        ↓
    SQS Queue (EVENT_PROCESSING)
        ↓
    Shared DynamoDB
    Shared Cassandra
    Shared RPC Nodes
```

**Scaling Strategies:**

1. **Horizontal Scaling of API Layer:**
   - Multiple instances behind load balancer
   - Stateless design allows easy scaling
   - Session shared via SQS/DynamoDB

2. **Queue Consumer Scaling:**
   - Multiple processors consuming EVENT_PROCESSING queue
   - SQS visibility timeout prevents duplicate processing
   - Scale consumers independently

3. **Database Scaling:**
   - DynamoDB: On-demand billing, auto-scaling available
   - Cassandra: Cluster scaling for higher throughput
   - Consider read replicas for popular accounts

### Performance Optimization

**Caching:**
- Account cache: 5-minute TTL (reduces Coinshift Core calls)
- Consider API response caching for repeated queries

**Batch Processing:**
- Process multiple indexing requests together
- Batch SQS message publishing

**Rate Limiting:**
- Respect Etherscan API rate limits (5 req/s)
- Consider upgrading to paid tier for higher limits
- Implement local rate limiting per network

## Error Handling Strategy

### Error Categories

1. **Transient Errors** (HTTP 429, 500, timeouts)
   - Strategy: Exponential backoff + retry
   - Max retries: 3
   - Action: Eventually published to dead-letter queue

2. **Rate Limit Errors** (HTTP 429)
   - Strategy: Respect Retry-After header
   - Pause all requests for that endpoint
   - Implement token bucket for rate limiting

3. **Validation Errors** (HTTP 400)
   - Strategy: Log and fail immediately
   - No retry
   - Notify caller of invalid request

4. **Authentication Errors** (HTTP 401, 403)
   - Strategy: Log and fail immediately
   - Check credentials in config
   - Alert operations team

5. **Account Not Found** (Etherscan returns no data)
   - Strategy: Continue with other accounts
   - Log as info (not all accounts may have transactions)
   - Consider cache as not found

### Error Logging

```typescript
logger.error('Failed to process indexing request', {
  accountAddress: '0x...',
  chainId: 1,
  error: error.message,
  stack: error.stack,
  attempt: 2,
  willRetry: true
})
```

### Dead-Letter Queue (DLQ)

```
SQS Queue (EVENT_PROCESSING)
        ↓
Failed after max retries
        ↓
Move to DLQ
        ↓
Manual review and reprocessing
```

## Deployment Topology

```
┌─────────────────────────────────────────┐
│         AWS Load Balancer               │
│         (Health check every 30s)        │
└──────────────┬──────────────────────────┘
               │
    ┌──────────┼──────────┐
    ↓          ↓          ↓
┌────────┐ ┌────────┐ ┌────────┐
│ Pod 1  │ │ Pod 2  │ │ Pod 3  │
│:3030   │ │:3030   │ │:3030   │
└─┬──────┘ └─┬──────┘ └─┬──────┘
  └──────────┼──────────┘
             ↓
    ┌────────────────────┐
    │  Shared Resources  │
    ├────────────────────┤
    │  SQS Queues        │
    │  DynamoDB          │
    │  Cassandra         │
    │  RPC Nodes         │
    └────────────────────┘
```

---

**Last Updated**: December 2024

For setup instructions, see [SETUP.md](./SETUP.md)

For API documentation, see [API.md](./API.md)
