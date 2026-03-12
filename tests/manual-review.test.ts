import { WorkflowOrchestrator } from '../src/orchestrator';
import { createLogger } from '../src/utils/logger';
import { readFileSync } from 'fs';
import { join } from 'path';
import { WorkflowStatus } from '../src/types';

describe('Manual Review Tests', () => {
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

  test('High Value Loan - Triggers Manual Review', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'ABCD1234',
        amount: 600000,
        creditScore: 750,
        income: 200000,
        employmentYears: 5
      }
    };

    const response = await orchestrator.processRequest(request);
    
    expect(response.status).toBe(WorkflowStatus.MANUAL_REVIEW);
    expect(response.decision.triggeredRules).toContain('high-risk-amount');
  });

  test('Large Claim - Requires Adjuster Review', async () => {
    const request = {
      workflowName: 'claim-processing',
      data: {
        claimId: 'CLM-9876543210',
        policyNumber: 'POL-87654321',
        claimAmount: 75000,
        claimType: 'property',
        incidentDate: '2026-02-15',
        description: 'Major property damage'
      }
    };

    const response = await orchestrator.processRequest(request);
    
    expect(response.status).toBe(WorkflowStatus.MANUAL_REVIEW);
  });

  test('Manual Decision - Approve Request', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'MNOP7890',
        amount: 550000,
        creditScore: 780,
        income: 250000
      }
    };

    const initialResponse = await orchestrator.processRequest(request);
    expect(initialResponse.status).toBe(WorkflowStatus.MANUAL_REVIEW);

    const decisionResponse = await orchestrator.submitManualDecision(
      initialResponse.requestId,
      'approve',
      'reviewer@example.com',
      'Income verified, approved'
    );

    expect(decisionResponse.status).toBe(WorkflowStatus.SUCCESS);
    
    const auditLogs = orchestrator.getAuditLogs(initialResponse.requestId);
    const manualDecisionLog = auditLogs.find(log => log.eventType === 'manual_decision');
    expect(manualDecisionLog).toBeDefined();
    expect(manualDecisionLog?.actor).toBe('reviewer@example.com');
  });

  test('Manual Decision - Reject Request', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'QRST1234',
        amount: 520000,
        creditScore: 720,
        income: 180000
      }
    };

    const initialResponse = await orchestrator.processRequest(request);
    
    const decisionResponse = await orchestrator.submitManualDecision(
      initialResponse.requestId,
      'reject',
      'reviewer@example.com',
      'Insufficient documentation'
    );

    expect(decisionResponse.status).toBe(WorkflowStatus.REJECTED);
  });

  test('Get Manual Review Queue', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'UVWX5678',
        amount: 580000,
        creditScore: 740,
        income: 220000
      }
    };

    await orchestrator.processRequest(request);
    
    const manualReviewQueue = orchestrator.getManualReviewRequests();
    expect(manualReviewQueue.length).toBeGreaterThan(0);
    expect(manualReviewQueue.every(r => r.status === WorkflowStatus.MANUAL_REVIEW)).toBe(true);
  });
});
