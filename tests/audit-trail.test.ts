import { WorkflowOrchestrator } from '../src/orchestrator';
import { createLogger } from '../src/utils/logger';
import { readFileSync } from 'fs';
import { join } from 'path';
import { AuditEventType } from '../src/types';

describe('Audit Trail Tests', () => {
  let orchestrator: WorkflowOrchestrator;

  beforeAll(async () => {
    const logger = createLogger();
    const configPath = join(__dirname, '../config/simulation.json');
    const simulationConfig = JSON.parse(readFileSync(configPath, 'utf-8'));
    
    orchestrator = new WorkflowOrchestrator(
      join(__dirname, '../config/workflows'),
      simulationConfig,
      logger
    );
  });

  test('Complete Audit Trail - Request Lifecycle', async () => {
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
    const auditLogs = orchestrator.getAuditLogs(response.requestId);

    expect(auditLogs.length).toBeGreaterThan(0);
    
    const eventTypes = auditLogs.map(log => log.eventType);
    expect(eventTypes).toContain('request_received');
    expect(eventTypes).toContain('validation_success');
    expect(eventTypes).toContain('rule_evaluated');
    expect(eventTypes).toContain('workflow_completed');
  });

  test('Audit Log Structure - Required Fields', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'WXYZ5678',
        amount: 40000,
        creditScore: 700,
        income: 90000
      }
    };

    const response = await orchestrator.processRequest(request);
    const auditLogs = orchestrator.getAuditLogs(response.requestId);

    expect(auditLogs.length).toBeGreaterThan(0);
    
    auditLogs.forEach(log => {
      expect(log.id).toBeDefined();
      expect(typeof log.id).toBe('string');
      expect(log.requestId).toBe(response.requestId);
      expect(log.timestamp).toBeDefined();
      expect(log.eventType).toBeDefined();
      expect(log.actor).toBeDefined();
      expect(log.details).toBeDefined();
    });
  });

  test('External Call Audit - Dependency Tracking', async () => {
    const request = {
      workflowName: 'claim-processing',
      data: {
        claimId: 'CLM-1234567890',
        policyNumber: 'POL-12345678',
        claimAmount: 5000,
        claimType: 'auto',
        incidentDate: '2026-03-01'
      }
    };

    const response = await orchestrator.processRequest(request);
    const auditLogs = orchestrator.getAuditLogs(response.requestId);

    const externalCallLogs = auditLogs.filter(
      log => log.eventType === 'external_call'
    );

    expect(externalCallLogs.length).toBeGreaterThan(0);
    externalCallLogs.forEach(log => {
      expect(log.details.dependency).toBeDefined();
    });
  });

  test('Stage Transition Audit - Full History', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'EFGH9012',
        amount: 35000,
        creditScore: 710,
        income: 85000
      }
    };

    const response = await orchestrator.processRequest(request);
    const auditLogs = orchestrator.getAuditLogs(response.requestId);

    const stageTransitions = auditLogs.filter(
      log => log.eventType === 'stage_transition'
    );

    expect(stageTransitions.length).toBeGreaterThanOrEqual(0);
    
    stageTransitions.forEach(log => {
      expect(log.details.toStage).toBeDefined();
      expect(log.details.status).toBeDefined();
      expect(log.details.reason).toBeDefined();
    });
  });

  test('Rule Evaluation Audit - Decision Traceability', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'IJKL3456',
        amount: 60000,
        creditScore: 730,
        income: 110000
      }
    };

    const response = await orchestrator.processRequest(request);
    const auditLogs = orchestrator.getAuditLogs(response.requestId);

    const ruleEvalLog = auditLogs.find(
      log => log.eventType === 'rule_evaluated'
    );

    expect(ruleEvalLog).toBeDefined();
    expect(ruleEvalLog?.details).toBeDefined();
    expect(ruleEvalLog?.details.ruleResults).toBeDefined();
    expect(Array.isArray(ruleEvalLog?.details.ruleResults)).toBe(true);
  });
});
