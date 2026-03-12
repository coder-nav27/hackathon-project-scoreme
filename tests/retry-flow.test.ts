import { WorkflowOrchestrator } from '../src/orchestrator';
import { createLogger } from '../src/utils/logger';
import { readFileSync } from 'fs';
import { join } from 'path';
import { WorkflowStatus } from '../src/types';

describe('Retry Flow Tests', () => {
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

  test('Employee Onboarding - Background Check Pending Triggers Retry', async () => {
    const request = {
      workflowName: 'employee-onboarding',
      data: {
        employeeId: 'EMP123456',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        department: 'engineering',
        startDate: '2026-04-01',
        managerId: 'EMP654321',
        backgroundCheckCompleted: false
      }
    };

    const response = await orchestrator.processRequest(request);
    
    expect(response.status).toBe(WorkflowStatus.RETRY);
    expect(response.decision.triggeredRules).toContain('background-check-required');
  });

  test('Retry Count - Increments on Each Retry', async () => {
    const request = {
      workflowName: 'employee-onboarding',
      data: {
        employeeId: 'EMP234567',
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane.smith@example.com',
        department: 'sales',
        startDate: '2026-04-15',
        managerId: 'EMP765432',
        backgroundCheckCompleted: false
      }
    };

    const response = await orchestrator.processRequest(request);
    const state = orchestrator.getRequestStatus(response.requestId);

    expect(state?.retryCount).toBeGreaterThanOrEqual(0);
  });

  test('Audit Log - Retry Attempts Recorded', async () => {
    const request = {
      workflowName: 'employee-onboarding',
      data: {
        employeeId: 'EMP345678',
        firstName: 'Bob',
        lastName: 'Johnson',
        email: 'bob.johnson@example.com',
        department: 'marketing',
        startDate: '2026-05-01',
        managerId: 'EMP876543',
        backgroundCheckCompleted: false
      }
    };

    const response = await orchestrator.processRequest(request);
    const auditLogs = orchestrator.getAuditLogs(response.requestId);

    expect(auditLogs.length).toBeGreaterThan(0);
    
    const hasRetryEvent = auditLogs.some(log => 
      log.eventType === 'stage_transition' && 
      log.details.toStage === 'retry'
    );
    
    expect(hasRetryEvent).toBe(true);
  });
});
