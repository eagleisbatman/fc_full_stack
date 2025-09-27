# FarmerChat Docker Quickstart Guide

## Prerequisites

- Docker Desktop 4.20+ (includes Docker Compose v2)
- Node.js 20+ (for local development)
- Git
- 8GB RAM minimum
- 10GB free disk space

## Quick Setup (5 minutes)

### 1. Clone and Configure

```bash
# Clone the repository
git clone <repository-url>
cd genai-chat-app

# Copy environment template
cp .env.example .env.local

# Generate secrets
openssl rand -base64 32  # For NEXTAUTH_SECRET
openssl rand -base64 32  # For DB_PASSWORD
openssl rand -base64 32  # For MINIO_ROOT_PASSWORD
```

### 2. Configure Environment Variables

Edit `.env.local`:

```bash
# Database
DATABASE_URL="postgresql://farmer:YOUR_DB_PASSWORD@localhost:5432/farmerchat"
DB_PASSWORD="YOUR_SECURE_PASSWORD"

# MinIO (S3-compatible storage)
MINIO_ROOT_USER="farmerchat"
MINIO_ROOT_PASSWORD="YOUR_SECURE_PASSWORD"
MINIO_ENDPOINT="http://localhost:9000"
MINIO_ACCESS_KEY="farmerchat"
MINIO_SECRET_KEY="YOUR_SECURE_PASSWORD"

# Redis
REDIS_URL="redis://localhost:6379"

# Authentication
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="YOUR_GENERATED_SECRET"
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# AI APIs
OPENAI_API_KEY="sk-..."
GOOGLE_GENERATIVE_AI_API_KEY="..."

# External Services
TOMORROW_IO_API_KEY="..."
NOMINATIM_API_URL="https://nominatim.openstreetmap.org"
```

### 3. Start Docker Services

```bash
# Start all services
docker-compose up -d

# Wait for services to be healthy (about 30 seconds)
docker-compose ps

# Check logs if needed
docker-compose logs -f
```

### 4. Initialize Database

```bash
# Install dependencies
npm install

# Run database migrations
npx prisma migrate dev

# Seed master data
npm run seed

# Verify database
docker-compose exec postgres psql -U farmer -d farmerchat -c "\dt"
```

### 5. Configure MinIO Buckets

```bash
# Access MinIO console
open http://localhost:9001
# Login: farmerchat / YOUR_MINIO_PASSWORD

# Or use CLI
docker-compose exec minio mc alias set local http://localhost:9000 farmerchat YOUR_PASSWORD
docker-compose exec minio mc mb local/farmerchat
docker-compose exec minio mc mb local/public
docker-compose exec minio mc policy set public local/public
```

### 6. Start Development Server

```bash
# Run development server
npm run dev

# Access application
open http://localhost:3000
```

## Docker Compose Services

### Service URLs
- **Application**: http://localhost:3000
- **PostgreSQL**: localhost:5432
- **MinIO API**: http://localhost:9000
- **MinIO Console**: http://localhost:9001
- **Redis**: localhost:6379

### Service Management

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# Restart a specific service
docker-compose restart app

# View logs
docker-compose logs -f [service_name]

# Execute commands in containers
docker-compose exec postgres psql -U farmer -d farmerchat
docker-compose exec redis redis-cli
docker-compose exec app npm run test
```

## Development Workflow

### Local Development with Docker Services

```bash
# 1. Start only infrastructure services
docker-compose up -d postgres redis minio

# 2. Run app locally for hot reload
npm run dev

# 3. Run tests
npm run test
npm run test:e2e  # Uses Chrome MCP tools
```

### Full Docker Development

```bash
# 1. Build and run everything in Docker
docker-compose up --build

# 2. Watch logs
docker-compose logs -f app

# 3. Rebuild after changes
docker-compose build app
docker-compose up -d app
```

## Testing with Chrome MCP Tools

### Setup Chrome Testing

```bash
# Install Chrome DevTools MCP
npm install -D @mcp/chrome-devtools

# Configure test environment
export CHROME_MCP_ENABLED=true
export CHROME_HEADLESS=false  # For debugging
```

### Run E2E Tests

```bash
# Run all E2E tests
npm run test:e2e

# Run specific test suite
npm run test:e2e -- --grep "chat flow"

# Debug mode with Chrome visible
npm run test:e2e:debug
```

### Example Test Using Chrome MCP

```typescript
// tests/e2e/chat.test.ts
import { chromeMCP } from '@/test/utils/chrome-mcp';

describe('Chat Flow', () => {
  it('should send message and receive response', async () => {
    // Navigate to app
    await chromeMCP.navigate_page({ url: 'http://localhost:3000' });

    // Take initial snapshot
    await chromeMCP.take_snapshot();

    // Fill chat input
    await chromeMCP.fill({
      uid: 'chat-input',
      value: 'What crops grow well in monsoon?'
    });

    // Send message
    await chromeMCP.click({ uid: 'send-button' });

    // Wait for response
    await chromeMCP.wait_for({ text: 'monsoon crops' });

    // Verify response
    const snapshot = await chromeMCP.take_snapshot();
    expect(snapshot).toContain('rice');
  });
});
```

## Using Context7 for Documentation

### Setup Context7

```bash
# Install Context7 MCP
npm install -D @mcp/context7

# Configure in your IDE
export CONTEXT7_ENABLED=true
```

### Retrieve Documentation

```typescript
// Get Next.js 15 docs
const docs = await context7.getLibraryDocs({
  context7CompatibleLibraryID: '/vercel/next.js/v15',
  topic: 'app-router'
});

// Get Prisma docs
const prismaDocs = await context7.getLibraryDocs({
  context7CompatibleLibraryID: '/prisma/prisma',
  topic: 'migrations'
});
```

## Database Management

### Migrations

```bash
# Create new migration
npx prisma migrate dev --name add_feature

# Apply migrations
npx prisma migrate deploy

# Reset database
npx prisma migrate reset
```

### Backup & Restore

```bash
# Backup database
docker-compose exec postgres pg_dump -U farmer farmerchat > backup.sql

# Restore database
docker-compose exec -T postgres psql -U farmer farmerchat < backup.sql
```

## MinIO Storage Management

### Upload Files

```bash
# Upload via CLI
docker-compose exec minio mc cp image.jpg local/farmerchat/uploads/

# List files
docker-compose exec minio mc ls local/farmerchat/
```

### Configure Policies

```bash
# Set bucket policy
docker-compose exec minio mc policy set public local/public

# Create user
docker-compose exec minio mc admin user add local appuser apppassword

# Attach policy
docker-compose exec minio mc admin policy attach local readwrite --user appuser
```

## Production Deployment

### Build Production Image

```bash
# Build optimized image
docker build -t farmerchat:latest -f Dockerfile.prod .

# Tag for registry
docker tag farmerchat:latest registry.example.com/farmerchat:latest

# Push to registry
docker push registry.example.com/farmerchat:latest
```

### Deploy with Docker Swarm

```bash
# Initialize swarm
docker swarm init

# Deploy stack
docker stack deploy -c docker-compose.prod.yml farmerchat

# Scale services
docker service scale farmerchat_app=3
```

### Deploy with Kubernetes

```bash
# Apply configurations
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/secrets.yaml
kubectl apply -f k8s/deployments/
kubectl apply -f k8s/services/
kubectl apply -f k8s/ingress.yaml

# Check status
kubectl get all -n farmerchat
```

## Monitoring & Debugging

### Health Checks

```bash
# Check service health
curl http://localhost:3000/api/health
curl http://localhost:9000/minio/health/live
redis-cli ping

# Database health
docker-compose exec postgres pg_isready -U farmer
```

### View Logs

```bash
# Application logs
docker-compose logs -f app --tail=100

# Database queries
docker-compose exec postgres tail -f /var/log/postgresql/postgresql.log

# Redis commands
docker-compose exec redis redis-cli MONITOR
```

### Performance Monitoring

```bash
# Container stats
docker stats

# Database connections
docker-compose exec postgres psql -U farmer -c "SELECT * FROM pg_stat_activity;"

# Redis memory
docker-compose exec redis redis-cli INFO memory
```

## Troubleshooting

### Common Issues

1. **Port conflicts**
   ```bash
   # Check ports
   lsof -i :3000
   lsof -i :5432

   # Change ports in docker-compose.yml
   ```

2. **Permission errors**
   ```bash
   # Fix volume permissions
   docker-compose exec -u root app chown -R node:node /app
   ```

3. **Database connection issues**
   ```bash
   # Verify connection
   docker-compose exec app npx prisma db pull

   # Reset database
   docker-compose down -v
   docker-compose up -d
   ```

4. **MinIO access issues**
   ```bash
   # Reset MinIO
   docker-compose exec minio mc admin config reset local
   docker-compose restart minio
   ```

### Reset Everything

```bash
# Stop and remove everything
docker-compose down -v --remove-orphans

# Clean Docker system
docker system prune -a --volumes

# Start fresh
docker-compose up -d --build
```

## Next Steps

1. Configure Google OAuth in Google Cloud Console
2. Set up API keys for OpenAI and Google Gemini
3. Configure Tomorrow.io weather API
4. Customize master data for your region
5. Set up monitoring with Prometheus/Grafana
6. Configure backup strategies
7. Implement CI/CD pipeline

## Support

- Check logs: `docker-compose logs -f`
- Database issues: `npx prisma studio`
- MinIO console: http://localhost:9001
- Redis CLI: `docker-compose exec redis redis-cli`

---
**Generated**: 2025-09-27
**Version**: 1.0.0