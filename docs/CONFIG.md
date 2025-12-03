# Configuration Reference

Complete reference for all environment variables and configuration options.

## Environment Variables

### Server Configuration

#### `ENV`
**Type:** String
**Required:** Yes
**Default:** `development`
**Values:** `development`, `staging`, `production`

Sets the deployment environment. Affects logging level, error handling, and security settings.

```bash
ENV=production
```

#### `PORT`
**Type:** Number
**Required:** No
**Default:** `3030`

HTTP server port. Use 80 for HTTP or 443 for HTTPS in production (requires reverse proxy).

```bash
PORT=3030
```

#### `WEBHOOK_BASE_URL`
**Type:** String (URL)
**Required:** Yes

Public URL where QuickNode sends webhook notifications. Must be publicly accessible.

```bash
WEBHOOK_BASE_URL=https://indexer.example.com
```

**Notes:**
- Must be HTTPS in production
- No trailing slash
- Must be accessible from QuickNode servers
- Should have health check at `{URL}/health`

#### `LOG_LEVEL`
**Type:** String
**Required:** No
**Default:** `info` (production), `debug` (development)
**Values:** `debug`, `info`, `warn`, `error`

Controls logging verbosity.

```bash
LOG_LEVEL=debug
```

---

### API Keys and Credentials

#### `ETHERSCAN_API_KEY`
**Type:** String
**Required:** Yes

Etherscan API key for fetching blockchain transactions.

```bash
ETHERSCAN_API_KEY=your_api_key_here
```

**Obtaining:**
1. Visit https://etherscan.io/apis
2. Sign up or log in
3. Create new API key
4. Copy the key

**Rate Limits:**
- Free tier: 5 calls/second
- Paid tier: Up to 100 calls/second

#### `QUICKNODE_API_KEY`
**Type:** String
**Required:** Yes

QuickNode API key for managing webhooks and alerts.

```bash
QUICKNODE_API_KEY=your_api_key_here
```

**Obtaining:**
1. Visit https://quicknode.com/
2. Sign up or log in
3. Go to API Keys
4. Create new key
5. Copy the key

#### `COINSHIFT_CORE_AUTH_TOKEN`
**Type:** String
**Required:** Yes

Bearer token for authenticating with Coinshift Core service.

```bash
COINSHIFT_CORE_AUTH_TOKEN=your_bearer_token
```

Used in Authorization header:
```
Authorization: Bearer {COINSHIFT_CORE_AUTH_TOKEN}
```

---

### Coinshift Core Service

#### `COINSHIFT_CORE_BASE_URL`
**Type:** String (URL)
**Required:** Yes

Base URL of the Coinshift Core service.

```bash
COINSHIFT_CORE_BASE_URL=https://core.coinshift.io
```

**Used for:**
- Fetching registered accounts: `GET /api/v1/accounts/admin`
- Account cache refresh

---

### RPC Endpoints

RPC endpoints for blockchain interaction. One required per supported chain.

#### Format

```bash
RPC_URL_{CHAIN_ID}=https://rpc-provider.com/v1/api-key
```

#### Supported Chains

| Chain ID | Network | Example |
|----------|---------|---------|
| 1 | Ethereum Mainnet | `RPC_URL_1=...` |
| 10 | Optimism | `RPC_URL_10=...` |
| 56 | BNB Smart Chain | `RPC_URL_56=...` |
| 100 | Gnosis Chain | `RPC_URL_100=...` |
| 137 | Polygon | `RPC_URL_137=...` |
| 1101 | Polygon zkEVM | `RPC_URL_1101=...` |
| 8453 | Base | `RPC_URL_8453=...` |
| 42161 | Arbitrum One | `RPC_URL_42161=...` |
| 42220 | Celo | `RPC_URL_42220=...` |
| 43114 | Avalanche C-Chain | `RPC_URL_43114=...` |

#### Example Configuration

```bash
# Ethereum
RPC_URL_1=https://eth-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Optimism
RPC_URL_10=https://opt-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# BNB Smart Chain
RPC_URL_56=https://bnb-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Gnosis
RPC_URL_100=https://gno-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Polygon
RPC_URL_137=https://polygon-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Polygon zkEVM
RPC_URL_1101=https://zkevm-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Base
RPC_URL_8453=https://base-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Arbitrum
RPC_URL_42161=https://arbitrum-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Celo
RPC_URL_42220=https://celo-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Avalanche
RPC_URL_43114=https://avalanche-mainnet.alchemyapi.io/v2/YOUR_API_KEY
```

**Providers:**
- **Alchemy** (https://www.alchemy.com/) - Recommended
- **Infura** (https://infura.io/)
- **QuickNode** (https://quicknode.com/)
- **Public RPCs** - Not recommended for production

---

### AWS Configuration

#### `AWS_REGION`
**Type:** String
**Required:** Yes
**Default:** `us-east-1`

AWS region for all resources.

```bash
AWS_REGION=us-east-1
```

**Valid regions:** `us-east-1`, `eu-west-1`, `ap-northeast-1`, etc.

#### `AWS_ACCESS_KEY_ID`
**Type:** String
**Required:** Yes

IAM user access key.

```bash
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
```

#### `AWS_SECRET_ACCESS_KEY`
**Type:** String
**Required:** Yes

IAM user secret key. Keep this secret!

```bash
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
```

#### `DYNAMODB_REGION`
**Type:** String
**Required:** No
**Default:** Value of `AWS_REGION`

AWS region for DynamoDB (can differ from main region).

```bash
DYNAMODB_REGION=us-east-1
```

---

### AWS SQS Queues

#### `SQS_EVENT_PROCESSING_URL`
**Type:** String (URL)
**Required:** Yes

SQS queue URL for internal event processing.

```bash
SQS_EVENT_PROCESSING_URL=https://sqs.us-east-1.amazonaws.com/123456789012/event-processing
```

**Queue Settings:**
- Message retention: 4 days
- Visibility timeout: 30 seconds
- Dead-letter queue: Recommended

#### `SQS_COINSHIFT_CORE_URL`
**Type:** String (URL)
**Required:** Yes

SQS queue URL for sending results to Coinshift Core service.

```bash
SQS_COINSHIFT_CORE_URL=https://sqs.us-east-1.amazonaws.com/123456789012/coinshift-core
```

**Queue Settings:**
- Message retention: 14 days
- Visibility timeout: 60 seconds
- Dead-letter queue: Recommended

---

### AWS Cassandra Keyspaces

#### `CASSANDRA_CONTACT_POINTS`
**Type:** String (Hostname)
**Required:** Yes

Cassandra Keyspaces cluster endpoint.

```bash
CASSANDRA_CONTACT_POINTS=cassandra.us-east-1.amazonaws.com
```

#### `CASSANDRA_PORT`
**Type:** Number
**Required:** No
**Default:** `9042`

Cassandra port (AWS uses 9042).

```bash
CASSANDRA_PORT=9042
```

#### `CASSANDRA_KEYSPACE`
**Type:** String
**Required:** Yes

Cassandra keyspace name.

```bash
CASSANDRA_KEYSPACE=coinshift_indexer
```

---

### Indexing Configuration

#### `DEPTH_INDEX_STOP_LIMIT`
**Type:** Number
**Required:** No
**Default:** `1000`

Maximum pagination depth for bulk indexing. Prevents unbounded recursion.

```bash
DEPTH_INDEX_STOP_LIMIT=1000
```

**Impact:**
- Higher values: More API calls, better coverage
- Lower values: Fewer API calls, may miss some transactions
- Typical range: 500-2000

---

## Complete .env.example File

```bash
# =====================================
# SERVER CONFIGURATION
# =====================================
ENV=production
PORT=3030
WEBHOOK_BASE_URL=https://indexer.example.com
LOG_LEVEL=info

# =====================================
# API KEYS & CREDENTIALS
# =====================================
ETHERSCAN_API_KEY=your_etherscan_key_here
QUICKNODE_API_KEY=your_quicknode_key_here
COINSHIFT_CORE_AUTH_TOKEN=your_bearer_token_here

# =====================================
# COINSHIFT CORE SERVICE
# =====================================
COINSHIFT_CORE_BASE_URL=https://core.coinshift.io

# =====================================
# RPC ENDPOINTS
# =====================================
# Ethereum (Chain 1)
RPC_URL_1=https://eth-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Optimism (Chain 10)
RPC_URL_10=https://opt-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# BNB Smart Chain (Chain 56)
RPC_URL_56=https://bnb-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Gnosis (Chain 100)
RPC_URL_100=https://gno-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Polygon (Chain 137)
RPC_URL_137=https://polygon-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Polygon zkEVM (Chain 1101)
RPC_URL_1101=https://zkevm-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Base (Chain 8453)
RPC_URL_8453=https://base-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Arbitrum (Chain 42161)
RPC_URL_42161=https://arbitrum-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Celo (Chain 42220)
RPC_URL_42220=https://celo-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# Avalanche (Chain 43114)
RPC_URL_43114=https://avalanche-mainnet.alchemyapi.io/v2/YOUR_API_KEY

# =====================================
# AWS CONFIGURATION
# =====================================
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key_id
AWS_SECRET_ACCESS_KEY=your_secret_access_key
DYNAMODB_REGION=us-east-1

# =====================================
# AWS SQS QUEUES
# =====================================
SQS_EVENT_PROCESSING_URL=https://sqs.us-east-1.amazonaws.com/123456789012/event-processing
SQS_COINSHIFT_CORE_URL=https://sqs.us-east-1.amazonaws.com/123456789012/coinshift-core

# =====================================
# AWS CASSANDRA KEYSPACES
# =====================================
CASSANDRA_CONTACT_POINTS=cassandra.us-east-1.amazonaws.com
CASSANDRA_PORT=9042
CASSANDRA_KEYSPACE=coinshift_indexer

# =====================================
# INDEXING CONFIGURATION
# =====================================
DEPTH_INDEX_STOP_LIMIT=1000
```

---

## Configuration by Environment

### Development

```bash
ENV=development
LOG_LEVEL=debug
PORT=3030

# Use localhost or internal services
WEBHOOK_BASE_URL=http://localhost:3030

# Use local AWS emulator or dev account
AWS_REGION=local  # or us-east-1 with test credentials

# Can use public RPC endpoints for testing
RPC_URL_1=https://eth.public-rpc.com
```

### Staging

```bash
ENV=staging
LOG_LEVEL=info
PORT=3030

# Use staging domain
WEBHOOK_BASE_URL=https://indexer-staging.example.com

# Use staging AWS account
AWS_REGION=us-east-1

# Use production RPC endpoints
RPC_URL_1=https://eth-mainnet.alchemyapi.io/v2/{KEY}
```

### Production

```bash
ENV=production
LOG_LEVEL=warn  # Reduce verbosity
PORT=3030

# Use production domain
WEBHOOK_BASE_URL=https://indexer.example.com

# Use production AWS account
AWS_REGION=us-east-1

# Use production RPC endpoints with highest tier
RPC_URL_1=https://eth-mainnet.alchemyapi.io/v2/{PROD_KEY}

# Additional security
# - Enable TLS/HTTPS
# - Enable API authentication
# - Add WAF rules
# - Enable DDoS protection
```

---

## Configuration Validation

The service validates configuration on startup:

```typescript
// src/config/index.ts validates:
- All required env vars are present
- Port is valid number
- URLs are well-formed
- API keys are non-empty
- RPC endpoints are accessible
```

**Validation Errors:**
```
Error: ETHERSCAN_API_KEY is required but not set
Error: Invalid RPC_URL_1: malformed URL
Error: PORT must be a number between 1 and 65535
```

---

## Dynamic Configuration

### Account Cache TTL

Accounts are cached for **5 minutes**. Modify in `src/services/common/accountService.ts`:

```typescript
const CACHE_TTL = 5 * 60 * 1000;  // 5 minutes
```

### Retry Configuration

Retry logic configured in `src/utils/httpClient.ts`:

```typescript
const MAX_RETRIES = 3;
const BASE_DELAY = 500;  // milliseconds
const MAX_DELAY = 32000; // milliseconds
```

### Rate Limiting

Rate limits configured in `src/config/rateLimit.ts`:

```typescript
const RATE_LIMITS = {
  perSecond: 100,
  perMinute: 5000,
  perHour: 100000
};
```

---

## Troubleshooting Configuration

### Missing Environment Variable

**Error:** `Error: Required environment variable X is not set`

**Solution:**
```bash
# Add to .env file
echo "VARIABLE_NAME=value" >> .env

# Or export directly
export VARIABLE_NAME=value
```

### Invalid Configuration Value

**Error:** `Error: Invalid PORT: must be a number`

**Solution:**
```bash
# Verify value in .env
grep PORT .env

# PORT must be a number
PORT=3030  # Correct
PORT=abc   # Wrong
```

### Service Not Connecting

**Error:** `Error: Cannot connect to AWS SQS`

**Solution:**
```bash
# Verify AWS credentials
aws sts get-caller-identity

# Verify queue URLs are correct
echo $SQS_EVENT_PROCESSING_URL

# Test connection
aws sqs get-queue-attributes --queue-url $SQS_EVENT_PROCESSING_URL
```

---

## Best Practices

1. **Use .env file for secrets** - Don't hardcode credentials
2. **Keep secrets secure** - Use AWS Secrets Manager in production
3. **Rotate keys regularly** - Update API keys quarterly
4. **Use strong authentication** - Enable MFA on AWS account
5. **Monitor rate limits** - Upgrade Etherscan tier if hitting limits
6. **Validate configuration** - Run health check after deployment
7. **Document changes** - Update config when adding new features

---

## Related Documentation

- [SETUP.md](../SETUP.md) - Installation guide
- [DEPLOYMENT.md](./DEPLOYMENT.md) - Production deployment
- [API.md](../API.md) - API endpoints

---

**Last Updated**: December 2024
