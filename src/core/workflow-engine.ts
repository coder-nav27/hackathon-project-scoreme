import { WorkflowConfig, Stage } from './config-loader';
import { RulesEngine, RuleEvaluationResult } from './rules-engine';
import { StateManager } from './state-manager';
import { AuditLogger } from './audit-logger';
import { ExternalServiceSimulator } from './external-service';
import { WorkflowStatus, AuditEventType, DecisionExplanation, Decision } from '../types';
import { Logger } from 'winston';

export class WorkflowEngine {
  constructor(
    private rulesEngine: RulesEngine,
    private stateManager: StateManager,
    private auditLogger: AuditLogger,
    private externalService: ExternalServiceSimulator,
    private logger: Logger
  ) {}

  async executeWorkflow(
    requestId: string,
    config: WorkflowConfig
  ): Promise<{ decision: Decision; explanation: DecisionExplanation }> {
    const state = this.stateManager.getState(requestId);
    if (!state) {
      throw new Error(`State not found for requestId: ${requestId}`);
    }

    const explanation: DecisionExplanation = {
      rulesEvaluated: [],
      stageTransitions: [],
      externalCallsMade: [],
      finalDecision: '',
      reasoning: ''
    };

    let currentStage = config.stages[state.currentStage];
    await this.executeStage(requestId, currentStage, config, explanation);

    const externalData = await this.fetchExternalData(requestId, config, explanation);
    const ruleResults = this.rulesEngine.evaluateRules(config.rules, state.data, externalData);
    explanation.rulesEvaluated = ruleResults;

    this.auditLogger.log(requestId, AuditEventType.RULE_EVALUATED, 'workflow-engine', { ruleResults });

    const decision = this.determineDecision(ruleResults, config);
    
    if (decision.nextStage) {
      await this.transitionToStage(requestId, decision.nextStage, config, explanation, decision.reason);
    }

    explanation.finalDecision = decision.outcome;
    explanation.reasoning = this.buildReasoning(ruleResults, decision);

    return { decision, explanation };
  }

  private async executeStage(
    requestId: string,
    stage: Stage,
    config: WorkflowConfig,
    explanation: DecisionExplanation
  ): Promise<void> {
    this.logger.info(`Executing stage: ${stage.name}`, { requestId });
    explanation.stageTransitions.push(stage.name);
  }

  private async fetchExternalData(
    requestId: string,
    config: WorkflowConfig,
    explanation: DecisionExplanation
  ): Promise<Map<string, any>> {
    const externalData = new Map<string, any>();
    if (!config.externalDependencies) return externalData;

    for (const [depName, depConfig] of Object.entries(config.externalDependencies)) {
      try {
        const response = await this.externalService.call(depName, depConfig);
        externalData.set(depName, response.data);
        explanation.externalCallsMade.push(depName);
        this.auditLogger.log(requestId, AuditEventType.EXTERNAL_CALL, 'workflow-engine', { dependency: depName, response });
      } catch (error: any) {
        this.logger.error(`External dependency failed: ${depName}`, { requestId, error: error.message });
      }
    }
    return externalData;
  }

  private determineDecision(results: RuleEvaluationResult[], config: WorkflowConfig): Decision {
    const triggeredRules: string[] = [];
    let outcome = 'success';
    let reason = 'All rules passed';
    let nextStage: string | undefined = 'success';

    // Find the rule that triggered the decision
    for (const result of results) {
      if (!result.passed) {
        triggeredRules.push(result.ruleId);
        // Find the rule config to get nextStage
        const ruleConfig = config.rules.find(r => r.ruleId === result.ruleId);
        if (ruleConfig) {
          outcome = ruleConfig.onFailure || 'reject';
          reason = result.message || 'Rule failed';
          nextStage = ruleConfig.onFailure;
          break;
        }
      }
    }

    // Check for conditional rules that matched
    for (const result of results) {
      if (result.passed) {
        const ruleConfig = config.rules.find(r => r.ruleId === result.ruleId);
        if (ruleConfig && ruleConfig.type === 'conditional' && (ruleConfig as any).onMatch) {
          triggeredRules.push(result.ruleId);
          outcome = (ruleConfig as any).onMatch;
          reason = result.message || 'Conditional rule matched';
          nextStage = (ruleConfig as any).onMatch;
        }
      }
    }

    return { outcome, reason, triggeredRules, nextStage };
  }

  private async transitionToStage(
    requestId: string,
    stageName: string,
    config: WorkflowConfig,
    explanation: DecisionExplanation,
    reason: string
  ): Promise<void> {
    const stage = config.stages[stageName];
    if (!stage) throw new Error(`Stage not found: ${stageName}`);

    const status = this.mapStageToStatus(stageName);
    this.stateManager.updateState(requestId, { currentStage: stageName, status }, reason, 'workflow-engine');
    this.auditLogger.log(requestId, AuditEventType.STAGE_TRANSITION, 'workflow-engine', { toStage: stageName, status, reason });
    explanation.stageTransitions.push(stageName);
  }

  private mapStageToStatus(stageName: string): WorkflowStatus {
    const mapping: Record<string, WorkflowStatus> = {
      'success': WorkflowStatus.SUCCESS,
      'approved': WorkflowStatus.SUCCESS,
      'reject': WorkflowStatus.REJECTED,
      'manual-review': WorkflowStatus.MANUAL_REVIEW,
      'retry': WorkflowStatus.RETRY
    };
    return mapping[stageName] || WorkflowStatus.IN_PROGRESS;
  }

  private buildReasoning(results: RuleEvaluationResult[], decision: Decision): string {
    const failedRules = results.filter(r => !r.passed);
    if (failedRules.length > 0) {
      return `Decision: ${decision.outcome}. Failed rules: ${failedRules.map(r => r.ruleId).join(', ')}. ${decision.reason}`;
    }
    return `Decision: ${decision.outcome}. All mandatory rules passed.`;
  }
}
