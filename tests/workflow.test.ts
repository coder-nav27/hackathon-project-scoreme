import { WorkflowOrchestrator } from '../src/orchestrator';
import { createLogger } from '../src/utils/logger';
import { readFileSync } from 'fs';
import { join } from 'path';

describe('Workflow Decision Platform Tests', () => {
  let orchestrator: WorkflowOrchestrator;

  beforeAll(() => {
    const logger = createLogger();
    const simulationConfig = JSON.parse(
      readFileSync(join(__dirname, '../config/simulation.json'), 'utf-8')
    );
    orchestrator = new WorkflowOrchestrator(
      join(__dirname, '../config/workflows'),
      simulationConfig,
      logger
    );
  });

  test('Happy Path - Loan Application Approved', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'ABCD1234',
        amount: 50000,
        creditScore: 750,
        income: 100000,
        employmentYears: 5
      }
    };

    const response = await orchestrator.processRequest(request);
    
    expect(response.status).toBe('success');
    expect(response.decision.outcome).toBe('success');
    expect(response.explanation.rulesEvaluated.length).toBeGreaterThan(0);
  });

  test('Invalid Input - Schema Validation Failure', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'INVALID',
        amount: -1000
      }
    };

    await expect(orchestrator.processRequest(request)).rejects.toThrow();
  });

  test('Idempotency - Duplicate Request', async () => {
    const request = {
      workflowName: 'loan-application',
      idempotencyKey: 'test-key-123',
      data: {
        applicantId: 'ABCD1234',
        amount: 50000,
        creditScore: 750,
        income: 100000
      }
    };

    const response1 = await orchestrator.processRequest(request);
    const response2 = await orchestrator.processRequest(request);

    expect(response1.requestId).toBe(response2.requestId);
  });

  test('Manual Review - High Value Loan', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'ABCD1234',
        amount: 600000,
        creditScore: 750,
        income: 200000
      }
    };

    const response = await orchestrator.processRequest(request);
    expect(response.status).toBe('manual-review');
  });

  test('Rejection - Low Credit Score', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'ABCD1234',
        amount: 50000,
        creditScore: 600,
        income: 100000
      }
    };

    const response = await orchestrator.processRequest(request);
    expect(response.status).toBe('rejected');
  });
});
