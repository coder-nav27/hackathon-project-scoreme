import { WorkflowOrchestrator } from '../src/orchestrator';
import { createLogger } from '../src/utils/logger';
import { readFileSync } from 'fs';
import { join } from 'path';
import { WorkflowStatus } from '../src/types';

describe('Happy Path Tests', () => {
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

  test('Loan Application - Approved with Good Credit', async () => {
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
    
    expect(response.status).toBe(WorkflowStatus.SUCCESS);
    expect(response.decision.outcome).toBe('success');
    expect(response.explanation.rulesEvaluated.length).toBeGreaterThan(0);
    expect(response.explanation.stageTransitions).toContain('initial');
    expect(response.requestId).toBeDefined();
  });

  test('Claim Processing - Auto-Approved Small Claim', async () => {
    const request = {
      workflowName: 'claim-processing',
      data: {
        claimId: 'CLM-1234567890',
        policyNumber: 'POL-12345678',
        claimAmount: 3000,
        claimType: 'auto',
        incidentDate: '2026-03-01',
        description: 'Minor vehicle damage'
      }
    };

    const response = await orchestrator.processRequest(request);
    
    expect(response.status).toBe(WorkflowStatus.SUCCESS);
    expect(response.explanation.externalCallsMade).toContain('policy-verification');
  });

  test('Employee Onboarding - Successful Onboarding', async () => {
    const request = {
      workflowName: 'employee-onboarding',
      data: {
        employeeId: 'EMP123456',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        department: 'engineering',
        startDate: '2026-04-01',
        position: 'Software Engineer',
        managerId: 'EMP654321',
        backgroundCheckCompleted: true
      }
    };

    const response = await orchestrator.processRequest(request);
    
    expect(response.status).toBe(WorkflowStatus.SUCCESS);
    expect(response.decision.triggeredRules).toBeDefined();
  });
});
