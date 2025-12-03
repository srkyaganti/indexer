# API Documentation

Complete documentation of Coinshift Indexer REST API endpoints.

## Table of Contents

- [Overview](#overview)
- [Endpoints](#endpoints)
  - [Health Check](#health-check)
  - [Create Indexing Request](#create-indexing-request)
- [Request/Response Format](#requestresponse-format)
- [Error Handling](#error-handling)
- [Rate Limiting](#rate-limiting)
- [Examples](#examples)

## Overview

The Coinshift Indexer exposes a simple, REST-based API for managing blockchain transaction indexing requests. All endpoints return JSON responses and use standard HTTP status codes.

### Base URL

```
http://localhost:3030
```

For production, replace `localhost:3030` with your actual domain and port.

### Authentication

Currently, the API does not require authentication at the HTTP level. However, internal services authenticate with:

- **Coinshift Core Service**: Bearer token via `COINSHIFT_CORE_AUTH_TOKEN`
- **Etherscan API**: API key via `ETHERSCAN_API_KEY`
- **QuickNode API**: API key via `QUICKNODE_API_KEY`

In production deployments, consider adding:
- API key authentication
- IP whitelisting
- Rate limiting per client
- TLS/HTTPS encryption

## Endpoints

### Health Check

**Endpoint:** `GET /health`

**Description:** Health check endpoint for load balancers and monitoring systems.

**Request:**
```bash
curl http://localhost:3030/health
```

**Response (200 OK):**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "uptime": 3600,
  "version": "1.0.0"
}
```

**Status Codes:**
- `200 OK` - Service is healthy
- `503 Service Unavailable` - Service is degraded or down

**Use Cases:**
- Load balancer health checks
- Container orchestration (Docker, Kubernetes)
- Uptime monitoring services
- Alert systems

---

### Create Indexing Request

**Endpoint:** `POST /api/v1/indexing`

**Description:** Create new indexing requests to track blockchain transactions for specified accounts on selected networks.

This endpoint initiates both immediate (historical) and delayed (future) indexing to ensure comprehensive transaction capture.

#### Request

**URL:**
```
POST /api/v1/indexing
```

**Headers:**
```
Content-Type: application/json
```

**Body:**
```json
{
  "accounts": [
    "0x1234567890123456789012345678901234567890",
    "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd"
  ],
  "chains": [1, 10, 137]
}
```

**Parameters:**

| Name | Type | Required | Description |
|------|------|----------|-------------|
| `accounts` | Array<String> | Yes | Array of Ethereum addresses to index (checksummed or lowercase) |
| `chains` | Array<Number> | Yes | Array of chain IDs to index across |

**Supported Chains:**

| Chain ID | Network | Status |
|----------|---------|--------|
| 1 | Ethereum Mainnet | ✅ Supported |
| 10 | Optimism | ✅ Supported |
| 56 | BNB Smart Chain | ✅ Supported |
| 100 | Gnosis Chain | ✅ Supported |
| 137 | Polygon (Matic) | ✅ Supported |
| 1101 | Polygon zkEVM | ✅ Supported |
| 8453 | Base | ✅ Supported |
| 42161 | Arbitrum One | ✅ Supported |
| 42220 | Celo | ✅ Supported |
| 43114 | Avalanche C-Chain | ✅ Supported |

**Validation Rules:**

1. **Accounts:**
   - Each address must be a valid Ethereum address (40 hex chars, 0x prefix)
   - Can be checksummed or all lowercase
   - Cannot be empty array
   - Maximum 100 addresses per request

2. **Chains:**
   - Each chain ID must be from the supported list above
   - Cannot be empty array
   - No duplicates (will be deduplicated)
   - Cannot exceed 10 chains per request

#### Response

**Status Code: 200 OK**

```json
{
  "success": true,
  "timestamp": "2024-01-01T12:00:00.000Z",
  "indexingRequests": [
    {
      "accountAddress": "0x1234567890123456789012345678901234567890",
      "chainId": 1,
      "type": "immediate",
      "requestId": "ir_550e8400-e29b-41d4-a716-446655440000",
      "status": "queued"
    },
    {
      "accountAddress": "0x1234567890123456789012345678901234567890",
      "chainId": 1,
      "type": "delayed",
      "requestId": "ir_550e8400-e29b-41d4-a716-446655440001",
      "status": "queued",
      "delayedUntil": "2024-01-01T12:10:00.000Z"
    },
    {
      "accountAddress": "0x1234567890123456789012345678901234567890",
      "chainId": 10,
      "type": "immediate",
      "requestId": "ir_550e8400-e29b-41d4-a716-446655440002",
      "status": "queued"
    },
    {
      "accountAddress": "0x1234567890123456789012345678901234567890",
      "chainId": 10,
      "type": "delayed",
      "requestId": "ir_550e8400-e29b-41d4-a716-446655440003",
      "status": "queued",
      "delayedUntil": "2024-01-01T12:10:00.000Z"
    },
    {
      "accountAddress": "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
      "chainId": 1,
      "type": "immediate",
      "requestId": "ir_550e8400-e29b-41d4-a716-446655440004",
      "status": "queued"
    },
    {
      "accountAddress": "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
      "chainId": 1,
      "type": "delayed",
      "requestId": "ir_550e8400-e29b-41d4-a716-446655440005",
      "status": "queued",
      "delayedUntil": "2024-01-01T12:10:00.000Z"
    },
    {
      "accountAddress": "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
      "chainId": 10,
      "type": "immediate",
      "requestId": "ir_550e8400-e29b-41d4-a716-446655440006",
      "status": "queued"
    },
    {
      "accountAddress": "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
      "chainId": 10,
      "type": "delayed",
      "requestId": "ir_550e8400-e29b-41d4-a716-446655440007",
      "status": "queued",
      "delayedUntil": "2024-01-01T12:10:00.000Z"
    }
  ],
  "totalRequests": 8,
  "processedAccounts": 2,
  "processedChains": 2
}
```

**Response Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | Boolean | Whether request was successfully created |
| `timestamp` | ISO String | When the request was processed |
| `indexingRequests` | Array | Individual indexing request records |
| `totalRequests` | Number | Total requests created (accounts × chains × 2) |
| `processedAccounts` | Number | Number of unique accounts indexed |
| `processedChains` | Number | Number of unique chains indexed |

**Indexing Request Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `accountAddress` | String | The account being indexed |
| `chainId` | Number | The blockchain network |
| `type` | String | "immediate" or "delayed" |
| `requestId` | UUID | Unique request identifier |
| `status` | String | Current status (queued, processing, completed, failed) |
| `delayedUntil` | ISO String | When delayed request will be processed (delayed type only) |

#### Error Responses

**Status Code: 400 Bad Request**

```json
{
  "success": false,
  "error": "INVALID_REQUEST",
  "message": "Invalid request payload",
  "details": [
    "accounts must be an array",
    "chains must not be empty"
  ],
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

**Status Code: 400 Bad Request** (Invalid Address)

```json
{
  "success": false,
  "error": "INVALID_ADDRESS",
  "message": "Invalid Ethereum address format",
  "details": {
    "address": "0x123",  // Too short
    "index": 0
  },
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

**Status Code: 400 Bad Request** (Unsupported Chain)

```json
{
  "success": false,
  "error": "UNSUPPORTED_CHAIN",
  "message": "One or more chains are not supported",
  "details": {
    "unsupportedChains": [999, 1000],
    "supportedChains": [1, 10, 56, 100, 137, 1101, 8453, 42161, 42220, 43114]
  },
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

**Status Code: 429 Too Many Requests**

```json
{
  "success": false,
  "error": "RATE_LIMIT_EXCEEDED",
  "message": "Too many requests",
  "retryAfter": 60,
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

**Status Code: 500 Internal Server Error**

```json
{
  "success": false,
  "error": "INTERNAL_SERVER_ERROR",
  "message": "An unexpected error occurred",
  "requestId": "req_550e8400-e29b-41d4-a716-446655440000",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

**Error Codes:**

| Code | Status | Description |
|------|--------|-------------|
| `INVALID_REQUEST` | 400 | Request payload format is invalid |
| `INVALID_ADDRESS` | 400 | One or more addresses are invalid |
| `UNSUPPORTED_CHAIN` | 400 | One or more chains are not supported |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests, retry after delay |
| `INTERNAL_SERVER_ERROR` | 500 | Server error, check logs for details |

---

## Request/Response Format

### Content-Type

All endpoints use JSON:

```
Content-Type: application/json
```

### Status Codes

The API uses standard HTTP status codes:

| Code | Meaning |
|------|---------|
| 200 | Success |
| 400 | Bad request (validation error) |
| 429 | Rate limit exceeded |
| 500 | Server error |
| 503 | Service unavailable |

### Timestamps

All timestamps are in ISO 8601 format with timezone information:

```
2024-01-01T12:00:00.000Z
```

---

## Error Handling

### Retry Logic

The service implements automatic retry logic for transient errors:

```
Initial Request
        ↓
Error (429, 500, timeout)
        ↓
Wait 500ms + jitter
        ↓
Retry #1
        ↓
Error
        ↓
Wait 1000ms + jitter
        ↓
Retry #2
        ↓
Error
        ↓
Wait 2000ms + jitter
        ↓
Retry #3
        ↓
Error → Return 500
```

**For client-side retry logic:**

1. **429 (Rate Limited):** Respect `Retry-After` header
2. **500 (Server Error):** Retry with exponential backoff
3. **503 (Service Unavailable):** Retry after delay
4. **400 (Bad Request):** Do NOT retry, fix request

### Error Response Format

All error responses follow this format:

```json
{
  "success": false,
  "error": "ERROR_CODE",
  "message": "Human-readable error message",
  "details": {},
  "requestId": "req_...",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

**Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `success` | Boolean | Always `false` for errors |
| `error` | String | Machine-readable error code |
| `message` | String | Human-readable description |
| `details` | Object | Additional error details |
| `requestId` | String | Unique request identifier for support |
| `timestamp` | String | When error occurred |

---

## Rate Limiting

The API implements rate limiting to prevent abuse:

### Limits

- **Per Second:** 100 requests/second per client
- **Per Minute:** 5,000 requests/minute per client
- **Per Hour:** 100,000 requests/hour per client

### Headers

Rate limit information is provided in response headers:

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 99
X-RateLimit-Reset: 1704110400
X-RateLimit-RetryAfter: 60
```

**Explanation:**

| Header | Value | Meaning |
|--------|-------|---------|
| `X-RateLimit-Limit` | 100 | 100 requests allowed per second |
| `X-RateLimit-Remaining` | 99 | 99 requests remaining in current window |
| `X-RateLimit-Reset` | 1704110400 | Window resets at this Unix timestamp |
| `X-RateLimit-RetryAfter` | 60 | Wait 60 seconds before retrying |

### Handling Rate Limits

When you hit a rate limit (429 response):

```python
import time
import requests

response = requests.post('http://localhost:3030/api/v1/indexing', ...)

if response.status_code == 429:
    retry_after = int(response.headers.get('X-RateLimit-RetryAfter', 60))
    print(f"Rate limited. Waiting {retry_after} seconds...")
    time.sleep(retry_after)
    # Retry request
```

---

## Examples

### Example 1: Basic Indexing Request

Index a single account on Ethereum:

```bash
curl -X POST http://localhost:3030/api/v1/indexing \
  -H "Content-Type: application/json" \
  -d '{
    "accounts": ["0x1234567890123456789012345678901234567890"],
    "chains": [1]
  }'
```

Response:
```json
{
  "success": true,
  "timestamp": "2024-01-01T12:00:00.000Z",
  "indexingRequests": [
    {
      "accountAddress": "0x1234567890123456789012345678901234567890",
      "chainId": 1,
      "type": "immediate",
      "requestId": "ir_550e8400-e29b-41d4-a716-446655440000",
      "status": "queued"
    },
    {
      "accountAddress": "0x1234567890123456789012345678901234567890",
      "chainId": 1,
      "type": "delayed",
      "requestId": "ir_550e8400-e29b-41d4-a716-446655440001",
      "status": "queued",
      "delayedUntil": "2024-01-01T12:10:00.000Z"
    }
  ],
  "totalRequests": 2,
  "processedAccounts": 1,
  "processedChains": 1
}
```

### Example 2: Multi-Chain, Multi-Account Indexing

Index multiple accounts across multiple chains:

```bash
curl -X POST http://localhost:3030/api/v1/indexing \
  -H "Content-Type: application/json" \
  -d '{
    "accounts": [
      "0x1234567890123456789012345678901234567890",
      "0xabcdefabcdefabcdefabcdefabcdefabcdefabcd",
      "0xfeeddeadfeeddeadfeeddeadfeeddeadfeeddeaf"
    ],
    "chains": [1, 10, 137]
  }'
```

Response contains 18 indexing requests (3 accounts × 3 chains × 2 types).

### Example 3: Error Response - Invalid Address

```bash
curl -X POST http://localhost:3030/api/v1/indexing \
  -H "Content-Type: application/json" \
  -d '{
    "accounts": ["invalid-address"],
    "chains": [1]
  }'
```

Response (400):
```json
{
  "success": false,
  "error": "INVALID_ADDRESS",
  "message": "Invalid Ethereum address format",
  "details": {
    "index": 0,
    "reason": "Address must be 42 characters (0x + 40 hex chars)"
  },
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

### Example 4: Checking Health

```bash
curl http://localhost:3030/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "uptime": 3600
}
```

### Example 5: Using curl with Environment Variables

```bash
# Save credentials in environment
export INDEXER_URL="http://localhost:3030"
export ACCOUNT="0x1234567890123456789012345678901234567890"

# Make request
curl -X POST $INDEXER_URL/api/v1/indexing \
  -H "Content-Type: application/json" \
  -d "{
    \"accounts\": [\"$ACCOUNT\"],
    \"chains\": [1, 10, 137]
  }"
```

### Example 6: Using JavaScript/Node.js

```javascript
const axios = require('axios');

async function indexAccounts() {
  try {
    const response = await axios.post('http://localhost:3030/api/v1/indexing', {
      accounts: [
        '0x1234567890123456789012345678901234567890',
        '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd'
      ],
      chains: [1, 10, 137]
    });

    console.log('Indexing started:', response.data);
    console.log('Total requests:', response.data.totalRequests);
    console.log('Request IDs:',
      response.data.indexingRequests.map(r => r.requestId)
    );
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

indexAccounts();
```

### Example 7: Using Python

```python
import requests
import json

def index_accounts():
    url = 'http://localhost:3030/api/v1/indexing'
    payload = {
        'accounts': [
            '0x1234567890123456789012345678901234567890',
            '0xabcdefabcdefabcdefabcdefabcdefabcdefabcd'
        ],
        'chains': [1, 10, 137]
    }

    headers = {'Content-Type': 'application/json'}

    try:
        response = requests.post(url, json=payload, headers=headers)
        response.raise_for_status()

        data = response.json()
        print(f"Success: {data['success']}")
        print(f"Total requests: {data['totalRequests']}")
        print(f"Request IDs: {[r['requestId'] for r in data['indexingRequests']]}")

    except requests.exceptions.RequestException as e:
        print(f"Error: {e}")
        if hasattr(e.response, 'json'):
            print(f"Details: {e.response.json()}")

index_accounts()
```

---

## Monitoring & Observability

### Request Logging

All requests are logged with the following information:

```
{
  "level": "info",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "service": "indexingConsumer",
  "method": "POST",
  "path": "/api/v1/indexing",
  "statusCode": 200,
  "duration": 145,
  "requestId": "req_550e8400-e29b-41d4-a716-446655440000",
  "accounts": 2,
  "chains": 3,
  "totalRequests": 12
}
```

### Metrics to Monitor

- **Requests/sec:** API throughput
- **Error rate:** Percentage of 4xx/5xx responses
- **Response time:** P50, P95, P99 latencies
- **Queue depth:** Pending indexing requests in SQS

---

## API Versioning

The current API version is **v1**. Future versions will be available at:
- `/api/v2/indexing` (when released)

All v1 endpoints are stable and backward compatible.

---

## Support

For API questions or issues:

- Check the [examples](#examples) section
- Review [error codes](#error-responses)
- See [ARCHITECTURE.md](./ARCHITECTURE.md) for system design
- Open an issue on GitHub

---

**Last Updated**: December 2024
