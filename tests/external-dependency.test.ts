import { ExternalServiceSimulator } from '../src/core/external-service';
import { createLogger } from '../src/utils/logger';
import { readFileSync } from 'fs';
import { join } from 'path';

describe('External Dependency Tests', () => {
  let externalService: ExternalServiceSimulator;
  let simulationConfig: any;

  beforeAll(() => {
    const logger = createLogger();
    simulationConfig = JSON.parse(
      readFileSync(join(__dirname, '../config/simulation.json'), 'utf-8')
    );
    externalService = new ExternalServiceSimulator(simulationConfig, logger);
  });

  test('Simulated Call - Credit Bureau Success', async () => {
    const config = {
      name: 'Credit Bureau',
      endpoint: 'https://api.creditbureau.example.com',
      timeout: 5000,
      retryPolicy: {
        maxAttempts: 3,
        backoffMultiplier: 2,
        initialDelay: 1000
      },
      onFailure: 'retry'
    };

    const response = await externalService.call('credit-bureau', config);
    
    expect(response.status).toBe('success');
    expect(response.data).toBeDefined();
  });

  test('Simulated Call - Policy Verification', async () => {
    const config = {
      name: 'Policy Verification',
      endpoint: 'https://api.policy.example.com',
      timeout: 3000,
      retryPolicy: {
        maxAttempts: 3,
        backoffMultiplier: 1.5,
        initialDelay: 500
      },
      onFailure: 'retry'
    };

    const response = await externalService.call('policy-verification', config);
    
    expect(response.status).toBe('success');
    expect(response.data.status).toBe('active');
  });

  test('Retry Logic - Success After Retry', async () => {
    const config = {
      name: 'Test Service',
      endpoint: 'https://api.test.example.com',
      timeout: 5000,
      retryPolicy: {
        maxAttempts: 3,
        backoffMultiplier: 2,
        initialDelay: 100
      },
      onFailure: 'retry'
    };

    const response = await externalService.callWithRetry('credit-bureau', config);
    expect(response).toBeDefined();
  });

  test('Simulation Mode - Enabled', () => {
    expect(simulationConfig.simulationMode).toBe(true);
  });
});
