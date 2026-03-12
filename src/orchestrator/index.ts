import { WorkflowRequest, WorkflowResponse, WorkflowStatus, AuditEventType, StateRecord, AuditLog } from '../types';
import { ConfigLoader } from '../core/config-loader';
import { SchemaValidator } from '../core/schema-validator';
import { RulesEngine } from '../core/rules-engine';
import { WorkflowEngine } from '../core/workflow-engine';
import { StateManager } from '../core/state-manager';
import { AuditLogger } from '../core/audit-logger';
import { ExternalServiceSimulator } from '../core/external-service';
import { Logger } from 'winston';

export class WorkflowOrchestrator {
  private configLoader: ConfigLoader;
  private schemaValidator: SchemaValidator;
  private rulesEngine: RulesEngine;
  private workflowEngine: WorkflowEngine;
  private stateManager: StateManager;
  private auditLogger: AuditLogger;
  private externalService: ExternalServiceSimulator;
  private logger: Logger;

  constructor(
    configPath: string,
    simulationConfig: any,
    logger: Logger
  ) {
    this.logger = logger;
    this.configLoader = new ConfigLoader(configPath);
    this.schemaValidator = new SchemaValidator();
    this.rulesEngine = new RulesEngine();
    this.stateManager = new StateManager();
    this.auditLogger = new AuditLogger(logger);
    this.externalService = new ExternalServiceSimulator(simulationConfig, logger);
    this.workflowEngine = new WorkflowEngine(
      this.rulesEngine,
      this.stateManager,
      this.auditLogger,
      this.externalService,
      logger
    );
  }

  async processRequest(request: WorkflowRequest): Promise<WorkflowResponse> {
    const startTime = Date.now();
    
    // Check idempotency
    if (request.idempotencyKey) {
      const existingState = this.stateManager.getStateByIdempotencyKey(request.idempotencyKey);
      if (existingState) {
        this.auditLogger.log(
          existingState.requestId,
          AuditEventType.DUPLICATE_REQUEST,
          'orchestrator',
          { idempotencyKey: request.idempotencyKey }
        );

        return this.buildResponse(existingState);
      }
    }

    // Load workflow configuration
    const config = this.configLoader.loadWorkflow(request.workflowName);

    // Compile and validate schema
    this.schemaValidator.compileSchema(request.workflowName, config.schema);
    const validation = this.schemaValidator.validate(request.workflowName, request.data);

    // Create initial state
    const state = this.stateManager.createState(
      request.workflowName,
      request.data,
      request.idempotencyKey
    );

    this.auditLogger.log(
      state.requestId,
      AuditEventType.REQUEST_RECEIVED,
      'orchestrator',
      { workflowName: request.workflowName, data: request.data }
    );

    if (!validation.valid) {
      this.stateManager.updateState(
        state.requestId,
        { status: WorkflowStatus.FAILED },
        'Schema validation failed',
        'orchestrator'
      );

      this.auditLogger.log(
        state.requestId,
        AuditEventType.VALIDATION_FAILED,
        'orchestrator',
        { errors: validation.errors }
      );

      throw new Error(`Schema validation failed: ${JSON.stringify(validation.errors)}`);
    }

    this.auditLogger.log(
      state.requestId,
      AuditEventType.VALIDATION_SUCCESS,
      'orchestrator',
      {}
    );

    // Execute workflow
    const { decision, explanation } = await this.workflowEngine.executeWorkflow(
      state.requestId,
      config
    );

    // Get final state
    const finalState = this.stateManager.getState(state.requestId)!;

    this.auditLogger.log(
      state.requestId,
      AuditEventType.WORKFLOW_COMPLETED,
      'orchestrator',
      { decision, explanation, duration: Date.now() - startTime }
    );

    return this.buildResponse(finalState, decision, explanation);
  }

  private buildResponse(state: StateRecord, decision?: any, explanation?: any): WorkflowResponse {
    return {
      requestId: state.requestId,
      workflowName: state.workflowName,
      status: state.status,
      stage: state.currentStage,
      decision: decision || { outcome: state.status, reason: '', triggeredRules: [] },
      timestamp: state.updatedAt,
      explanation: explanation || {
        rulesEvaluated: [],
        stageTransitions: [],
        externalCallsMade: [],
        finalDecision: state.status,
        reasoning: ''
      }
    };
  }

  getRequestStatus(requestId: string): StateRecord | undefined {
    return this.stateManager.getState(requestId);
  }

  getAuditLogs(requestId: string): AuditLog[] {
    return this.auditLogger.getLogsByRequestId(requestId);
  }

  getManualReviewRequests(): StateRecord[] {
    return this.stateManager.getStatesByStatus(WorkflowStatus.MANUAL_REVIEW);
  }

  async submitManualDecision(
    requestId: string,
    decision: 'approve' | 'reject',
    reviewer: string,
    notes?: string
  ): Promise<WorkflowResponse> {
    const state = this.stateManager.getState(requestId);
    if (!state) {
      throw new Error(`Request not found: ${requestId}`);
    }

    if (state.status !== WorkflowStatus.MANUAL_REVIEW) {
      throw new Error(`Request is not in manual review: ${requestId}`);
    }

    const newStatus = decision === 'approve' ? WorkflowStatus.SUCCESS : WorkflowStatus.REJECTED;
    const newStage = decision === 'approve' ? 'success' : 'reject';

    this.stateManager.updateState(
      requestId,
      { status: newStatus, currentStage: newStage },
      `Manual decision: ${decision}`,
      reviewer
    );

    this.auditLogger.log(
      requestId,
      AuditEventType.MANUAL_DECISION,
      reviewer,
      { decision, notes }
    );

    const updatedState = this.stateManager.getState(requestId)!;
    return this.buildResponse(updatedState);
  }
}
