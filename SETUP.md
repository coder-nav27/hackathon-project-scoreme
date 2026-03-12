# Setup & Installation Guide

## Prerequisites

- Node.js 16+ 
- npm or yarn
- Git

## Installation

### 1. Install Dependencies

```bash
npm install
```

This will install all required packages including:
- Express.js (web framework)
- TypeScript (type safety)
- Jest (testing framework)
- AJV (JSON schema validation)
- Winston (logging)
- UUID (unique identifiers)

### 2. Build the Project

```bash
npm run build
```

This compiles TypeScript to JavaScript in the `dist/` directory.

## Running the Platform

### Development Mode

```bash
npm run dev
```

Starts the server with hot-reload on `http://localhost:3000`

### Production Mode

```bash
npm run build
npm start
```

Starts the compiled server on `http://localhost:3000`

## Testing

### Run All Tests

```bash
npm test
```

### Run Tests in Watch Mode

```bash
npm run test:watch
```

### Test Coverage

```bash
npm test -- --coverage
```

## Accessing the Platform

### Web UI

Open browser to: `http://localhost:3000`

Features:
- Submit workflow requests
- Load example data
- Check request status
- View audit logs
- Manage manual review queue

### REST API

Base URL: `http://localhost:3000/api/v1`

Endpoints:
- `POST /process` - Submit workflow request
- `GET /status/{requestId}` - Get request status
- `GET /audit/{requestId}` - Get audit logs
- `GET /manual-review` - Get manual review queue
- `POST /manual-review/{requestId}` - Submit manual decision
- `GET /health` - Health check

### CLI Testing

```bash
bash examples/cli-test.sh
```

Or use curl directly:

```bash
curl -X POST http://localhost:3000/api/v1/process \
  -H "Content-Type: application/json" \
  -d '{
    "workflowName": "loan-application",
    "data": {
      "applicantId": "ABCD1234",
      "amount": 50000,
      "creditScore": 750,
      "income": 100000
    }
  }'
```

## Project Structure

```
workflow-decision-platform/
├── src/
│   ├── api/                 # REST API routes
│   ├── core/                # Core business logic
│   │   ├── config-loader.ts
│   │   ├── schema-validator.ts
│   │   ├── rules-engine.ts
│   │   ├── workflow-engine.ts
│   │   ├── state-manager.ts
│   │   ├── audit-logger.ts
│   │   └── external-service.ts
│   ├── orchestrator/        # Main orchestration
│   ├── types/               # TypeScript interfaces
│   ├── utils/               # Utilities
│   └── index.ts             # Entry point
├── config/
│   ├── workflows/           # Workflow definitions
│   ├── simulation.json      # External service simulation
│   └── platform.json        # Platform config
├── public/                  # Web UI assets
│   ├── index.html
│   ├── app.js
│   └── styles.css
├── tests/                   # Test suites
├── examples/                # Example requests & scripts
├── package.json
├── tsconfig.json
├── jest.config.js
├── README.md
├── ARCHITECTURE.md
└── SETUP.md
```

## Configuration

### Platform Configuration

Edit `config/platform.json` to configure:
- Server port and host
- Storage settings
- Idempotency TTL
- Audit logging
- Retry policies
- Performance tuning

### Workflow Configuration

Add new workflows in `config/workflows/`:

```json
{
  "workflowName": "my-workflow",
  "schema": { ... },
  "rules": [ ... ],
  "stages": { ... },
  "externalDependencies": { ... }
}
```

### Simulation Configuration

Edit `config/simulation.json` to:
- Enable/disable simulation mode
- Configure simulated responses
- Set failure scenarios
- Adjust delays

## Troubleshooting

### Port Already in Use

```bash
# Change port in config/platform.json or use environment variable
PORT=3001 npm start
```

### Module Not Found

```bash
# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

### TypeScript Errors

```bash
# Rebuild TypeScript
npm run build
```

### Tests Failing

```bash
# Ensure server is not running
# Run tests in isolation
npm test -- --testPathPattern=happy-path
```

## Environment Variables

```bash
# Server configuration
PORT=3000
HOST=localhost

# Logging
LOG_LEVEL=info

# Simulation
SIMULATION_ENABLED=true

# Database (for production)
DATABASE_URL=postgresql://user:pass@localhost/db
```

## Performance Tuning

### For Development

```json
{
  "performance": {
    "maxConcurrentRequests": 100,
    "requestTimeout": 30000
  }
}
```

### For Production

```json
{
  "performance": {
    "maxConcurrentRequests": 1000,
    "requestTimeout": 60000,
    "enableMetrics": true
  }
}
```

## Monitoring

### Logs

Logs are written to:
- Console (development)
- `logs/combined.log` (all events)
- `logs/error.log` (errors only)

### Health Check

```bash
curl http://localhost:3000/api/v1/health
```

## Next Steps

1. **Explore Workflows**: Check `config/workflows/` for examples
2. **Run Tests**: `npm test` to verify setup
3. **Try Web UI**: Open `http://localhost:3000` in browser
4. **Read Architecture**: See `ARCHITECTURE.md` for design details
5. **Create Custom Workflow**: Add new workflow in `config/workflows/`

## Production Deployment

Before deploying to production:

1. Replace in-memory storage with PostgreSQL
2. Add authentication (JWT)
3. Enable HTTPS
4. Set up monitoring (Prometheus/Grafana)
5. Configure log aggregation (ELK)
6. Add rate limiting
7. Set up CI/CD pipeline
8. Run security audit
9. Load testing
10. Disaster recovery plan

See `ARCHITECTURE.md` for detailed production checklist.

## Support

For issues or questions:
1. Check logs in `logs/` directory
2. Review `ARCHITECTURE.md` for design decisions
3. Check test files for usage examples
4. Review configuration files for available options

## License

MIT
