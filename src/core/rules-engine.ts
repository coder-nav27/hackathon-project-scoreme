import { Rule, Condition } from './config-loader';
import { RuleEvaluationResult } from '../types';

export { RuleEvaluationResult };

export class RulesEngine {
  evaluateRules(rules: Rule[], requestData: any, externalData: Map<string, any>): RuleEvaluationResult[] {
    const results: RuleEvaluationResult[] = [];

    for (const rule of rules) {
      const result = this.evaluateRule(rule, requestData, externalData);
      results.push(result);

      // Stop on first mandatory failure
      if (rule.type === 'mandatory' && !result.passed) {
        break;
      }
    }

    return results;
  }

  private evaluateRule(rule: Rule, requestData: any, externalData: Map<string, any>): RuleEvaluationResult {
    const passed = this.evaluateCondition(rule.condition, requestData, externalData);

    let nextStage: string | undefined;
    let message: string | undefined;

    if (rule.type === 'mandatory') {
      if (!passed) {
        nextStage = rule.onFailure;
        message = rule.failureMessage;
      }
    } else if (rule.type === 'conditional') {
      if (passed) {
        nextStage = rule.onMatch;
        message = rule.message;
      }
    } else if (rule.type === 'threshold') {
      if (passed) {
        nextStage = rule.onPass;
        message = rule.message;
      } else {
        nextStage = rule.onFailure;
        message = rule.failureMessage;
      }
    }

    return {
      ruleId: rule.ruleId,
      ruleName: rule.description,
      passed,
      message,
      evaluatedAt: new Date().toISOString(),
      condition: rule.condition,
      actualValue: undefined
    };
  }

  private evaluateCondition(condition: Condition, requestData: any, externalData: Map<string, any>): boolean {
    // Handle external check
    if (condition.externalCheck) {
      const extData = externalData.get(condition.externalCheck);
      if (!extData) return false;
      
      if (condition.field) {
        return this.compareValues(extData[condition.field], condition.operator!, condition.value);
      }
      return true;
    }

    // Handle logical operators
    if (condition.and) {
      return condition.and.every(c => this.evaluateCondition(c, requestData, externalData));
    }
    if (condition.or) {
      return condition.or.some(c => this.evaluateCondition(c, requestData, externalData));
    }

    // Handle expression evaluation
    if (condition.expression) {
      const value = this.evaluateExpression(condition.expression, requestData);
      return this.compareValues(value, condition.operator!, condition.value);
    }

    // Handle simple field comparison
    if (condition.field) {
      const fieldValue = this.getFieldValue(requestData, condition.field);
      return this.compareValues(fieldValue, condition.operator!, condition.value);
    }

    return false;
  }

  private compareValues(actual: any, operator: string, expected: any): boolean {
    switch (operator) {
      case '==': return actual == expected;
      case '===': return actual === expected;
      case '!=': return actual != expected;
      case '!==': return actual !== expected;
      case '>': return actual > expected;
      case '>=': return actual >= expected;
      case '<': return actual < expected;
      case '<=': return actual <= expected;
      default: return false;
    }
  }

  private evaluateExpression(expression: string, data: any): any {
    // Simple expression evaluator - replace with proper parser for production
    const vars = Object.keys(data).reduce((acc, key) => {
      acc[key] = data[key];
      return acc;
    }, {} as any);

    try {
      const func = new Function(...Object.keys(vars), `return ${expression}`);
      return func(...Object.values(vars));
    } catch {
      return null;
    }
  }

  private getFieldValue(data: any, field: string): any {
    return field.split('.').reduce((obj, key) => obj?.[key], data);
  }
}
