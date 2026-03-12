export interface WorkflowRequest {
  workflowName: string;
  requestId?: string;
  idempotencyKey?: string;
  data: Record<string, any>;
  metadata?: Record<string, any>;
}

export interface WorkflowResponse {
  requestId: string;
  workflowName: string;
  status: WorkflowStatus;
  stage: string;
  decision: Decision;
  timestamp: string;
  explanation: DecisionExplanation;
}

export enum WorkflowStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  SUCCESS = 'success',
  REJECTED = 'rejected',
  MANUAL_REVIEW = 'manual_review',
  RETRY = 'retry',
  FAILED = 'failed'
}

export interface Decision {
  outcome: string;
  reason: string;
  triggeredRules: string[];
  nextStage?: string;
}

export interface DecisionExplanation {
  rulesEvaluated: RuleEvaluationResult[];
  stageTransitions: string[];
  externalCallsMade: string[];
  finalDecision: string;
  reasoning: string;
}

export interface RuleEvaluationResult {
  ruleId: string;
  ruleName: string;
  passed: boolean;
  message?: string;
  evaluatedAt: string;
  condition: any;
  actualValue?: any;
}

export interface StateRecord {
  requestId: string;
  workflowName: string;
  status: WorkflowStatus;
  currentStage: string;
  data: Record<string, any>;
  history: StateChange[];
  createdAt: string;
  updatedAt: string;
  retryCount: number;
}

export interface StateChange {
  timestamp: string;
  fromStage: string;
  toStage: string;
  fromStatus: WorkflowStatus;
  toStatus: WorkflowStatus;
  reason: string;
  triggeredBy: string;
}

export interface AuditLog {
  id: string;
  requestId: string;
  timestamp: string;
  eventType: AuditEventType;
  actor: string;
  details: Record<string, any>;
  metadata?: Record<string, any>;
}

export enum AuditEventType {
  REQUEST_RECEIVED = 'request_received',
  VALIDATION_SUCCESS = 'validation_success',
  VALIDATION_FAILED = 'validation_failed',
  RULE_EVALUATED = 'rule_evaluated',
  STAGE_TRANSITION = 'stage_transition',
  EXTERNAL_CALL = 'external_call',
  RETRY_ATTEMPT = 'retry_attempt',
  DUPLICATE_REQUEST = 'duplicate_request',
  MANUAL_DECISION = 'manual_decision',
  WORKFLOW_COMPLETED = 'workflow_completed'
}
