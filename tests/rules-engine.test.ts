import { RulesEngine } from '../src/core/rules-engine';

describe('Rules Engine Unit Tests', () => {
  let rulesEngine: RulesEngine;

  beforeEach(() => {
    rulesEngine = new RulesEngine();
  });

  test('Mandatory Rule - Pass', () => {
    const rules = [{
      ruleId: 'test-rule',
      type: 'mandatory' as const,
      description: 'Test rule',
      condition: {
        field: 'score',
        operator: '>=',
        value: 700
      },
      onFailure: 'reject',
      failureMessage: 'Score too low'
    }];

    const data = { score: 750 };
    const results = rulesEngine.evaluateRules(rules, data, new Map());

    expect(results[0].passed).toBe(true);
    expect(results[0].ruleId).toBe('test-rule');
  });

  test('Mandatory Rule - Fail', () => {
    const rules = [{
      ruleId: 'test-rule',
      type: 'mandatory' as const,
      description: 'Test rule',
      condition: {
        field: 'score',
        operator: '>=',
        value: 700
      },
      onFailure: 'reject',
      failureMessage: 'Score too low'
    }];

    const data = { score: 650 };
    const results = rulesEngine.evaluateRules(rules, data, new Map());

    expect(results[0].passed).toBe(false);
    expect(results[0].message).toBe('Score too low');
  });

  test('Conditional Rule - AND Logic', () => {
    const rules = [{
      ruleId: 'complex-rule',
      type: 'conditional' as const,
      description: 'Complex condition',
      condition: {
        and: [
          { field: 'amount', operator: '>', value: 100000 },
          { field: 'years', operator: '<', value: 2 }
        ]
      },
      onMatch: 'manual-review',
      message: 'Requires review'
    }];

    const data = { amount: 150000, years: 1 };
    const results = rulesEngine.evaluateRules(rules, data, new Map());

    expect(results[0].passed).toBe(true);
    expect(results[0].nextStage).toBe('manual-review');
  });

  test('Expression Evaluation - Debt-to-Income Ratio', () => {
    const rules = [{
      ruleId: 'dti-rule',
      type: 'threshold' as const,
      description: 'DTI check',
      condition: {
        expression: '(amount * 0.05) / income',
        operator: '<=',
        value: 0.43
      },
      onFailure: 'manual-review',
      failureMessage: 'DTI too high'
    }];

    const data = { amount: 200000, income: 50000 };
    const results = rulesEngine.evaluateRules(rules, data, new Map());

    expect(results[0].passed).toBe(false);
  });

  test('External Check - Policy Verification', () => {
    const rules = [{
      ruleId: 'policy-check',
      type: 'mandatory' as const,
      description: 'Policy active',
      condition: {
        externalCheck: 'policy-verification',
        field: 'status',
        operator: '==',
        value: 'active'
      },
      onFailure: 'reject',
      failureMessage: 'Policy inactive'
    }];

    const externalData = new Map();
    externalData.set('policy-verification', { status: 'active' });

    const results = rulesEngine.evaluateRules(rules, {}, externalData);

    expect(results[0].passed).toBe(true);
  });
});
