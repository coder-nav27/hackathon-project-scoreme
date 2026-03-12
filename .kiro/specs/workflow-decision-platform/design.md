# Design Document: Configurable Workflow Decision Platform

## Overview

The Configurable Workflow Decision Platform is a configuration-driven system for automated business process decision-making. The platform processes requests through configurable workflows, evaluates rules, manages state transitions, and maintains comprehensive audit trails.

The system is designed around three core principles:

1. **Configuration-Driven**: All workflows, rules, and schemas are defined through JSON configuration files, enabling business logic changes without code modifications
2. **Modularity and Low Coupling**: Components interact through well-defined interfaces, allowing independent evolution and testing
3. **Reliability and Auditability**: Idempotent request processing, comprehensive audit logging, and state persistence ensure reliable operation and regulatory compliance

The platform supports multiple workflow types (application approval, claim processing, employee onboarding, vendor approval, document verification) through a single unified engine.

## Architecture

### High-Level Architecture

The system follows a layered architecture with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────────┐
│                      API Layer                               │
│  (REST API Endpoints - Request Submission & Queries)         │
└─────────────────────────────────────────────────────────────┘
                            │
┌─────────────────────────────────────────────────────────────┐
│                   Orchestration Layer                        │
│  (Request Handler, Idempotency Manager, Workflow Engine)     │
└─────────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
┌───────▼────────┐  ┌──────▼──────┐  ┌────────▼────────┐
│ Rules Engine   │  │ State Mgr   │  │ Audit Logger    │
│                │  │             │  │                 │
└───────┬────────┘  └──────┬──────┘  └────────┬────────┘
        │                   │                   │
┌───────▼────────────────────▼───────────────────▼────────┐
│              Persistence Layer                           │
│  (State Store, Audit Store, Config Store)                │
└──────────────────────────────────────────────────────────┘
                            │
┌───────────────────────────▼──────────────────────────────┐
│           External Dependencies (Simulated/Real)         │
└──────────────────────────────────────────────────────────┘
```

### Component Responsibilities

**API Layer**
- Exposes REST endpoints for request submission, status queries, and manual review
- Handles HTTP request/response serialization
- Performs initial request validation

**Request Handler**
- Coordinates request intake and processing
- Delegates to appropriate workflow based on configuration
- Manages request lifecycle

**Idempotency Manager**
- Checks for duplicate idempotency keys
- Returns cached results for duplicate requests
- Records duplicate attempts in audit log

**Workflow Engine**
- Loads and validates workflow configurations
- Executes workflow stages in sequence
- Manages stage transitions based on rule outcomes

**Rules Engine**
- Evaluates rules against request data
- Supports threshold-based and conditional rules
- Returns evaluation results with explanations

**State Manager**
- Maintains current state for each request
- Records state transitions in change history
- Provides state query interface

**Audit Logger**
- Records all actions, decisions, and state changes
- Provides queryable audit trail
- Supports decision explainability

**Configuration Manager**
- Loads and validates configuration files
- Provides configuration to other components
- Supports hot-reloading of configuration

**External Dependency Adapter**
- Abstracts external service calls
- Supports simulation mode for testing
- Implements retry logic for transient failures

### Technology Choices

**Language**: Python 3.11+
- Rich ecosystem for web services and data processing
- Strong typing support with type hints
- Excellent testing frameworks (pytest, hypothesis for property-based testing)

**Web Framework**: FastAPI
- Modern async support for high concurrency
- Automatic OpenAPI documentation
- Built-in request validation with Pydantic

**Data Validation**: Pydantic
- Runtime type checking and validation
- JSON schema generation
- Seamless FastAPI integration

**Persistence**: SQLite (development) / PostgreSQL (production)
- SQLite for simple deployment and testing
- PostgreSQL for production scalability and ACID guarantees
- SQLAlchemy ORM for database abstraction

**Configuration Format**: JSON
- Human-readable and widely supported
- Native Python support
- Easy validation with JSON Schema

**Testing**: pytest + hypothesis
- pytest for unit and integration tests
- hypothesis for property-based testing
- High test coverage requirements

## Components and Interfaces

### Configuration Manager

**Responsibilities**:
- Parse and validate configuration files
- Provide configuration objects to other components
- Support configuration reloading

**Interface**:
```python
class ConfigurationManager:
    def load_configuration(self, config_path: str) -> Configuration
    def validate_configuration(self, config: Configuration) -> ValidationResult
    def get_workflow(self, workflow_name: str) -> Workflow
    def get_schema(self, schema_name: str) -> Schema
    def reload_configuration(self) -> None
```

**Configuration Structure** (JSON):
```json
{
  "workflows": {
    "loan_approval": {
      "name": "loan_approval",
      "schema": "loan_application_schema",
      "rules": ["credit_score_check", "income_verification"],
      "stages": {
        "success": {"type": "success"},
        "reject": {"type": "reject"},
        "manual_review": {"type": "manual_review"},
        "retry": {"type": "retry", "max_attempts": 3}
      },
      "external_dependencies": ["credit_bureau", "income_service"]
    }
  },
  "schemas": {
    "loan_application_schema": {
      "fields": {
        "applicant_name": {"type": "string", "required": true},
        "credit_score": {"type": "integer", "required": true, "min": 300, "max": 850},
        "annual_income": {"type": "number", "required": true, "min": 0},
        "loan_amount": {"type": "number", "required": true, "min": 0}
      }
    }
  },
  "rules": {
    "credit_score_check": {
      "type": "threshold",
      "field": "credit_score",
      "operator": ">=",
      "threshold": 650,
      "on_fail": "reject"
    },
    "income_verification": {
      "type": "conditional",
      "condition": "loan_amount <= annual_income * 3",
      "on_fail": "manual_review"
    }
  },
  "external_dependencies": {
    "credit_bureau": {
      "simulation_mode": true,
      "simulated_response": {"score": 700, "status": "success"},
      "retry_policy": {"max_attempts": 3, "backoff_ms": [100, 500, 1000]}
    }
  }
}
```

### Request Handler

**Responsibilities**:
- Accept incoming requests
- Validate against schema
- Assign unique request IDs
- Coordinate with idempotency manager

**Interface**:
```python
class RequestHandler:
    def submit_request(
        self, 
        workflow_name: str, 
        data: dict, 
        idempotency_key: Optional[str] = None
    ) -> RequestResult
    
    def get_request_status(self, request_id: str) -> RequestStatus
    def get_requests_for_manual_review(self) -> List[Request]
```

### Idempotency Manager

**Responsibilities**:
- Track idempotency keys
- Detect duplicate requests
- Return cached results for duplicates

**Interface**:
```python
class IdempotencyManager:
    def check_idempotency(self, idempotency_key: str) -> Optional[RequestResult]
    def register_request(self, idempotency_key: str, request_id: str) -> None
    def record_duplicate_attempt(self, idempotency_key: str) -> None
```

### Workflow Engine

**Responsibilities**:
- Execute workflow stages
- Coordinate rules evaluation
- Manage stage transitions
- Handle external dependency calls

**Interface**:
```python
class WorkflowEngine:
    def execute_workflow(self, request: Request, workflow: Workflow) -> WorkflowResult
    def transition_stage(self, request: Request, new_stage: Stage, reason: str) -> None
    def handle_manual_decision(self, request_id: str, decision: Decision, reviewer: str) -> None
```

### Rules Engine

**Responsibilities**:
- Evaluate rules against request data
- Support multiple rule types (threshold, conditional)
- Provide evaluation explanations

**Interface**:
```python
class RulesEngine:
    def evaluate_rules(self, request_data: dict, rules: List[Rule]) -> RuleEvaluationResult
    def evaluate_single_rule(self, request_data: dict, rule: Rule) -> RuleResult
```

**Rule Types**:
- **Threshold Rules**: Compare numeric field against threshold (e.g., credit_score >= 650)
- **Conditional Rules**: Evaluate boolean expressions (e.g., loan_amount <= annual_income * 3)

### State Manager

**Responsibilities**:
- Maintain current state for each request
- Record state transitions
- Provide state query interface

**Interface**:
```python
class StateManager:
    def create_state(self, request_id: str, initial_data: dict) -> State
    def update_state(self, request_id: str, new_stage: Stage, data: dict, reason: str) -> None
    def get_state(self, request_id: str) -> State
    def get_change_history(self, request_id: str) -> List[StateChange]
```

### Audit Logger

**Responsibilities**:
- Record all actions and decisions
- Provide queryable audit trail
- Support decision explainability

**Interface**:
```python
class AuditLogger:
    def log_request_submission(self, request_id: str, data: dict) -> None
    def log_rule_evaluation(self, request_id: str, rule_name: str, result: RuleResult) -> None
    def log_stage_transition(self, request_id: str, from_stage: Stage, to_stage: Stage, reason: str) -> None
    def log_decision(self, request_id: str, decision: Decision, explanation: str) -> None
    def log_external_call(self, request_id: str, dependency: str, result: dict, is_simulated: bool) -> None
    def query_audit_log(self, request_id: Optional[str] = None, start_time: Optional[datetime] = None, end_time: Optional[datetime] = None) -> List[AuditEntry]
```

### External Dependency Adapter

**Responsibilities**:
- Abstract external service calls
- Support simulation mode
- Implement retry logic

**Interface**:
```python
class ExternalDependencyAdapter:
    def call_dependency(self, dependency_name: str, request_data: dict) -> DependencyResult
    def set_simulation_mode(self, enabled: bool) -> None
    def configure_simulated_response(self, dependency_name: str, response: dict) -> None
```

## Data Models

### Request

Represents an incoming request to be processed by a workflow.

```python
@dataclass
class Request:
    request_id: str  # UUID
    workflow_name: str
    data: dict  # Request payload validated against schema
    idempotency_key: Optional[str]
    created_at: datetime
    updated_at: datetime
```

**Persistence**: Stored in `requests` table with JSON column for data.

### Workflow

Represents a configured workflow definition.

```python
@dataclass
class Workflow:
    name: str
    schema_name: str
    rules: List[str]  # Rule names in evaluation order
    stages: Dict[str, StageConfig]  # Stage name -> configuration
    external_dependencies: List[str]
```

**Persistence**: Loaded from configuration JSON, cached in memory.

### Rule

Represents a business rule for evaluation.

```python
@dataclass
class Rule:
    name: str
    type: RuleType  # threshold, conditional
    field: Optional[str]  # For threshold rules
    operator: Optional[str]  # >=, <=, ==, !=
    threshold: Optional[Any]  # For threshold rules
    condition: Optional[str]  # For conditional rules (Python expression)
    on_fail: StageType  # reject, retry, manual_review
```

**Persistence**: Loaded from configuration JSON, cached in memory.

### Schema

Represents validation schema for request data.

```python
@dataclass
class FieldDefinition:
    type: str  # string, integer, number, boolean
    required: bool
    min: Optional[Any]
    max: Optional[Any]
    pattern: Optional[str]  # For string validation

@dataclass
class Schema:
    name: str
    fields: Dict[str, FieldDefinition]
```

**Persistence**: Loaded from configuration JSON, cached in memory.

### State

Represents the current state of a request.

```python
@dataclass
class State:
    request_id: str
    current_stage: StageType  # success, reject, retry, manual_review, processing
    data: dict  # Current request data (may be enriched during workflow)
    decision: Optional[Decision]
    retry_count: int
    created_at: datetime
    updated_at: datetime
```

**Persistence**: Stored in `states` table with JSON column for data.

**StageType Enum**:
```python
class StageType(Enum):
    PROCESSING = "processing"
    SUCCESS = "success"
    REJECT = "reject"
    RETRY = "retry"
    MANUAL_REVIEW = "manual_review"
```

### Decision

Represents a decision outcome from rules evaluation or manual review.

```python
@dataclass
class Decision:
    outcome: StageType  # success, reject, manual_review
    reason: str
    rule_results: List[RuleResult]
    reviewer: Optional[str]  # For manual decisions
    timestamp: datetime
```

**Persistence**: Embedded in State and AuditLog entries.

### Audit_Log

Represents an audit log entry.

```python
@dataclass
class AuditEntry:
    entry_id: str  # UUID
    request_id: str
    timestamp: datetime
    event_type: EventType  # submission, rule_evaluation, stage_transition, decision, external_call, duplicate_attempt
    actor: Optional[str]  # System or reviewer identity
    details: dict  # Event-specific details
```

**Persistence**: Stored in `audit_log` table with JSON column for details.

**EventType Enum**:
```python
class EventType(Enum):
    SUBMISSION = "submission"
    RULE_EVALUATION = "rule_evaluation"
    STAGE_TRANSITION = "stage_transition"
    DECISION = "decision"
    EXTERNAL_CALL = "external_call"
    DUPLICATE_ATTEMPT = "duplicate_attempt"
    MANUAL_DECISION = "manual_decision"
```

### Change_History

Represents a state transition record.

```python
@dataclass
class StateChange:
    change_id: str  # UUID
    request_id: str
    timestamp: datetime
    previous_stage: StageType
    new_stage: StageType
    reason: str
    changed_fields: dict  # Fields that changed in state data
```

**Persistence**: Stored in `change_history` table.

### Configuration

Represents the complete platform configuration.

```python
@dataclass
class Configuration:
    workflows: Dict[str, Workflow]
    schemas: Dict[str, Schema]
    rules: Dict[str, Rule]
    external_dependencies: Dict[str, ExternalDependencyConfig]
```

**Persistence**: Loaded from JSON file, cached in memory.

### RuleResult

Represents the result of evaluating a single rule.

```python
@dataclass
class RuleResult:
    rule_name: str
    passed: bool
    evaluated_value: Any
    expected_value: Any
    explanation: str
```

### IdempotencyRecord

Represents the mapping between idempotency key and request.

```python
@dataclass
class IdempotencyRecord:
    idempotency_key: str
    request_id: str
    result: RequestResult  # Cached result
    created_at: datetime
```

**Persistence**: Stored in `idempotency_records` table with JSON column for result.

## API Interface Design

### REST API Endpoints

**Base URL**: `/api/v1`

#### Submit Request

```
POST /requests
Content-Type: application/json

Request Body:
{
  "workflow_name": "loan_approval",
  "data": {
    "applicant_name": "John Doe",
    "credit_score": 720,
    "annual_income": 75000,
    "loan_amount": 200000
  },
  "idempotency_key": "optional-unique-key"
}

Response (201 Created):
{
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "processing",
  "created_at": "2024-01-15T10:30:00Z"
}

Response (200 OK - Duplicate):
{
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "status": "success",
  "created_at": "2024-01-15T10:30:00Z",
  "duplicate": true
}

Response (400 Bad Request):
{
  "error": "validation_error",
  "message": "Field 'credit_score' must be between 300 and 850",
  "field": "credit_score"
}
```

#### Get Request Status

```
GET /requests/{request_id}

Response (200 OK):
{
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "workflow_name": "loan_approval",
  "status": "success",
  "decision": {
    "outcome": "success",
    "reason": "All rules passed",
    "timestamp": "2024-01-15T10:30:05Z"
  },
  "created_at": "2024-01-15T10:30:00Z",
  "updated_at": "2024-01-15T10:30:05Z"
}

Response (404 Not Found):
{
  "error": "not_found",
  "message": "Request not found"
}
```

#### Get Change History

```
GET /requests/{request_id}/history

Response (200 OK):
{
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "changes": [
    {
      "timestamp": "2024-01-15T10:30:00Z",
      "previous_stage": null,
      "new_stage": "processing",
      "reason": "Request submitted"
    },
    {
      "timestamp": "2024-01-15T10:30:05Z",
      "previous_stage": "processing",
      "new_stage": "success",
      "reason": "All rules passed"
    }
  ]
}
```

#### Get Audit Log

```
GET /requests/{request_id}/audit

Response (200 OK):
{
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "entries": [
    {
      "timestamp": "2024-01-15T10:30:00Z",
      "event_type": "submission",
      "details": {
        "workflow_name": "loan_approval"
      }
    },
    {
      "timestamp": "2024-01-15T10:30:02Z",
      "event_type": "rule_evaluation",
      "details": {
        "rule_name": "credit_score_check",
        "passed": true,
        "evaluated_value": 720,
        "threshold": 650
      }
    },
    {
      "timestamp": "2024-01-15T10:30:05Z",
      "event_type": "decision",
      "details": {
        "outcome": "success",
        "reason": "All rules passed"
      }
    }
  ]
}
```

#### Get Requests for Manual Review

```
GET /manual-review/requests

Response (200 OK):
{
  "requests": [
    {
      "request_id": "550e8400-e29b-41d4-a716-446655440001",
      "workflow_name": "loan_approval",
      "data": {
        "applicant_name": "Jane Smith",
        "credit_score": 680,
        "annual_income": 60000,
        "loan_amount": 200000
      },
      "reason": "Income verification rule failed",
      "created_at": "2024-01-15T10:35:00Z"
    }
  ]
}
```

#### Submit Manual Decision

```
POST /manual-review/requests/{request_id}/decision
Content-Type: application/json

Request Body:
{
  "decision": "approve",  // or "reject"
  "reviewer": "reviewer@example.com",
  "rationale": "Applicant has strong employment history"
}

Response (200 OK):
{
  "request_id": "550e8400-e29b-41d4-a716-446655440001",
  "status": "success",
  "updated_at": "2024-01-15T11:00:00Z"
}
```

#### Query Audit Log (Global)

```
GET /audit?start_time=2024-01-15T00:00:00Z&end_time=2024-01-15T23:59:59Z&outcome=reject

Response (200 OK):
{
  "entries": [
    {
      "request_id": "550e8400-e29b-41d4-a716-446655440002",
      "timestamp": "2024-01-15T12:00:00Z",
      "event_type": "decision",
      "details": {
        "outcome": "reject",
        "reason": "Credit score below threshold"
      }
    }
  ],
  "total": 1
}
```

## External Dependency Simulation

### Simulation Architecture

The External Dependency Adapter supports two modes:

1. **Simulation Mode**: Returns configured responses without external calls
2. **Real Mode**: Makes actual HTTP calls to external services

### Configuration

```json
{
  "external_dependencies": {
    "credit_bureau": {
      "simulation_mode": true,
      "simulated_response": {
        "score": 700,
        "status": "success"
      },
      "simulated_delay_ms": 100,
      "failure_scenarios": {
        "transient_error": {
          "enabled": false,
          "probability": 0.1,
          "error": "Service temporarily unavailable"
        },
        "timeout": {
          "enabled": false,
          "probability": 0.05
        }
      },
      "retry_policy": {
        "max_attempts": 3,
        "backoff_ms": [100, 500, 1000]
      },
      "real_endpoint": "https://credit-bureau.example.com/api/check"
    }
  }
}
```

### Implementation

```python
class ExternalDependencyAdapter:
    def call_dependency(self, dependency_name: str, request_data: dict) -> DependencyResult:
        config = self.config.external_dependencies[dependency_name]
        
        if config.simulation_mode:
            return self._simulate_call(config, request_data)
        else:
            return self._real_call(config, request_data)
    
    def _simulate_call(self, config: ExternalDependencyConfig, request_data: dict) -> DependencyResult:
        # Simulate delay
        time.sleep(config.simulated_delay_ms / 1000)
        
        # Check for failure scenarios
        if self._should_simulate_failure(config):
            raise TransientError("Simulated transient error")
        
        return DependencyResult(
            success=True,
            data=config.simulated_response,
            is_simulated=True
        )
    
    def _real_call(self, config: ExternalDependencyConfig, request_data: dict) -> DependencyResult:
        # Make actual HTTP call with retry logic
        for attempt in range(config.retry_policy.max_attempts):
            try:
                response = requests.post(config.real_endpoint, json=request_data, timeout=5)
                response.raise_for_status()
                return DependencyResult(
                    success=True,
                    data=response.json(),
                    is_simulated=False
                )
            except (requests.Timeout, requests.ConnectionError) as e:
                if attempt < config.retry_policy.max_attempts - 1:
                    time.sleep(config.retry_policy.backoff_ms[attempt] / 1000)
                else:
                    raise ExternalDependencyError(f"Failed after {attempt + 1} attempts") from e
```

### Testing Benefits

- Test workflow behavior without external service dependencies
- Simulate failure scenarios (timeouts, transient errors)
- Deterministic test execution
- Fast test execution without network latency

## Scaling Considerations

### Horizontal Scaling

**Stateless Design**: All components are stateless except for persistence layer, enabling horizontal scaling by running multiple instances.

**Shared Persistence**: All instances share the same database for state, audit logs, and idempotency records.

**Idempotency Coordination**: Database-level unique constraints on idempotency_key ensure duplicate detection across instances.

```sql
CREATE TABLE idempotency_records (
    idempotency_key VARCHAR(255) PRIMARY KEY,
    request_id UUID NOT NULL,
    result JSONB NOT NULL,
    created_at TIMESTAMP NOT NULL
);
```

**Concurrency Control**: Use database transactions with appropriate isolation levels to prevent race conditions.

### Performance Optimization

**Configuration Caching**: Load configuration once at startup and cache in memory. Reload only when configuration changes.

**Connection Pooling**: Use connection pools for database access to minimize connection overhead.

**Async Processing**: Use FastAPI's async capabilities for I/O-bound operations (database queries, external calls).

**Batch Audit Logging**: Buffer audit log entries and write in batches to reduce database write overhead.

### Throughput Targets

- **Request validation**: < 10ms per request
- **State creation**: < 50ms per request
- **Rules evaluation**: < 100ms for typical workflows (5-10 rules)
- **Total request processing**: < 200ms for simple workflows
- **Target throughput**: 1000+ requests/second per instance

### Bottlenecks and Mitigation

**Database Write Contention**:
- Problem: High volume of audit log writes
- Mitigation: Batch writes, use async writes, consider separate audit database

**Idempotency Check Latency**:
- Problem: Every request requires database lookup
- Mitigation: Add in-memory cache (Redis) for recent idempotency keys with TTL

**Rules Evaluation Complexity**:
- Problem: Complex conditional rules may be slow
- Mitigation: Limit rule complexity, use compiled expressions, implement rule evaluation timeout

**External Dependency Latency**:
- Problem: Slow external services block request processing
- Mitigation: Implement timeouts, use async calls, consider circuit breaker pattern

### Trade-offs

**Consistency vs Availability**:
- Choice: Strong consistency for idempotency, eventual consistency for audit logs
- Rationale: Idempotency requires immediate consistency to prevent duplicates; audit logs can tolerate slight delays

**Normalization vs Performance**:
- Choice: Denormalized state storage (JSON columns)
- Rationale: Flexible schema for different workflow types, faster reads, acceptable write overhead

**Synchronous vs Asynchronous Processing**:
- Choice: Synchronous for simple workflows, async for workflows with external dependencies
- Rationale: Simpler implementation and debugging for synchronous; async needed for high-latency operations

**Configuration Flexibility vs Validation**:
- Choice: JSON configuration with strict validation
- Rationale: Balance between ease of modification and preventing invalid configurations


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Schema Validation Correctness

*For any* request and schema, when the request is validated against the schema, the validation result should correctly reflect whether all required 