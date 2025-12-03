# Deployment Guide

Comprehensive guide for deploying Coinshift Indexer to production environments.

## Table of Contents

- [Pre-Deployment Checklist](#pre-deployment-checklist)
- [Docker Deployment](#docker-deployment)
- [AWS ECS Deployment](#aws-ecs-deployment)
- [Kubernetes Deployment](#kubernetes-deployment)
- [Monitoring & Observability](#monitoring--observability)
- [Scaling & Performance](#scaling--performance)
- [Disaster Recovery](#disaster-recovery)
- [Rollback Procedures](#rollback-procedures)

## Pre-Deployment Checklist

### Code Readiness

- [ ] All tests passing: `npm test`
- [ ] Code coverage > 80%: `npm run test:coverage`
- [ ] Linting passes: `npm run lint`
- [ ] Type checking passes: `npm run type-check`
- [ ] Build succeeds: `npm run build`
- [ ] No security vulnerabilities: `npm audit`

### Configuration

- [ ] `.env` file configured with production values
- [ ] All required API keys obtained and validated
- [ ] AWS credentials configured
- [ ] RPC endpoints tested and responding
- [ ] Coinshift Core service URL verified
- [ ] SSL/TLS certificates ready

### Infrastructure

- [ ] AWS resources created (SQS, DynamoDB, Cassandra)
- [ ] IAM roles and policies configured
- [ ] Security groups configured
- [ ] Load balancer configured (if applicable)
- [ ] Database backups configured
- [ ] Monitoring dashboards created

### Documentation

- [ ] Deployment runbook completed
- [ ] Rollback plan documented
- [ ] On-call procedures updated
- [ ] Architecture diagram updated

---

## Docker Deployment

### Building Docker Image

#### 1. Create Dockerfile

The repository should include a `Dockerfile`:

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Expose port
EXPOSE 3030

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3030/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Start service
CMD ["npm", "start"]
```

#### 2. Build Image

```bash
# Build image
docker build -t coinshift-indexer:latest .

# Tag for registry
docker tag coinshift-indexer:latest \
  123456789012.dkr.ecr.us-east-1.amazonaws.com/coinshift-indexer:latest

# Push to ECR
aws ecr get-login-password --region us-east-1 | \
  docker login --username AWS --password-stdin \
  123456789012.dkr.ecr.us-east-1.amazonaws.com

docker push 123456789012.dkr.ecr.us-east-1.amazonaws.com/coinshift-indexer:latest
```

### Running Docker Container

#### Local Testing

```bash
# Run container locally
docker run -p 3030:3030 \
  --env-file .env \
  coinshift-indexer:latest

# Test health check
curl http://localhost:3030/health
```

#### Production Deployment

```bash
# Run with resource limits
docker run -d \
  --name coinshift-indexer \
  -p 3030:3030 \
  --memory="512m" \
  --cpus="1" \
  --restart unless-stopped \
  --env-file .env.production \
  coinshift-indexer:latest
```

**Docker Best Practices:**
- Use Alpine base images for smaller size
- Run as non-root user
- Set resource limits
- Use restart policies
- Configure health checks
- Enable logging

---

## AWS ECS Deployment

### 1. Create ECR Repository

```bash
# Create repository
aws ecr create-repository \
  --repository-name coinshift-indexer \
  --region us-east-1

# Get repository URI
REPOSITORY_URI=$(aws ecr describe-repositories \
  --repository-names coinshift-indexer \
  --query 'repositories[0].repositoryUri' \
  --output text)

echo $REPOSITORY_URI
# Output: 123456789012.dkr.ecr.us-east-1.amazonaws.com/coinshift-indexer
```

### 2. Create ECS Cluster

```bash
# Create cluster
aws ecs create-cluster \
  --cluster-name coinshift-production \
  --capacity-providers FARGATE FARGATE_SPOT

# Verify cluster
aws ecs describe-clusters \
  --clusters coinshift-production
```

### 3. Create Task Definition

Create `task-definition.json`:

```json
{
  "family": "coinshift-indexer",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "containerDefinitions": [
    {
      "name": "coinshift-indexer",
      "image": "123456789012.dkr.ecr.us-east-1.amazonaws.com/coinshift-indexer:latest",
      "portMappings": [
        {
          "containerPort": 3030,
          "hostPort": 3030,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "ENV",
          "value": "production"
        },
        {
          "name": "PORT",
          "value": "3030"
        }
      ],
      "secrets": [
        {
          "name": "ETHERSCAN_API_KEY",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789012:secret:coinshift/etherscan-key"
        },
        {
          "name": "QUICKNODE_API_KEY",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789012:secret:coinshift/quicknode-key"
        },
        {
          "name": "COINSHIFT_CORE_AUTH_TOKEN",
          "valueFrom": "arn:aws:secretsmanager:us-east-1:123456789012:secret:coinshift/core-token"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/coinshift-indexer",
          "awslogs-region": "us-east-1",
          "awslogs-stream-prefix": "ecs"
        }
      },
      "healthCheck": {
        "command": ["CMD-SHELL", "curl -f http://localhost:3030/health || exit 1"],
        "interval": 30,
        "timeout": 5,
        "retries": 3,
        "startPeriod": 60
      }
    }
  ],
  "executionRoleArn": "arn:aws:iam::123456789012:role/ecsTaskExecutionRole",
  "taskRoleArn": "arn:aws:iam::123456789012:role/coinshift-indexer-task-role"
}
```

Register task definition:

```bash
aws ecs register-task-definition \
  --cli-input-json file://task-definition.json
```

### 4. Create ECS Service

```bash
# Create service
aws ecs create-service \
  --cluster coinshift-production \
  --service-name coinshift-indexer \
  --task-definition coinshift-indexer \
  --desired-count 3 \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-12345],securityGroups=[sg-12345],assignPublicIp=DISABLED}" \
  --load-balancers targetGroupArn=arn:aws:elasticloadbalancing:...,containerName=coinshift-indexer,containerPort=3030

# Verify service
aws ecs describe-services \
  --cluster coinshift-production \
  --services coinshift-indexer
```

### 5. Configure Auto Scaling

```bash
# Register scalable target
aws application-autoscaling register-scalable-target \
  --service-namespace ecs \
  --resource-id service/coinshift-production/coinshift-indexer \
  --scalable-dimension ecs:service:DesiredCount \
  --min-capacity 2 \
  --max-capacity 10

# Create scaling policy
aws application-autoscaling put-scaling-policy \
  --policy-name coinshift-cpu-scaling \
  --service-namespace ecs \
  --resource-id service/coinshift-production/coinshift-indexer \
  --scalable-dimension ecs:service:DesiredCount \
  --policy-type TargetTrackingScaling \
  --target-tracking-scaling-policy-configuration '{
    "TargetValue": 70.0,
    "PredefinedMetricSpecification": {
      "PredefinedMetricType": "ECSServiceAverageCPUUtilization"
    }
  }'
```

---

## Kubernetes Deployment

### 1. Create Namespace

```bash
kubectl create namespace coinshift
kubectl config set-context --current --namespace=coinshift
```

### 2. Create ConfigMap

```bash
kubectl create configmap coinshift-config \
  --from-literal=ENV=production \
  --from-literal=PORT=3030 \
  --from-literal=LOG_LEVEL=info
```

### 3. Create Secrets

```bash
kubectl create secret generic coinshift-secrets \
  --from-literal=ETHERSCAN_API_KEY=your_key \
  --from-literal=QUICKNODE_API_KEY=your_key \
  --from-literal=COINSHIFT_CORE_AUTH_TOKEN=your_token
```

### 4. Create Deployment

Create `k8s/deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: coinshift-indexer
  namespace: coinshift
  labels:
    app: coinshift-indexer
spec:
  replicas: 3
  selector:
    matchLabels:
      app: coinshift-indexer
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: coinshift-indexer
    spec:
      containers:
      - name: coinshift-indexer
        image: 123456789012.dkr.ecr.us-east-1.amazonaws.com/coinshift-indexer:latest
        imagePullPolicy: Always
        ports:
        - containerPort: 3030
          name: http
        envFrom:
        - configMapRef:
            name: coinshift-config
        - secretRef:
            name: coinshift-secrets
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 3030
          initialDelaySeconds: 30
          periodSeconds: 10
          timeoutSeconds: 5
          failureThreshold: 3
        readinessProbe:
          httpGet:
            path: /health
            port: 3030
          initialDelaySeconds: 10
          periodSeconds: 5
          timeoutSeconds: 3
          failureThreshold: 3
        securityContext:
          runAsNonRoot: true
          runAsUser: 1000
          readOnlyRootFilesystem: true
          allowPrivilegeEscalation: false
```

Deploy:

```bash
kubectl apply -f k8s/deployment.yaml
```

### 5. Create Service

Create `k8s/service.yaml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: coinshift-indexer
  namespace: coinshift
spec:
  type: LoadBalancer
  ports:
  - port: 80
    targetPort: 3030
    protocol: TCP
  selector:
    app: coinshift-indexer
```

Deploy:

```bash
kubectl apply -f k8s/service.yaml
```

### 6. Create HPA (Horizontal Pod Autoscaling)

Create `k8s/hpa.yaml`:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: coinshift-indexer-hpa
  namespace: coinshift
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: coinshift-indexer
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

Deploy:

```bash
kubectl apply -f k8s/hpa.yaml
```

### Kubernetes Operations

```bash
# Check deployment status
kubectl get deployments
kubectl describe deployment coinshift-indexer

# Check pods
kubectl get pods
kubectl logs coinshift-indexer-xxx

# Scale manually
kubectl scale deployment coinshift-indexer --replicas=5

# Rolling update
kubectl set image deployment/coinshift-indexer \
  coinshift-indexer=123456789012.dkr.ecr.us-east-1.amazonaws.com/coinshift-indexer:v2.0.0

# Rollback
kubectl rollout undo deployment/coinshift-indexer
```

---

## Monitoring & Observability

### CloudWatch Monitoring

#### Logs

```bash
# Create log group
aws logs create-log-group --log-group-name /coinshift/indexer

# View logs
aws logs tail /coinshift/indexer --follow

# Query logs
aws logs start-query \
  --log-group-name /coinshift/indexer \
  --start-time $(date -d '1 hour ago' +%s) \
  --end-time $(date +%s) \
  --query-string 'fields @timestamp, @message | stats count() by @message'
```

#### Metrics

```bash
# Create custom metric
aws cloudwatch put-metric-data \
  --namespace Coinshift \
  --metric-name IndexingRequests \
  --value 100
```

#### Alarms

```bash
# Create alarm for errors
aws cloudwatch put-metric-alarm \
  --alarm-name coinshift-error-rate-high \
  --alarm-description "Alert when error rate > 5%" \
  --metric-name ErrorCount \
  --namespace Coinshift \
  --statistic Sum \
  --period 300 \
  --threshold 5 \
  --comparison-operator GreaterThanThreshold \
  --evaluation-periods 1
```

### Application Performance Monitoring (APM)

#### DataDog

```typescript
// src/config/monitoring.ts
import { datadog } from 'dd-trace';

datadog.init({
  service: 'coinshift-indexer',
  env: process.env.ENV,
  version: process.env.VERSION,
  debug: process.env.ENV === 'development'
});
```

#### New Relic

```typescript
// First line of code
require('newrelic');

// Application code follows
```

#### Prometheus Metrics

```bash
# Install Prometheus client
npm install prom-client

# Export metrics
app.get('/metrics', (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(register.metrics());
});
```

### Health Checks & Alerting

**Health Check Endpoint:**

```bash
curl https://indexer.example.com/health

# Response
{
  "status": "healthy",
  "timestamp": "2024-01-01T12:00:00.000Z",
  "uptime": 3600000,
  "checks": {
    "database": "ok",
    "sqs": "ok",
    "rpc": "ok"
  }
}
```

**Alert Thresholds:**

| Metric | Threshold | Action |
|--------|-----------|--------|
| Error rate | > 5% | Page on-call |
| Response time P99 | > 5s | Warning |
| Queue depth | > 10,000 | Scale up |
| API failures | > 10/min | Page on-call |
| CPU usage | > 80% | Scale up |
| Memory usage | > 85% | Alert |

---

## Scaling & Performance

### Horizontal Scaling

**Add more instances:**

```bash
# ECS
aws ecs update-service \
  --cluster coinshift-production \
  --service coinshift-indexer \
  --desired-count 5

# Kubernetes
kubectl scale deployment coinshift-indexer --replicas=5
```

### Database Scaling

**DynamoDB:**
```bash
# Increase provisioned capacity
aws dynamodb update-table \
  --table-name quicknode-destinations \
  --billing-mode PROVISIONED \
  --provisioned-throughput ReadCapacityUnits=100,WriteCapacityUnits=100
```

**Cassandra:**
```bash
# Scale cluster in AWS Console or CLI
# Add more nodes for higher throughput
```

### Performance Tuning

**Node.js Optimization:**
```bash
# Increase worker threads
NODE_OPTIONS="--max-old-space-size=2048" npm start
```

**Connection Pooling:**
```typescript
// Increase connection pool sizes
SQS_BATCH_SIZE=10
CASSANDRA_CONNECTION_POOL_SIZE=100
```

---

## Disaster Recovery

### Backup Strategy

```bash
# Backup DynamoDB daily
aws dynamodb create-backup \
  --table-name quicknode-destinations \
  --backup-name quicknode-destinations-backup-$(date +%Y%m%d)

# Export to S3 for long-term storage
aws dynamodb export-table-to-point-in-time \
  --table-arn arn:aws:dynamodb:us-east-1:123456789012:table/quicknode-destinations \
  --s3-bucket coinshift-backups \
  --s3-prefix dynamodb-backups
```

### Restore Procedure

```bash
# Restore DynamoDB from backup
aws dynamodb restore-table-from-backup \
  --target-table-name quicknode-destinations-restored \
  --backup-arn arn:aws:dynamodb:us-east-1:123456789012:table/quicknode-destinations/backup/...

# Verify data integrity
aws dynamodb scan --table-name quicknode-destinations-restored --count
```

### RTO/RPO

**Recovery Time Objective (RTO):** 15 minutes
**Recovery Point Objective (RPO):** 5 minutes

### Disaster Scenarios

#### Scenario 1: Single Instance Failure

**Impact:** Minimal (load balancer reroutes)
**Recovery:** Automatic with container restart

#### Scenario 2: Region Outage

**Impact:** Complete service failure
**Recovery:** 15 minutes (failover to backup region)

```bash
# Deploy to backup region
export AWS_REGION=us-west-2
./deploy.sh production
```

#### Scenario 3: Database Corruption

**Impact:** Data loss
**Recovery:** 5 minutes (restore from backup)

```bash
# Restore from latest backup
aws dynamodb restore-table-from-backup ...
```

---

## Rollback Procedures

### Docker/ECS Rollback

```bash
# List previous task definitions
aws ecs list-task-definitions --family-prefix coinshift-indexer

# Get previous version
PREVIOUS_TASK=$(aws ecs list-task-definitions \
  --family-prefix coinshift-indexer \
  --sort DESC \
  --query taskDefinitionArns[1] \
  --output text)

# Rollback service
aws ecs update-service \
  --cluster coinshift-production \
  --service coinshift-indexer \
  --task-definition $PREVIOUS_TASK
```

### Kubernetes Rollback

```bash
# Check rollout history
kubectl rollout history deployment/coinshift-indexer

# Rollback to previous version
kubectl rollout undo deployment/coinshift-indexer

# Rollback to specific revision
kubectl rollout undo deployment/coinshift-indexer --to-revision=5
```

### Manual Rollback

If automated rollback fails:

```bash
# 1. Get previous version
git log --oneline | head -5

# 2. Checkout previous version
git checkout <commit-hash>

# 3. Rebuild and deploy
npm run build
docker build -t coinshift-indexer:rollback .
# Deploy rollback image
```

---

## Deployment Checklist

### Pre-Deployment

- [ ] Code reviewed and approved
- [ ] Tests passing (100% coverage of changes)
- [ ] Build succeeds without warnings
- [ ] Security scan completed
- [ ] Performance benchmarks run
- [ ] Database migrations tested
- [ ] Deployment plan documented

### Deployment

- [ ] Create deployment ticket
- [ ] Notify stakeholders
- [ ] Deploy to staging first
- [ ] Run smoke tests on staging
- [ ] Get approval for production
- [ ] Deploy to production during maintenance window
- [ ] Monitor error rates
- [ ] Verify all health checks pass

### Post-Deployment

- [ ] Monitor error rates (< 0.5%)
- [ ] Monitor response times (P99 < 5s)
- [ ] Check all components responding
- [ ] Verify data consistency
- [ ] Update deployment log
- [ ] Notify stakeholders of success
- [ ] Conduct post-deployment review

---

## Support & Troubleshooting

**Deployment Issues:**
- Check logs: `kubectl logs`, `aws logs tail`
- Check metrics: CloudWatch dashboards
- Check health: `curl /health`

**Common Issues:**
- Container won't start: Check logs, validate env vars
- High error rate: Check Etherscan/QuickNode APIs
- Slow queries: Check database performance
- Memory issues: Increase container limits

---

## Related Documentation

- [SETUP.md](../SETUP.md) - Local setup
- [CONFIG.md](./CONFIG.md) - Configuration reference
- [ARCHITECTURE.md](../ARCHITECTURE.md) - System design

---

**Last Updated**: December 2024

**Next Step**: Start monitoring and set up alerting once deployed!
