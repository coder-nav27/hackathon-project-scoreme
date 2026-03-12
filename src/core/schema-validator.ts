import Ajv, { ValidateFunction } from 'ajv';
import addFormats from 'ajv-formats';

export class SchemaValidator {
  private ajv: Ajv;
  private validators: Map<string, ValidateFunction> = new Map();

  constructor() {
    this.ajv = new Ajv({ allErrors: true });
    addFormats(this.ajv);
  }

  compileSchema(workflowName: string, schema: any): void {
    const validator = this.ajv.compile(schema);
    this.validators.set(workflowName, validator);
  }

  validate(workflowName: string, data: any): { valid: boolean; errors?: any[] } {
    const validator = this.validators.get(workflowName);
    
    if (!validator) {
      throw new Error(`No validator found for workflow: ${workflowName}`);
    }

    const valid = validator(data);
    
    return {
      valid: !!valid,
      errors: validator.errors ? [...validator.errors] : undefined
    };
  }
}
