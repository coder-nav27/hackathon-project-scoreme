import { WorkflowOrchestrator } from '../src/orchestrator';
import { createLogger } from '../src/utils/logger';
import { readFileSync } from 'fs';
import { join } from 'path';

describe('Invalid Input Tests', () => {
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

  test('Loan Application - Invalid Applicant ID Format', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'INVALID',
        amount: 50000,
        creditScore: 750,
        income: 100000
      }
    };

    await expect(orchestrator.processRequest(request)).rejects.toThrow(/Schema validation failed/);
  });

  test('Loan Application - Negative Amount', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'ABCD1234',
        amount: -1000,
        creditScore: 750,
        income: 100000
      }
    };

    await expect(orchestrator.processRequest(request)).rejects.toThrow();
  });

  test('Loan Application - Missing Required Fields', async () => {
    const request = {
      workflowName: 'loan-application',
      data: {
        applicantId: 'ABCD1234'
      }
    };

    await expect(orchestrator.processRequest(request)).rejects.toThrow();
  });

  test('Claim Processing - Invalid Claim ID Format', async () => {
    const request = {
      workflowName: 'claim-processing',
      data: {
        claimId: 'INVALID-FORMAT',
        policyNumber: 'POL-12345678',
        claimAmount: 5000,
        claimType: 'auto',
        incidentDate: '2026-03-01'
      }
    };

    await expect(orchestrator.processRequest(request)).rejects.toThrow();
  });

  test('Employee Onboarding - Invalid Email Format', async () => {
    const request = {
      workflowName: 'employee-onboarding',
      data: {
        employeeId: 'EMP123456',
        firstName: 'John',
        lastName: 'Doe',
        email: 'invalid-email',
        department: 'engineering',
        startDate: '2026-04-01',
        backgroundCheckCompleted: true
      }
    };

    await expect(orchestrator.processRequest(request)).rejects.toThrow();
  });

  test('Employee Onboarding - Invalid Department', async () => {
    const request = {
      workflowName: 'employee-onboarding',
      data: {
        employeeId: 'EMP123456',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@example.com',
        department: 'invalid-dept',
        startDate: '2026-04-01',
        backgroundCheckCompleted: true
      }
    };

    await expect(orchestrator.processRequest(request)).rejects.toThrow();
  });
});
