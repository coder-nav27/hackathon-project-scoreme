import { WorkflowOrchestrator } from '../src/orchestrator';
import { createLogger } from '../src/utils/logger';
import { readFileSync } from 'fs';
import { join } from 'path';

describe('Idempotency Tests', () => {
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

  test('Duplicate Request - Same Idempotency Key Returns Same Result', async () => {
    const request = {
      workflowName: 'loan-application',
      idempotencyKey: 'test-key-duplicate-1',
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
    expect(response1.status).toBe(response2.status);
    expect(response1.decision.outcome).toBe(response2.decision.outcome);
  });

  test('Duplicate Request - Audit Log Records Duplicate Attempt', async () => {
    const request = {
      workflowName: 'loan-application',
      idempotencyKey: 'test-key-duplicate-2',
      data: {
        applicantId: 'WXYZ5678',
        amount: 30000,
        creditScore: 700,
        income: 80000
      }
    };

    const response1 = await orchestrator.processRequest(request);
    await orchestrator.processRequest(request);

    const auditLogs = orchestrator.getAuditLogs(response1.requestId);
    const duplicateLog = auditLogs.find(log => log.eventType === 'duplicate_request');
    
    expect(duplicateLog).toBeDefined();
    expect(duplicateLog?.details.idempotencyKey).toBe('test-key-duplicate-2');
  });

  test('Different Idempotency Keys - Create Separate Requests', async () => {
    const baseData = {
      applicantId: 'EFGH9012',
      amount: 40000,
      creditScore: 720,
      income: 90000
    };

    const request1 = {
      workflowName: 'loan-application',
      idempotencyKey: 'unique-key-1',
      data: baseData
    };

    const request2 = {
      workflowName: 'loan-application',
      idempotencyKey: 'unique-key-2',
      data: baseData
    };

    const response1 = await orchestrator.processRequest(request1);
    const response2 = await orchestrator.processRequest(request2);

    expect(response1.requestId).not.toBe(response2.requestId);
  });

  test('No Idempotency Key - Always Create New Request', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'IJKL3456',
        amount: 25000,
        creditScore: 680,
        income: 70000
      }
    };

    const response1 = await orchestrator.processRequest(request);
    const response2 = await orchestrator.processRequest(request);

    expect(response1.requestId).not.toBe(response2.requestId);
  });
});
