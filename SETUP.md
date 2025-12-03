# Setup and Installation Guide

Comprehensive guide to set up the Coinshift Indexer service for development and production environments.

## Table of Contents

- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Services Setup](#services-setup)
- [Local Development](#local-development)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)

## Prerequisites

### Required Software

- **Node.js** 18.x or higher
  ```bash
  # Check version
  node --version  # Should be v18.x.x or higher
  npm --version   # Should be 8.x.x or higher
  ```

- **Git** 2.x or higher
  ```bash
  git --version
  ```

- **Docker** (optional, for containerized development)
  ```bash
  docker --version
  ```

### Required External Services

1. **AWS Account** with:
   - IAM user with programmatic access
   - SQS queue permissions
   - DynamoDB table permissions
   - Cassandra Keyspaces permissions

2. **Etherscan API Key**
   - Sign up at https://etherscan.io/apis
   - Get API key from dashboard
   - Free tier: 5 calls/second

3. **QuickNode Account**
   - Sign up at https://quicknode.com/
   - Get API key from dashboard
   - Create plans for webhook notifications

4. **Coinshift Core Service**
   - Base URL accessible from indexer
   - Valid authentication token
   - `/api/v1/accounts/admin` endpoint available

### Network Requirements

- **Outbound HTTPS** allowed to:
  - `api.etherscan.io` (Etherscan)
  - `api.quicknode.com` (QuickNode)
  - Coinshift Core service URL
  - AWS SQS, DynamoDB, Keyspaces endpoints

- **Inbound HTTP** on port 3030 (or configured port)
  - For `/health` checks
  - For `/api/v1/indexing` requests
  - For QuickNode webhook notifications

## Installation

### Step 1: Clone Repository

```bash
git clone https://github.com/srkyaganti/indexer.git
cd indexer
```

### Step 2: Install Dependencies

```bash
npm install
```

This will install all dependencies listed in `package.json`:
- Express.js - HTTP server
- Web3.js - Blockchain interaction
- AWS SDK - Cloud infrastructure
- Pino - Logging
- TypeScript - Type safety
- And others...

### Step 3: Verify Installation

```bash
npm --version
npm list | head -20  # Show first 20 installed packages
```

## Configuration

### Step 1: Create Environment File

```bash
cp .env.example .env
```

### Step 2: Get Required Credentials

#### A. AWS Credentials

1. Go to AWS Console → IAM → Users → Your User
2. Click "Create access key"
3. Save Access Key ID and Secret Access Key

```bash
# Add to .env
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
AWS_REGION=us-east-1
```

#### B. Etherscan API Key

1. Go to https://etherscan.io/apis
2. Create account or login
3. Click "Add" next to "API-KEYs"
4. Name it (e.g., "Coinshift Indexer")
5. Copy API key

```bash
# Add to .env
ETHERSCAN_API_KEY=your_etherscan_api_key_here
```

#### C. QuickNode API Key

1. Go to https://quicknode.com/
2. Create account or login
3. Dashboard → API Keys → Add Key
4. Copy the API key

```bash
# Add to .env
QUICKNODE_API_KEY=your_quicknode_api_key_here
```

#### D. Coinshift Core Credentials

Get from your Coinshift Core deployment:

```bash
# Add to .env
COINSHIFT_CORE_BASE_URL=https://coinshift-core.example.com
COINSHIFT_CORE_AUTH_TOKEN=your_bearer_token
```

### Step 3: Configure RPC Endpoints

Get RPC endpoints for each supported network. You can use:

- **Alchemy** (https://www.alchemy.com/)
- **Infura** (https://infura.io/)
- **QuickNode** (https://quicknode.com/)
- **Public RPC endpoints** (not recommended for production)

```bash
# Add to .env
# Ethereum (Chain 1)
RPC_URL_1=https://eth-mainnet.alchemyapi.io/v2/your-api-key

# Optimism (Chain 10)
RPC_URL_10=https://opt-mainnet.alchemyapi.io/v2/your-api-key

# BNB Smart Chain (Chain 56)
RPC_URL_56=https://bnb-mainnet.alchemyapi.io/v2/your-api-key

# Gnosis (Chain 100)
RPC_URL_100=https://gno-mainnet.alchemyapi.io/v2/your-api-key

# Polygon (Chain 137)
RPC_URL_137=https://polygon-mainnet.alchemyapi.io/v2/your-api-key

# Polygon zkEVM (Chain 1101)
RPC_URL_1101=https://zkevm-mainnet.alchemyapi.io/v2/your-api-key

# Base (Chain 8453)
RPC_URL_8453=https://base-mainnet.alchemyapi.io/v2/your-api-key

# Arbitrum (Chain 42161)
RPC_URL_42161=https://arbitrum-mainnet.alchemyapi.io/v2/your-api-key

# Celo (Chain 42220)
RPC_URL_42220=https://celo-mainnet.alchemyapi.io/v2/your-api-key

# Avalanche (Chain 43114)
RPC_URL_43114=https://avalanche-mainnet.alchemyapi.io/v2/your-api-key
```

### Step 4: Configure AWS Resources

Create or reference existing AWS resources:

#### A. SQS Queues

```bash
# Create queue (via AWS CLI or Console)
aws sqs create-queue --queue-name event-processing
aws sqs create-queue --queue-name coinshift-core-results

# Get queue URLs and add to .env
SQS_EVENT_PROCESSING_URL=https://sqs.us-east-1.amazonaws.com/123456789012/event-processing
SQS_COINSHIFT_CORE_URL=https://sqs.us-east-1.amazonaws.com/123456789012/coinshift-core-results
```

#### B. DynamoDB Tables

```bash
# Create tables (via AWS CLI or Console)

# Table for QuickNode destinations
aws dynamodb create-table \
  --table-name quicknode-destinations \
  --attribute-definitions AttributeName=chainId,AttributeType=N \
  --key-schema AttributeName=chainId,KeyType=HASH \
  --billing-mode PAY_PER_REQUEST

# Table for QuickNode notifications
aws dynamodb create-table \
  --table-name quicknode-notifications \
  --attribute-definitions \
    AttributeName=chainId,AttributeType=N \
    AttributeName=notificationId,AttributeType=S \
  --key-schema \
    AttributeName=chainId,KeyType=HASH \
    AttributeName=notificationId,KeyType=RANGE \
  --billing-mode PAY_PER_REQUEST
```

#### C. Cassandra Keyspaces

Set up AWS Cassandra Keyspaces for webhook event storage:

```bash
# Cassandra connection details
CASSANDRA_CONTACT_POINTS=cassandra.us-east-1.amazonaws.com
CASSANDRA_PORT=9042
CASSANDRA_KEYSPACE=coinshift_indexer
```

Contact your AWS team for Keyspaces setup and credentials.

### Step 5: Configure Application Settings

```bash
# Server Configuration
ENV=development
PORT=3030

# Webhook Base URL (where QuickNode sends notifications)
WEBHOOK_BASE_URL=https://indexer.example.com

# Indexing Configuration
DEPTH_INDEX_STOP_LIMIT=1000

# Logging
LOG_LEVEL=info  # debug, info, warn, error
```

### Complete Environment File Template

```bash
# ========================
# SERVER CONFIGURATION
# ========================
ENV=development
PORT=3030
WEBHOOK_BASE_URL=https://indexer.example.com
LOG_LEVEL=info

# ========================
# API KEYS
# ========================
ETHERSCAN_API_KEY=your_etherscan_key
QUICKNODE_API_KEY=your_quicknode_key

# ========================
# COINSHIFT CORE
# ========================
COINSHIFT_CORE_BASE_URL=https://coinshift-core.example.com
COINSHIFT_CORE_AUTH_TOKEN=your_bearer_token

# ========================
# RPC ENDPOINTS
# ========================
RPC_URL_1=https://eth-mainnet.alchemyapi.io/v2/key
RPC_URL_10=https://opt-mainnet.alchemyapi.io/v2/key
RPC_URL_56=https://bnb-mainnet.alchemyapi.io/v2/key
RPC_URL_100=https://gno-mainnet.alchemyapi.io/v2/key
RPC_URL_137=https://polygon-mainnet.alchemyapi.io/v2/key
RPC_URL_1101=https://zkevm-mainnet.alchemyapi.io/v2/key
RPC_URL_8453=https://base-mainnet.alchemyapi.io/v2/key
RPC_URL_42161=https://arbitrum-mainnet.alchemyapi.io/v2/key
RPC_URL_42220=https://celo-mainnet.alchemyapi.io/v2/key
RPC_URL_43114=https://avalanche-mainnet.alchemyapi.io/v2/key

# ========================
# AWS CONFIGURATION
# ========================
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key

# ========================
# AWS SERVICES
# ========================
SQS_EVENT_PROCESSING_URL=https://sqs.us-east-1.amazonaws.com/123456789012/event-processing
SQS_COINSHIFT_CORE_URL=https://sqs.us-east-1.amazonaws.com/123456789012/coinshift-core
DYNAMODB_REGION=us-east-1

# Cassandra Keyspaces
CASSANDRA_CONTACT_POINTS=cassandra.us-east-1.amazonaws.com
CASSANDRA_PORT=9042
CASSANDRA_KEYSPACE=coinshift_indexer

# ========================
# INDEXING CONFIGURATION
# ========================
DEPTH_INDEX_STOP_LIMIT=1000
```

## Services Setup

### AWS SQS Queues

**Queue: event-processing**
- Purpose: Internal event queue for indexing requests
- Message retention: 4 days (default)
- Visibility timeout: 30 seconds

**Queue: coinshift-core**
- Purpose: Results sent to Coinshift Core service
- Message retention: 14 days
- Dead-letter queue: Recommended

### AWS DynamoDB Tables

**Table: quicknode-destinations**

```
Attributes:
- chainId (Number, Partition Key)
- destinationId (String)
- createdAt (Number)
- updatedAt (Number)
- webhookUrl (String)

TTL: None (keep indefinitely)
```

**Table: quicknode-notifications**

```
Attributes:
- chainId (Number, Partition Key)
- notificationId (String, Sort Key)
- destinationId (String)
- filterExpression (String)
- createdAt (Number)
- updatedAt (Number)

TTL: None (keep indefinitely)
```

### AWS Cassandra Keyspaces

**Table: webhook_events**

```sql
CREATE TABLE IF NOT EXISTS webhook_events (
  chain_id INT,
  tx_hash TEXT,
  block_number INT,
  timestamp INT,
  receipt_data TEXT,
  created_at TIMESTAMP,
  PRIMARY KEY ((chain_id), tx_hash, block_number)
) WITH CLUSTERING ORDER BY (tx_hash DESC, block_number DESC);
```

## Local Development

### Running in Development Mode

```bash
# Start with auto-reload
npm run dev

# Output should show:
# > ts-node --esm --watch src/server.ts
# Server running on http://localhost:3030
```

### Quick Health Check

```bash
curl http://localhost:3030/health
```

Expected response:
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

### Creating a Test Indexing Request

```bash
curl -X POST http://localhost:3030/api/v1/indexing \
  -H "Content-Type: application/json" \
  -d '{
    "accounts": ["0x1234567890123456789012345678901234567890"],
    "chains": [1]
  }'
```

### Monitoring Logs

```bash
# All logs
npm run dev | grep -i error

# Specific service
npm run dev | grep "BlockExplorer"

# JSON structured logs
npm run dev | jq '.service'
```

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Unit Tests

```bash
# Test specific service
npm test -- services/indexing
```

### Integration Tests

```bash
# Test with real AWS services (requires credentials)
npm test -- integration
```

### Code Quality

```bash
# Lint code
npm run lint

# Fix linting issues
npm run lint:fix

# Format code
npm run format

# Check types
npm run type-check
```

## Troubleshooting

### Issue: "ETHERSCAN_API_KEY not found"

**Solution:**
```bash
# Check .env file exists
ls -la .env

# Verify API key is set
grep ETHERSCAN_API_KEY .env

# If empty, add your key
echo "ETHERSCAN_API_KEY=your_key" >> .env
```

### Issue: "AWS credentials not configured"

**Solution:**
```bash
# Method 1: Set environment variables
export AWS_ACCESS_KEY_ID=your_key
export AWS_SECRET_ACCESS_KEY=your_secret
export AWS_REGION=us-east-1

# Method 2: Configure AWS CLI
aws configure

# Method 3: Add to .env file
echo "AWS_ACCESS_KEY_ID=your_key" >> .env
echo "AWS_SECRET_ACCESS_KEY=your_secret" >> .env
```

### Issue: "Cannot connect to SQS queue"

**Solution:**
```bash
# Check queue URL format
echo $SQS_EVENT_PROCESSING_URL
# Should be: https://sqs.REGION.amazonaws.com/ACCOUNT/QUEUE_NAME

# Test connection
aws sqs get-queue-attributes \
  --queue-url $SQS_EVENT_PROCESSING_URL \
  --attribute-names All

# Verify IAM permissions
aws sqs send-message \
  --queue-url $SQS_EVENT_PROCESSING_URL \
  --message-body "test"
```

### Issue: "RPC endpoint not responding"

**Solution:**
```bash
# Test RPC endpoint
curl -X POST $RPC_URL_1 \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","method":"eth_blockNumber","params":[],"id":1}'

# If fails, check:
# 1. Endpoint URL is correct
# 2. API key is valid
# 3. No rate limits exceeded
# 4. Endpoint supports the method
```

### Issue: "Rate limit exceeded on Etherscan"

**Solution:**
```bash
# Check current rate limit status
# The service auto-retries with backoff

# For faster limits:
# 1. Upgrade Etherscan API plan
# 2. Use multiple API keys (round-robin)
# 3. Reduce indexing frequency

# Monitor rate limits in logs
grep "rate-limit" logs/*.log
```

### Issue: "QuickNode webhook not receiving events"

**Solution:**
```bash
# Check webhook URL is publicly accessible
curl https://your-domain.com/health

# Verify in QuickNode dashboard:
# 1. Destination created and active
# 2. Notifications subscribed
# 3. Filter expressions correct

# Check logs for webhook processing
grep "processWebhookItems" logs/*.log

# Manually test webhook endpoint
curl -X POST https://your-domain.com/webhooks/quicknode \
  -H "Content-Type: application/json" \
  -d '{
    "transaction": {
      "hash": "0x...",
      "from": "0x..."
    }
  }'
```

### Issue: "Port 3030 already in use"

**Solution:**
```bash
# Find what's using the port
lsof -i :3030

# Kill the process
kill -9 <PID>

# Or use different port
PORT=3031 npm run dev
```

### Issue: "Cannot find module 'typescript'"

**Solution:**
```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install

# Verify TypeScript is installed
npm list typescript
```

### Issue: "Connection timeout to Cassandra Keyspaces"

**Solution:**
```bash
# Check Keyspaces is running
aws keyspaces describe-keyspaces

# Verify credentials
# Cassandra uses mutual TLS authentication

# Test connection
cqlsh <CASSANDRA_CONTACT_POINTS> -u cassandra -p password

# Check security group allows port 9042
aws ec2 describe-security-groups --group-ids sg-xxxxx
```

## Next Steps

1. **Start the service:** `npm run dev`
2. **Create test indexing requests:** See [API.md](./API.md)
3. **Monitor logs:** `tail -f logs/app.log`
4. **Review architecture:** See [ARCHITECTURE.md](./ARCHITECTURE.md)
5. **Deploy to production:** See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)

## Support

- **Issues:** GitHub Issues
- **Questions:** GitHub Discussions
- **Documentation:** See `/docs` folder

---

**Last Updated**: December 2024
