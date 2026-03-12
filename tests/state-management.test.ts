import { WorkflowOrchestrator } from '../src/orchestrator';
import { createLogger } from '../src/utils/logger';
import { readFileSync } from 'fs';
import { join } from 'path';

describe('State Management Tests', () => {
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

  test('State Creation - Initial State', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'ABCD1234',
        amount: 50000,
        creditScore: 750,
        income: 100000
      }
    };

    const response = await orchestrator.processRequest(request);
    const state = orchestrator.getRequestStatus(response.requestId);

    expect(state).toBeDefined();
    expect(state?.requestId).toBe(response.requestId);
    expect(state?.workflowName).toBe('loan-application');
    expect(state?.createdAt).toBeDefined();
    expect(state?.updatedAt).toBeDefined();
  });

  test('State History - Change Tracking', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'WXYZ5678',
        amount: 45000,
        creditScore: 720,
        income: 95000
      }
    };

    const response = await orchestrator.processRequest(request);
    const state = orchestrator.getRequestStatus(response.requestId);

    expect(state?.history).toBeDefined();
    expect(state?.history.length).toBeGreaterThan(0);
    
    state?.history.forEach(change => {
      expect(change.timestamp).toBeDefined();
      expect(change.fromStage).toBeDefined();
      expect(change.toStage).toBeDefined();
      expect(change.fromStatus).toBeDefined();
      expect(change.toStatus).toBeDefined();
      expect(change.reason).toBeDefined();
      expect(change.triggeredBy).toBeDefined();
    });
  });

  test('State Retrieval - Get by Request ID', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'EFGH9012',
        amount: 55000,
        creditScore: 740,
        income: 105000
      }
    };

    const response = await orchestrator.processRequest(request);
    const state = orchestrator.getRequestStatus(response.requestId);

    expect(state).toBeDefined();
    expect(state?.requestId).toBe(response.requestId);
  });

  test('State Not Found - Invalid Request ID', () => {
    const state = orchestrator.getRequestStatus('invalid-request-id');
    expect(state).toBeUndefined();
  });

  test('State Data Persistence - Original Data Preserved', async () => {
    const originalData = {
      applicantId: 'IJKL3456',
      amount: 65000,
      creditScore: 760,
      income: 115000,
      employmentYears: 7
    };

    const request = {
      workflowName: 'loan-application',
      data: originalData
    };

    const response = await orchestrator.processRequest(request);
    const state = orchestrator.getRequestStatus(response.requestId);

    expect(state?.data).toEqual(originalData);
  });
});
