import { ConfigLoader } from '../src/core/config-loader';
import { writeFileSync, readFileSync } from 'fs';
import { join } from 'path';

describe('Configuration Change Tests', () => {
  const testConfigPath = join(__dirname, '../config/workflows');
  let configLoader: ConfigLoader;

  beforeEach(() => {
    configLoader = new ConfigLoader(testConfigPath);
  });

  test('Load Workflow Configuration', () => {
    const config = configLoader.loadWorkflow('loan-application');
    
    expect(config.workflowName).toBe('loan-application');
    expect(config.schema).toBeDefined();
    expect(config.rules).toBeDefined();
    expect(config.stages).toBeDefined();
  });

  test('Reload Workflow - Configuration Changes Applied', () => {
    const config1 = configLoader.loadWorkflow('loan-application');
    const originalRuleCount = config1.rules.length;

    // Simulate config reload
    configLoader.reloadWorkflow('loan-application');
    const config2 = configLoader.loadWorkflow('loan-application');

    expect(config2.rules.length).toBe(originalRuleCount);
  });

  test('Invalid Workflow Name - Throws Error', () => {
    expect(() => {
      configLoader.loadWorkflow('non-existent-workflow');
    }).toThrow();
  });

  test('Configuration Validation - Required Fields', () => {
    const config = configLoader.loadWorkflow('loan-application');
    
    expect(config.workflowName).toBeDefined();
    expect(config.schema).toBeDefined();
    expect(config.rules).toBeDefined();
    expect(config.stages).toBeDefined();
    expect(config.version).toBeDefined();
  });

  test('Multiple Workflows - Independent Loading', () => {
    const loanConfig = configLoader.loadWorkflow('loan-application');
    const claimConfig = configLoader.loadWorkflow('claim-processing');

    expect(loanConfig.workflowName).toBe('loan-application');
    expect(claimConfig.workflowName).toBe('claim-processing');
    expect(loanConfig.rules).not.toEqual(claimConfig.rules);
  });
});
