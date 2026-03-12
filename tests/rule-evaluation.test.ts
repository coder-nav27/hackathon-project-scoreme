import { WorkflowOrchestrator } from '../src/orchestrator';
import { createLogger } from '../src/utils/logger';
import { readFileSync } from 'fs';
import { join } from 'path';
import { WorkflowStatus } from '../src/types';

describe('Rule Evaluation Tests', () => {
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

  test('Mandatory Rule Failure - Low Credit Score Rejection', async () => {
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
    
    expect(response.status).toBe(WorkflowStatus.REJECTED);
    expect(response.decision.triggeredRules).toContain('credit-score-check');
    expect(response.explanation.reasoning).toContain('credit-score-check');
  });

  test('Threshold Rule - Debt-to-Income Ratio Check', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'WXYZ5678',
        amount: 100000,
        creditScore: 700,
        income: 50000
      }
    };

    const response = await orchestrator.processRequest(request);
    
    const dtiRule = response.explanation.rulesEvaluated.find(
      r => r.ruleId === 'debt-to-income-ratio'
    );
    expect(dtiRule).toBeDefined();
  });

  test('Conditional Rule - Employment Stability Check', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'EFGH9012',
        amount: 150000,
        creditScore: 720,
        income: 120000,
        employmentYears: 1
      }
    };

    const response = await orchestrator.processRequest(request);
    
    expect(response.status).toBe(WorkflowStatus.MANUAL_REVIEW);
    expect(response.decision.triggeredRules).toContain('employment-stability');
  });

  test('Multiple Rules Evaluation - All Pass', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'IJKL3456',
        amount: 80000,
        creditScore: 760,
        income: 150000,
        employmentYears: 8
      }
    };

    const response = await orchestrator.processRequest(request);
    
    expect(response.status).toBe(WorkflowStatus.SUCCESS);
    expect(response.explanation.rulesEvaluated.every(r => r.passed || !r.nextStage)).toBe(true);
  });

  test('Rule Explanation - Detailed Reasoning', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'MNOP7890',
        amount: 45000,
        creditScore: 680,
        income: 95000
      }
    };

    const response = await orchestrator.processRequest(request);
    
    expect(response.explanation.rulesEvaluated.length).toBeGreaterThan(0);
    expect(response.explanation.reasoning).toBeDefined();
    expect(response.explanation.finalDecision).toBeDefined();
    
    response.explanation.rulesEvaluated.forEach(rule => {
      expect(rule.ruleId).toBeDefined();
      expect(rule.ruleName).toBeDefined();
      expect(rule.passed).toBeDefined();
      expect(rule.evaluatedAt).toBeDefined();
    });
  });
});
