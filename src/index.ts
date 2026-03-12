import express from 'express';
import { readFileSync } from 'fs';
import { join } from 'path';
import { WorkflowOrchestrator } from './orchestrator';
import { createRouter } from './api/routes';
import { createLogger } from './utils/logger';

const app = express();
const logger = createLogger();

// Middleware
app.use(express.json());
app.use(express.static(join(__dirname, '../public')));

// CORS middleware
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, X-Idempotency-Key');
  
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  
  next();
});

// Load simulation config
const simulationConfig = JSON.parse(
  readFileSync(join(__dirname, '../config/simulation.json'), 'utf-8')
);

// Initialize orchestrator
const orchestrator = new WorkflowOrchestrator(
  join(__dirname, '../config/workflows'),
  simulationConfig,
  logger
);

// Routes
app.use('/api/v1', createRouter(orchestrator));

// Error handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled error', { error: err.message, stack: err.stack });
  res.status(500).json({ error: 'Internal server error' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  logger.info(`Workflow Decision Platform started on port ${PORT}`);
});

export { app, orchestrator };
