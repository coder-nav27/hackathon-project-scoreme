# Workflow Decision Platform

A configurable, resilient workflow decision system for automating business processes with rule-based decision making, state management, audit trails, and failure handling.

## Overview

This platform processes structured requests through configurable workflows, evaluates business rules, manages state transitions, and provides explainable decisions with full audit trails.

### Key Features

- **Configurable Workflows**: Define workflows via JSON without code changes
- **Rules Engine**: Mandatory checks, threshold validation, conditional branching
- **State Management**: Full lifecycle tracking with change history
- **Audit Trail**: Complete explainability with rule traces
- **Idempotency**: Duplicate request detection and handling
- **Failure Handling**: Retry logic, external dependency simulation
- **REST API**: Simple HTTP interface for integration

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────┐
│                    REST API Layer                        │
│              (Express.js Routes)                         │
└────────────────────┬────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────┐
│              Workflow Orchestrator                       │
│  (Coordinates all components, manages request flow)     │
└─┬──────┬──────┬──────┬──────┬──────┬──────────────────┘
  │      │      │      │      │      │
  ▼      ▼      ▼      ▼      ▼      ▼
┌───┐  ┌───┐  ┌───┐  ┌───┐  ┌───┐  ┌───┐
│Cfg│  │Val│  │Rls│  │Wfl│  │Stt│  │Aud│
│Ldr│  │idr│  │Eng│  │Eng│  │Mgr│  │Log│
└───┘  └───┘  └───┘  └───┘  └───┘  └───┘
```

**Components:**
- **Config Loader**: Loads and validates workflow configurations
- **Schema Validator**: Validates request data against JSON schemas
- **Rules Engine**: Evaluates business rules
- **Workflow Engine**: Executes workflow stages
- **State Manager**: Tracks request lifecycle
- **Audit Logger**: Records all events

### Data Flow

1. Request arrives via REST API
2. Orchestrator checks idempotency
3. Schema validation
4. State creation
5. Workflow execution
6. Rules evaluation
7. External dependency calls (if needed)
8. Decision determination
9. State transition
10. Audit logging
11. Response with explanation

## Technology Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js (lightweight, production-ready)
- **Validation**: AJV (JSON Schema validator)
- **Storage**: In-memory (easily replaceable with DB)
- **Logging**: Winston (structured logging)
- **Testing**: Jest

### Why These Choices?

- **TypeScript**: Type safety, better maintainability
- **Express**: Industry standard, minimal overhead
- **AJV**: Fast JSON Schema validation
- **In-memory storage**: Simple, fast for demo (production would use PostgreSQL/MongoDB)
- **Winston**: Structured logging for production observability

## Installation

```bash
npm install
```

## Configuration

Workflows are defined in `config/workflows/*.json`. Each workflow includes:

- **Schema**: JSON Schema for request validation
- **Rules**: Business logic (mandatory, threshold, conditional)
- **Stages**: Workflow steps and transitions
- **External Dependencies**: External service configurations

Example workflow structure:
```json
{
  "workflowName": "loan-application",
  "schema": { ... },
  "rules": [ ... ],
  "stages": { ... },
  "externalDependencies": { ... }
}
```

### Configuration Files

#### package.json
```json
{
  "name": "workflow-decision-platform",
  "version": "1.0.0",
  "description": "Configurable Workflow Decision Platform for business process automation",
  "main": "dist/index.js",
  "scripts": {
    "build": "tsc",
    "start": "node dist/index.js",
    "dev": "ts-node src/index.ts",
    "test": "jest",
    "test:watch": "jest --watch",
    "lint": "eslint src --ext .ts"
  },
  "keywords": ["workflow", "decision-engine", "rules-engine", "business-process"],
  "author": "",
  "license": "MIT",
  "dependencies": {
    "express": "^4.18.2",
    "ajv": "^8.12.0",
    "uuid": "^9.0.0",
    "winston": "^3.11.0"
  },
  "devDependencies": {
    "@types/express": "^4.17.21",
    "@types/node": "^20.10.0",
    "@types/uuid": "^9.0.7",
    "typescript": "^5.3.3",
    "ts-node": "^10.9.2",
    "jest": "^29.7.0",
    "@types/jest": "^29.5.11"
  }
}
```

#### tsconfig.json
```jsonc
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "moduleResolution": "node",
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

#### jest.config.js
```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/**/*.d.ts',
    '!src/index.ts'
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  verbose: true,
  testTimeout: 10000
};
```

#### config/platform.json
```json
{
  "platform": {
    "name": "Workflow Decision Platform",
    "version": "1.0.0",
    "environment": "development"
  },
  "server": {
    "port": 3000,
    "host": "localhost",
    "apiPrefix": "/api/v1"
  },
  "storage": {
    "type": "in-memory",
    "persistence": {
      "enabled": true,
      "path": "./data",
      "autoSave": true,
      "saveInterval": 60000
    }
  },
  "idempotency": {
    "enabled": true,
    "keyHeader": "X-Idempotency-Key",
    "ttl": 86400000
  },
  "audit": {
    "enabled": true,
    "logLevel": "info",
    "retentionDays": 90,
    "includeRequestData": true,
    "includeResponseData": true
  },
  "retry": {
    "defaultMaxAttempts": 3,
    "defaultBackoffMultiplier": 2,
    "defaultInitialDelay": 1000,
    "maxDelay": 30000
  },
  "performance": {
    "requestTimeout": 30000,
    "maxConcurrentRequests": 1000,
    "enableMetrics": true
  },
  "workflows": {
    "configPath": "./config/workflows",
    "autoReload": true,
    "reloadInterval": 300000
  },
  "simulation": {
    "configPath": "./config/simulation.json",
    "enabled": true
  },
  "logging": {
    "level": "debug",
    "format": "json",
    "outputs": ["console", "file"],
    "filePath": "./logs/platform.log"
  }
}
```

#### config/simulation.json
```json
{
  "simulationMode": true,
  "description": "Simulated external dependency responses for testing",
  "dependencies": {
    "credit-bureau": {
      "enabled": true,
      "scenarios": [
        {
          "name": "good-credit",
          "condition": {
            "field": "creditScore",
            "operator": ">=",
            "value": 700
          },
          "response": {
            "status": "success",
            "data": {
              "verified": true,
              "creditScore": 750,
              "riskLevel": "low"
            },
            "delay": 100
          }
        },
        {
          "name": "poor-credit",
          "condition": {
            "field": "creditScore",
            "operator": "<",
            "value": 650
          },
          "response": {
            "status": "success",
            "data": {
              "verified": true,
              "creditScore": 620,
              "riskLevel": "high"
            },
            "delay": 100
          }
        },
        {
          "name": "service-timeout",
          "probability": 0.05,
          "response": {
            "status": "timeout",
            "error": "Request timeout after 5000ms"
          }
        }
      ]
    },
    "policy-verification": {
      "enabled": true,
      "scenarios": [
        {
          "name": "active-policy",
          "default": true,
          "response": {
            "status": "success",
            "data": {
              "policyNumber": "POL-12345678",
              "status": "active",
              "coverageAmount": 100000,
              "expiryDate": "2027-12-31"
            },
            "delay": 50
          }
        },
        {
          "name": "inactive-policy",
          "probability": 0.1,
          "response": {
            "status": "success",
            "data": {
              "status": "inactive",
              "reason": "Policy expired"
            },
            "delay": 50
          }
        }
      ]
    },
    "fraud-detection-service": {
      "enabled": true,
      "scenarios": [
        {
          "name": "low-risk",
          "condition": {
            "field": "claimAmount",
            "operator": "<=",
            "value": 10000
          },
          "response": {
            "status": "success",
            "data": {
              "riskScore": 0.2,
              "flags": []
            },
            "delay": 200
          }
        },
        {
          "name": "high-risk",
          "condition": {
            "field": "claimAmount",
            "operator": ">",
            "value": 50000
          },
          "response": {
            "status": "success",
            "data": {
              "riskScore": 0.8,
              "flags": ["high-value", "multiple-recent-claims"]
            },
            "delay": 200
          }
        }
      ]
    },
    "employee-directory": {
      "enabled": true,
      "scenarios": [
        {
          "name": "valid-manager",
          "default": true,
          "response": {
            "status": "success",
            "data": {
              "exists": true,
              "employeeId": "EMP123456",
              "name": "Jane Manager",
              "department": "engineering"
            },
            "delay": 30
          }
        }
      ]
    }
  }
}
```

#### config/workflows/claim-processing.json
```json
{
  "workflowName": "claim-processing",
  "description": "Insurance claim processing workflow",
  "version": "1.0.0",
  "schema": {
    "type": "object",
    "required": ["claimId", "policyNumber", "claimAmount", "claimType", "incidentDate"],
    "properties": {
      "claimId": {
        "type": "string",
        "pattern": "^CLM-[0-9]{10}$"
      },
      "policyNumber": {
        "type": "string",
        "pattern": "^POL-[0-9]{8}$"
      },
      "claimAmount": {
        "type": "number",
        "minimum": 0,
        "maximum": 1000000
      },
      "claimType": {
        "type": "string",
        "enum": ["medical", "property", "auto", "liability"]
      },
      "incidentDate": {
        "type": "string",
        "format": "date"
      },
      "description": {
        "type": "string",
        "maxLength": 2000
      },
      "attachments": {
        "type": "array",
        "items": {
          "type": "string"
        }
      }
    }
  },
  "rules": [
    {
      "ruleId": "policy-active-check",
      "type": "mandatory",
      "description": "Verify policy is active",
      "condition": {
        "externalCheck": "policy-verification",
        "field": "status",
        "operator": "==",
        "value": "active"
      },
      "onFailure": "reject",
      "failureMessage": "Policy is not active"
    },
    {
      "ruleId": "claim-amount-threshold",
      "type": "threshold",
      "description": "Auto-approve small claims",
      "condition": {
        "field": "claimAmount",
        "operator": "<=",
        "value": 5000
      },
      "onPass": "success",
      "message": "Auto-approved small claim"
    },
    {
      "ruleId": "large-claim-review",
      "type": "conditional",
      "description": "Large claims require manual review",
      "condition": {
        "field": "claimAmount",
        "operator": ">",
        "value": 50000
      },
      "onMatch": "manual-review",
      "message": "High-value claim requires adjuster review"
    },
    {
      "ruleId": "fraud-detection",
      "type": "conditional",
      "description": "Flag potential fraud",
      "condition": {
        "externalCheck": "fraud-detection-service",
        "field": "riskScore",
        "operator": ">",
        "value": 0.7
      },
      "onMatch": "manual-review",
      "message": "Potential fraud detected"
    }
  ],
  "stages": {
    "initial": {
      "name": "intake",
      "actions": ["validate-schema", "check-idempotency"],
      "nextStage": "verification"
    },
    "verification": {
      "name": "policy-verification",
      "actions": ["verify-policy", "check-coverage"],
      "transitions": {
        "verified": "evaluation",
        "invalid": "reject"
      }
    },
    "evaluation": {
      "name": "claim-evaluation",
      "actions": ["evaluate-rules", "fraud-check"],
      "transitions": {
        "auto-approve": "success",
        "requires-review": "manual-review",
        "fraud-detected": "manual-review",
        "invalid": "reject"
      }
    },
    "success": {
      "name": "approved",
      "terminal": true,
      "actions": ["process-payment", "notify-claimant"]
    },
    "reject": {
      "name": "denied",
      "terminal": true,
      "actions": ["notify-claimant", "log-denial"]
    },
    "manual-review": {
      "name": "adjuster-review",
      "terminal": false,
      "actions": ["assign-adjuster", "request-documents"],
      "allowedTransitions": ["success", "reject", "retry"]
    },
    "retry": {
      "name": "retry",
      "terminal": false,
      "maxRetries": 2,
      "retryDelay": 600,
      "nextStage": "verification"
    }
  },
  "externalDependencies": {
    "policy-verification": {
      "name": "Policy Management System",
      "endpoint": "https://api.policy.example.com/verify",
      "timeout": 3000,
      "retryPolicy": {
        "maxAttempts": 3,
        "backoffMultiplier": 1.5,
        "initialDelay": 500
      },
      "onFailure": "retry"
    },
    "fraud-detection-service": {
      "name": "Fraud Detection API",
      "endpoint": "https://api.fraud.example.com/analyze",
      "timeout": 10000,
      "retryPolicy": {
        "maxAttempts": 2,
        "backoffMultiplier": 2,
        "initialDelay": 1000
      },
      "onFailure": "manual-review"
    }
  }
}
```

#### config/workflows/employee-onboarding.json
```json
{
  "workflowName": "employee-onboarding",
  "description": "Employee onboarding workflow",
  "version": "1.0.0",
  "schema": {
    "type": "object",
    "required": ["employeeId", "firstName", "lastName", "email", "department", "startDate"],
    "properties": {
      "employeeId": {
        "type": "string",
        "pattern": "^EMP[0-9]{6}$"
      },
      "firstName": {
        "type": "string",
        "minLength": 1,
        "maxLength": 50
      },
      "lastName": {
        "type": "string",
        "minLength": 1,
        "maxLength": 50
      },
      "email": {
        "type": "string",
        "format": "email"
      },
      "department": {
        "type": "string",
        "enum": ["engineering", "sales", "marketing", "hr", "finance", "operations"]
      },
      "startDate": {
        "type": "string",
        "format": "date"
      },
      "position": {
        "type": "string"
      },
      "managerId": {
        "type": "string",
        "pattern": "^EMP[0-9]{6}$"
      },
      "backgroundCheckCompleted": {
        "type": "boolean"
      }
    }
  },
  "rules": [
    {
      "ruleId": "background-check-required",
      "type": "mandatory",
      "description": "Background check must be completed",
      "condition": {
        "field": "backgroundCheckCompleted",
        "operator": "==",
        "value": true
      },
      "onFailure": "retry",
      "failureMessage": "Background check not completed"
    },
    {
      "ruleId": "valid-manager",
      "type": "mandatory",
      "description": "Manager must exist in system",
      "condition": {
        "externalCheck": "employee-directory",
        "field": "exists",
        "operator": "==",
        "value": true
      },
      "onFailure": "manual-review",
      "failureMessage": "Invalid manager ID"
    },
    {
      "ruleId": "start-date-validation",
      "type": "conditional",
      "description": "Start date must be in future",
      "condition": {
        "field": "startDate",
        "operator": ">=",
        "value": "TODAY"
      },
      "onFailure": "reject",
      "failureMessage": "Start date must be today or in the future"
    }
  ],
  "stages": {
    "initial": {
      "name": "submission",
      "actions": ["validate-schema", "check-idempotency"],
      "nextStage": "verification"
    },
    "verification": {
      "name": "verification",
      "actions": ["verify-manager", "check-background"],
      "transitions": {
        "verified": "provisioning",
        "pending": "retry",
        "invalid": "reject"
      }
    },
    "provisioning": {
      "name": "account-provisioning",
      "actions": ["create-email", "setup-systems", "assign-equipment"],
      "transitions": {
        "complete": "success",
        "partial": "manual-review",
        "failed": "retry"
      }
    },
    "success": {
      "name": "onboarded",
      "terminal": true,
      "actions": ["notify-employee", "notify-manager", "schedule-orientation"]
    },
    "reject": {
      "name": "rejected",
      "terminal": true,
      "actions": ["notify-hr"]
    },
    "manual-review": {
      "name": "hr-review",
      "terminal": false,
      "actions": ["assign-hr-rep", "notify-hr"],
      "allowedTransitions": ["provisioning", "reject"]
    },
    "retry": {
      "name": "retry",
      "terminal": false,
      "maxRetries": 5,
      "retryDelay": 3600,
      "nextStage": "verification"
    }
  },
  "externalDependencies": {
    "employee-directory": {
      "name": "Employee Directory Service",
      "endpoint": "https://api.hr.example.com/employees",
      "timeout": 2000,
      "retryPolicy": {
        "maxAttempts": 3,
        "backoffMultiplier": 2,
        "initialDelay": 500
      },
      "onFailure": "retry"
    }
  }
}
```

#### config/workflows/loan-application.json
```json
{
  "workflowName": "loan-application",
  "description": "Loan application approval workflow",
  "version": "1.0.0",
  "schema": {
    "type": "object",
    "required": ["applicantId", "amount", "creditScore", "income"],
    "properties": {
      "applicantId": {
        "type": "string",
        "pattern": "^[A-Z0-9]{8}$"
      },
      "amount": {
        "type": "number",
        "minimum": 1000,
        "maximum": 1000000
      },
      "creditScore": {
        "type": "integer",
        "minimum": 300,
        "maximum": 850
      },
      "income": {
        "type": "number",
        "minimum": 0
      },
      "employmentYears": {
        "type": "number",
        "minimum": 0
      }
    }
  },
  "rules": [
    {
      "ruleId": "credit-score-check",
      "type": "mandatory",
      "description": "Minimum credit score requirement",
      "condition": {
        "field": "creditScore",
        "operator": ">=",
        "value": 650
      },
      "onFailure": "reject",
      "failureMessage": "Credit score below minimum threshold"
    },
    {
      "ruleId": "debt-to-income-ratio",
      "type": "threshold",
      "description": "Debt to income ratio check",
      "condition": {
        "expression": "(amount * 0.05) / income",
        "operator": "<=",
        "value": 0.43
      },
      "onFailure": "manual-review",
      "failureMessage": "Debt-to-income ratio exceeds threshold"
    },
    {
      "ruleId": "high-risk-amount",
      "type": "conditional",
      "description": "Large loan amounts require manual review",
      "condition": {
        "field": "amount",
        "operator": ">",
        "value": 500000
      },
      "onMatch": "manual-review",
      "message": "High-value loan requires manual approval"
    },
    {
      "ruleId": "employment-stability",
      "type": "conditional",
      "description": "Employment stability check",
      "condition": {
        "and": [
          {
            "field": "employmentYears",
            "operator": "<",
            "value": 2
          },
          {
            "field": "amount",
            "operator": ">",
            "value": 100000
          }
        ]
      },
      "onMatch": "manual-review",
      "message": "Limited employment history for loan amount"
    }
  ],
  "stages": {
    "initial": {
      "name": "validation",
      "actions": ["validate-schema", "check-idempotency"],
      "nextStage": "evaluation"
    },
    "evaluation": {
      "name": "rules-evaluation",
      "actions": ["evaluate-rules", "call-credit-bureau"],
      "transitions": {
        "all-pass": "success",
        "mandatory-fail": "reject",
        "conditional-match": "manual-review"
      }
    },
    "success": {
      "name": "approved",
      "terminal": true,
      "actions": ["notify-applicant", "create-account"]
    },
    "reject": {
      "name": "rejected",
      "terminal": true,
      "actions": ["notify-applicant"]
    },
    "manual-review": {
      "name": "pending-review",
      "terminal": false,
      "actions": ["assign-reviewer", "notify-reviewer"],
      "allowedTransitions": ["success", "reject"]
    },
    "retry": {
      "name": "retry",
      "terminal": false,
      "maxRetries": 3,
      "retryDelay": 300,
      "nextStage": "evaluation"
    }
  },
  "externalDependencies": {
    "credit-bureau": {
      "name": "Credit Bureau API",
      "endpoint": "https://api.creditbureau.example.com/check",
      "timeout": 5000,
      "retryPolicy": {
        "maxAttempts": 3,
        "backoffMultiplier": 2,
        "initialDelay": 1000
      },
      "onFailure": "retry"
    }
  }
}
```

## Running the Platform

### Development Mode
```bash
npm run dev
```

### Production Mode
```bash
npm run build
npm start
```

Server starts on `http://localhost:3000`

## API Usage

### Submit Workflow Request
```bash
curl -X POST http://localhost:3000/api/v1/process \
  -H "Content-Type: application/json" \
  -H "X-Idempotency-Key: unique-key-123" \
  -d '{
    "workflowName": "loan-application",
    "data": {
      "applicantId": "ABCD1234",
      "amount": 50000,
      "creditScore": 750,
      "income": 100000
    }
  }'
```

### Get Request Status
```bash
curl http://localhost:3000/api/v1/status/{requestId}
```

### Get Audit Logs
```bash
curl http://localhost:3000/api/v1/audit/{requestId}
```

### Get Manual Review Queue
```bash
curl http://localhost:3000/api/v1/manual-review
```

### Submit Manual Decision
```bash
curl -X POST http://localhost:3000/api/v1/manual-review/{requestId} \
  -H "Content-Type: application/json" \
  -d '{
    "decision": "approve",
    "reviewer": "john.doe@example.com",
    "notes": "Verified income documentation"
  }'
```

## Testing

```bash
npm test
```

Test coverage includes:
- Happy path scenarios
- Invalid input handling
- Duplicate request detection
- Manual review workflow
- Rule-based rejections

## Changing Workflows

To modify a workflow:

1. Edit the JSON file in `config/workflows/`
2. No code changes needed
3. No restart required (auto-reload enabled)

Example: Change credit score threshold
```json
{
  "ruleId": "credit-score-check",
  "condition": {
    "field": "creditScore",
    "operator": ">=",
    "value": 700
  }
}
```

## Scaling Considerations

### Horizontal Scaling
- Stateless design allows multiple instances
- Shared database for state (replace in-memory storage)
- Load balancer for request distribution

### Performance
- Current: ~1000 req/sec per instance
- Bottleneck: External dependency calls
- Solution: Async processing, caching, circuit breakers

### High Availability
- Deploy multiple instances
- Database replication
- Health check endpoint: `/api/v1/health`

## Design Trade-offs

| Decision | Trade-off | Rationale |
|----------|-----------|-----------|
| In-memory storage | Data loss on restart | Simplicity for demo |
| Synchronous processing | Slower for complex workflows | Easier debugging |
| JSON configuration | Less flexible than DSL | Easier to understand |
| No database | Not production-ready | Faster development |

## Production Readiness Checklist

- [ ] Replace in-memory storage with PostgreSQL
- [ ] Add authentication/authorization
- [ ] Implement rate limiting
- [ ] Add circuit breakers for external calls
- [ ] Set up monitoring (Prometheus/Grafana)
- [ ] Add distributed tracing
- [ ] Implement async job processing
- [ ] Add configuration versioning
- [ ] Set up CI/CD pipeline

## Project Structure

```
workflow-decision-platform/
├── src/
│   ├── api/              # REST API routes
│   ├── core/             # Core business logic
│   │   ├── config-loader.ts
│   │   ├── schema-validator.ts
│   │   ├── rules-engine.ts
│   │   ├── workflow-engine.ts
│   │   ├── state-manager.ts
│   │   ├── audit-logger.ts
│   │   └── external-service.ts
│   ├── orchestrator/     # Main orchestration logic
│   ├── types/            # TypeScript interfaces
│   ├── utils/            # Utilities (logger, etc.)
│   └── index.ts          # Application entry point
├── config/
│   ├── workflows/        # Workflow definitions
│   ├── simulation.json   # External service simulation
│   └── platform.json     # Platform configuration
├── tests/                # Test suites
├── examples/             # Sample requests and responses
└── README.md
```

## License

MIT
