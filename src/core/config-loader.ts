import { readFileSync } from 'fs';
import { join } from 'path';

export interface WorkflowConfig {
  workflowName: string;
  description: string;
  version: string;
  schema: any;
  rules: Rule[];
  stages: Record<string, Stage>;
  externalDependencies?: Record<string, ExternalDependency>;
}

export interface Rule {
  ruleId: string;
  type: 'mandatory' | 'threshold' | 'conditional';
  description: string;
  condition: Condition;
  onFailure?: string;
  onMatch?: string;
  onPass?: string;
  failureMessage?: string;
  message?: string;
}

export interface Condition {
  field?: string;
  operator?: string;
  value?: any;
  expression?: string;
  externalCheck?: string;
  and?: Condition[];
  or?: Condition[];
}

export interface Stage {
  name: string;
  actions: string[];
  terminal?: boolean;
  nextStage?: string;
  transitions?: Record<string, string>;
  allowedTransitions?: string[];
  maxRetries?: number;
  retryDelay?: number;
}

export interface ExternalDependency {
  name: string;
  endpoint: string;
  timeout: number;
  retryPolicy: RetryPolicy;
  onFailure: string;
}

export interface RetryPolicy {
  maxAttempts: number;
  backoffMultiplier: number;
  initialDelay: number;
}

export class ConfigLoader {
  private workflows: Map<string, WorkflowConfig> = new Map();
  private configPath: string;

  constructor(configPath: string = './config/workflows') {
    this.configPath = configPath;
  }

  loadWorkflow(workflowName: string): WorkflowConfig {
    if (this.workflows.has(workflowName)) {
      return this.workflows.get(workflowName)!;
    }

    const configFile = join(this.configPath, `${workflowName}.json`);
    const config = JSON.parse(readFileSync(configFile, 'utf-8'));
    
    this.validateConfig(config);
    this.workflows.set(workflowName, config);
    
    return config;
  }

  reloadWorkflow(workflowName: string): void {
    this.workflows.delete(workflowName);
    this.loadWorkflow(workflowName);
  }

  private validateConfig(config: WorkflowConfig): void {
    if (!config.workflowName || !config.schema || !config.rules || !config.stages) {
      throw new Error('Invalid workflow configuration: missing required fields');
    }
  }
}
