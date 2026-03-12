import { ExternalDependency } from './config-loader';
import { Logger } from 'winston';

export interface ExternalServiceResponse {
  status: 'success' | 'failure' | 'timeout';
  data?: any;
  error?: string;
}

export class ExternalServiceSimulator {
  private simulationConfig: any;
  private logger: Logger;

  constructor(simulationConfig: any, logger: Logger) {
    this.simulationConfig = simulationConfig;
    this.logger = logger;
  }

  async call(serviceName: string, config: ExternalDependency): Promise<ExternalServiceResponse> {
    if (!this.simulationConfig.simulationMode) {
      return this.callRealService(serviceName, config);
    }

    return this.simulateCall(serviceName, config);
  }

  private async simulateCall(serviceName: string, config: ExternalDependency): Promise<ExternalServiceResponse> {
    const depConfig = this.simulationConfig.dependencies[serviceName];
    
    if (!depConfig || !depConfig.enabled) {
      throw new Error(`Simulation not configured for: ${serviceName}`);
    }

    // Find matching scenario
    const scenario = depConfig.scenarios.find((s: any) => s.default) || depConfig.scenarios[0];
    
    if (!scenario) {
      throw new Error(`No scenario found for: ${serviceName}`);
    }

    // Simulate delay
    if (scenario.response.delay) {
      await this.delay(scenario.response.delay);
    }

    // Simulate timeout
    if (scenario.response.status === 'timeout') {
      throw new Error(scenario.response.error || 'Request timeout');
    }

    this.logger.info(`Simulated call to ${serviceName}`, { scenario: scenario.name });

    return {
      status: scenario.response.status,
      data: scenario.response.data,
      error: scenario.response.error
    };
  }

  private async callRealService(serviceName: string, config: ExternalDependency): Promise<ExternalServiceResponse> {
    // Real service call implementation
    this.logger.info(`Real call to ${serviceName}`, { endpoint: config.endpoint });
    
    // Placeholder for actual HTTP call
    throw new Error('Real service calls not implemented');
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async callWithRetry(
    serviceName: string,
    config: ExternalDependency
  ): Promise<ExternalServiceResponse> {
    const { maxAttempts, initialDelay, backoffMultiplier } = config.retryPolicy;
    let lastError: Error | null = null;
    let delay = initialDelay;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        this.logger.info(`Attempt ${attempt}/${maxAttempts} for ${serviceName}`);
        return await this.call(serviceName, config);
      } catch (error: any) {
        lastError = error;
        this.logger.warn(`Attempt ${attempt} failed for ${serviceName}`, { error: error.message });

        if (attempt < maxAttempts) {
          await this.delay(delay);
          delay *= backoffMultiplier;
        }
      }
    }

    throw lastError || new Error(`All retry attempts failed for ${serviceName}`);
  }
}
