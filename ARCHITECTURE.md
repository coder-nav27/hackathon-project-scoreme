# Architecture Document

## System Overview

The Workflow Decision Platform is a configurable, event-driven system designed to automate business process decisions through rule-based evaluation, state management, and audit logging.

## Design Principles

1. **Configuration over Code**: Workflows and rules defined in JSON, no code changes needed
2. **Separation of Concerns**: Each component has a single responsibility
3. **Fail-Safe Design**: Graceful degradation with retry and manual review fallbacks
4. **Auditability First**: Every action logged for compliance and debugging
5. **Idempotency**: Safe retry behavior for distributed systems

## System Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Client Layer                             │
│              (REST API, Web UI, CLI)                         │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│                  API Gateway                                 │
│         (Express Routes + Middleware)                        │
└────────────────────┬────────────────────────────────────────┘
                     │
┌────────────────────▼────────────────────────────────────────┐
│              Workflow Orchestrator                           │
│  • Request coordination                                      │
│  • Component integration                                     │
│  • Error handling                                            │
└─┬──────┬──────┬──────┬──────┬──────┬────────────────────────┘
  │      │      │      │      │      │
  ▼      ▼      ▼      ▼      ▼      ▼
┌───┐  ┌───┐  ┌───┐  ┌───┐  ┌───┐  ┌───┐
│Cfg│  │Val│  │Rls│  │Wfl│  │Stt│  │Aud│
│Ldr│  │idr│  │Eng│  │Eng│  │Mgr│  │Log│
└─┬─┘  └───┘  └───┘  └───┘  └─┬─┘  └───┘
  │                            │
  ▼                            ▼
┌────────────┐          ┌──────────────┐
│Config Files│          │ State Storage│
│(JSON)      │          │(In-Memory)   │
└────────────┘          └──────────────┘
```

### Component Descriptions

#### 1. Config Loader
**Responsibility**: Load and parse workflow configurations from JSON files

**Key Functions**:
- Load workflow definitions
- Validate configuration structure
- Support hot-reload for configuration changes
- Cache loaded configurations

**Why**: Decouples workflow logic from code, enables runtime configuration changes

#### 2. Schema Validator
**Responsibility**: Validate incoming request data against JSON schemas

**Key Functions**:
- Compile JSON schemas using AJV
- Validate request data
- Return detailed validation errors

**Why**: AJV is fast, standards-compliant, and provides detailed error messages

#### 3. Rules Engine
**Responsibility**: Evaluate business rules against request data

**Key Functions**:
- Evaluate mandatory rules (must pass)
- Evaluate threshold rules (numeric comparisons)
- Evaluate conditional rules (branching logic)
- Support complex conditions (AND/OR logic)
- Evaluate expressions (debt-to-income calculations)
- Handle external data from dependencies

**Why**: Centralized rule evaluation ensures consistency and reusability

#### 4. Workflow Engine
**Responsibility**: Execute workflow stages and manage transitions

**Key Functions**:
- Execute stage actions
- Fetch external dependency data
- Determine next stage based on rule results
- Coordinate state transitions
- Build decision explanations

**Why**: Orchestrates the workflow lifecycle independently of specific business logic

#### 5. State Manager
**Responsibility**: Track request lifecycle and maintain change history

**Key Functions**:
- Create initial state
- Update state with history tracking
- Query state by request ID or idempotency key
- Track retry counts
- Filter states by status

**Why**: Centralized state management ensures consistency and enables recovery

#### 6. Audit Logger
**Responsibility**: Record all system events for compliance and debugging

**Key Functions**:
- Log all events with timestamps
- Associate logs with request IDs
- Query logs by request or event type
- Structured logging with Winston

**Why**: Complete audit trail for compliance, debugging, and decision explanation

#### 7. External Service Simulator
**Responsibility**: Simulate external API calls for testing

**Key Functions**:
- Simulate service responses based on configuration
- Introduce delays and failures
- Support retry with exponential backoff
- Switch between simulation and real calls

**Why**: Enables testing without external dependencies, simulates failure scenarios

## Data Flow

### Request Processing Flow

```
1. Client submits request
   ↓
2. API Gateway receives request
   ↓
3. Orchestrator checks idempotency
   ├─ Duplicate? → Return cached result
   └─ New? → Continue
   ↓
4. Load workflow configuration
   ↓
5. Validate schema
   ├─ Invalid? → Reject with errors
   └─ Valid? → Continue
   ↓
6. Create initial state
   ↓
7. Execute workflow stages
   ↓
8. Fetch external dependency data
   ↓
9. Evaluate rules
   ↓
10. Determine decision
    ├─ Success → Approve
    ├─ Reject → Deny
    ├─ Manual Review → Queue for human
    └─ Retry → Schedule retry
    ↓
11. Update state
    ↓
12. Log audit trail
    ↓
13. Return response with explanation
```

### State Transitions

```
PENDING → IN_PROGRESS → SUCCESS
                      → REJECTED
                      → MANUAL_REVIEW → SUCCESS
                                      → REJECTED
                      → RETRY → IN_PROGRESS
```

## Technology Stack Justification

### Backend: Node.js + TypeScript + Express
**Why**:
- TypeScript provides type safety and better maintainability
- Express is lightweight, battle-tested, and has minimal overhead
- Node.js handles concurrent requests efficiently with event loop
- Large ecosystem for middleware and utilities

**Trade-offs**:
- Single-threaded (mitigated by clustering)
- Not ideal for CPU-intensive tasks (our workload is I/O bound)

### Validation: AJV (Another JSON Schema Validator)
**Why**:
- Industry standard for JSON Schema validation
- Fast performance (compiles schemas)
- Detailed error messages
- Supports JSON Schema Draft 7

**Trade-offs**:
- Learning curve for complex schemas
- Schema definitions can be verbose

### Storage: In-Memory (with persistence hooks)
**Why**:
- Simple for demo and development
- Fast access (no network latency)
- Easy to replace with database

**Trade-offs**:
- Data loss on restart (mitigated by persistence)
- Not suitable for production (would use PostgreSQL/MongoDB)
- Limited to single instance (would need shared DB for scaling)

### Logging: Winston
**Why**:
- Structured logging (JSON format)
- Multiple transports (console, file, external services)
- Log levels and filtering
- Production-ready

**Trade-offs**:
- Slightly heavier than simple console.log
- Configuration overhead

### Configuration: JSON
**Why**:
- Human-readable and editable
- Native JavaScript support
- Schema validation available
- Widely understood

**Trade-offs**:
- No comments support (vs YAML)
- Can be verbose for complex structures
- No variable interpolation

## Key Design Decisions

### 1. Idempotency Handling

**Approach**: Idempotency key mapping to request ID

**Implementation**:
- Client provides idempotency key in header
- System maps key to first request ID
- Subsequent requests with same key return cached result
- No reprocessing occurs

**Why**: Prevents duplicate processing in distributed systems with network retries

**Trade-off**: Requires storage of key mappings (TTL recommended for production)

### 2. State Management

**Approach**: Immutable state with change history

**Implementation**:
- Each state update creates new history entry
- Full audit trail of transitions
- State includes current status, stage, and data
- History includes from/to states, reason, and actor

**Why**: Complete traceability, enables rollback, supports debugging

**Trade-off**: Storage grows with state changes (archival strategy needed)

### 3. Rules Evaluation

**Approach**: Sequential evaluation with early termination

**Implementation**:
- Mandatory rules evaluated first
- Stop on first mandatory failure
- Conditional rules evaluated after mandatory
- Support for complex conditions (AND/OR)
- Expression evaluation for calculations

**Why**: Fail fast, predictable behavior, efficient processing

**Trade-off**: Rule order matters (documented in configuration)

### 4. Failure Handling

**Approach**: Retry with exponential backoff + manual review fallback

**Implementation**:
- External calls wrapped in retry logic
- Configurable retry policies per dependency
- Exponential backoff prevents thundering herd
- Manual review as ultimate fallback

**Why**: Handles transient failures, prevents system overload, ensures no request is lost

**Trade-off**: Increased latency for retried requests

### 5. Configuration Hot-Reload

**Approach**: Periodic configuration reload without restart

**Implementation**:
- Config loader checks for file changes
- New requests use updated configuration
- In-flight requests complete with old configuration

**Why**: Zero-downtime configuration updates

**Trade-off**: Potential inconsistency during transition period

## Scaling Strategy

### Horizontal Scaling

**Current State**: Single instance with in-memory storage

**Production Approach**:
1. Replace in-memory storage with PostgreSQL/MongoDB
2. Deploy multiple instances behind load balancer
3. Shared database for state and idempotency
4. Distributed locking for critical sections

**Bottlenecks**:
- External dependency calls (solution: caching, circuit breakers)
- Database writes (solution: write batching, async processing)
- Rule evaluation (solution: rule caching, parallel evaluation)

### Vertical Scaling

**Optimizations**:
- Connection pooling for database
- Redis for idempotency cache
- Message queue for async processing
- CDN for static UI assets

### Performance Targets

| Metric | Target | Current |
|--------|--------|---------|
| Request throughput | 1000 req/sec | ~500 req/sec |
| P95 latency | <200ms | ~150ms |
| Availability | 99.9% | N/A (single instance) |

## Failure Scenarios & Handling

### 1. External Dependency Failure

**Scenario**: Credit bureau API is down

**Handling**:
- Retry with exponential backoff (3 attempts)
- If all retries fail, transition to manual review
- Log failure in audit trail
- Alert operations team

### 2. Partial Save Failure

**Scenario**: State update succeeds but audit log fails

**Handling**:
- Wrap in transaction (when using DB)
- Retry audit log write
- Alert on persistent failures
- Eventual consistency acceptable for audit logs

### 3. Duplicate Requests

**Scenario**: Network retry sends same request twice

**Handling**:
- Check idempotency key before processing
- Return cached result for duplicates
- Log duplicate attempt
- No side effects from duplicate

### 4. Invalid Configuration

**Scenario**: Admin uploads malformed workflow config

**Handling**:
- Validate configuration before applying
- Reject invalid configurations
- Keep previous valid configuration
- Return detailed validation errors

### 5. Request Timeout

**Scenario**: External call exceeds timeout

**Handling**:
- Cancel request after timeout
- Treat as transient failure
- Retry according to policy
- Fallback to manual review if retries exhausted

## Security Considerations

### Authentication & Authorization
**Current**: None (demo system)
**Production**: 
- JWT-based authentication
- Role-based access control (RBAC)
- API key management for service-to-service

### Data Protection
**Current**: No encryption
**Production**:
- TLS for data in transit
- Encryption at rest for sensitive data
- PII masking in logs

### Input Validation
**Current**: JSON Schema validation
**Production**: Add rate limiting, input sanitization, SQL injection prevention

## Monitoring & Observability

### Metrics to Track
- Request throughput (req/sec)
- Latency percentiles (P50, P95, P99)
- Error rates by type
- External dependency success rates
- Queue depths (manual review, retry)

### Logging Strategy
- Structured JSON logs
- Correlation IDs for request tracing
- Log levels: DEBUG, INFO, WARN, ERROR
- Centralized log aggregation (ELK stack)

### Alerting
- High error rate (>5%)
- External dependency failures
- Manual review queue depth
- System resource utilization

## Trade-offs Summary

| Decision | Benefit | Cost | Mitigation |
|----------|---------|------|------------|
| In-memory storage | Fast, simple | Data loss on restart | Add persistence layer |
| Synchronous processing | Easier debugging | Lower throughput | Add async job queue |
| JSON config | Easy to understand | Less flexible | Add config validation |
| Sequential rule eval | Predictable | Slower for many rules | Add parallel evaluation |
| Simulation mode | Easy testing | Not production-ready | Feature flag per environment |

## Future Enhancements

1. **Async Processing**: Message queue (RabbitMQ/Kafka) for high-volume workflows
2. **Caching Layer**: Redis for idempotency keys and frequently accessed data
3. **Circuit Breakers**: Prevent cascading failures from external dependencies
4. **Workflow Versioning**: Support multiple versions of same workflow
5. **GraphQL API**: More flexible querying for complex clients
6. **Real-time Updates**: WebSocket for live status updates
7. **Workflow Designer UI**: Visual workflow builder
8. **Advanced Rules**: ML-based decision support

## Assumptions

1. Request volumes are moderate (<10K req/sec)
2. External dependencies have reasonable SLAs
3. Manual review queue is monitored by humans
4. Configuration changes are infrequent
5. Audit logs can be eventually consistent
6. Single datacenter deployment initially
7. Workflows are acyclic (no infinite loops)
8. Request data fits in memory (<10MB per request)

## Component Dependencies

```
Orchestrator
├── ConfigLoader (no dependencies)
├── SchemaValidator (depends on AJV)
├── RulesEngine (no dependencies)
├── WorkflowEngine
│   ├── RulesEngine
│   ├── StateManager
│   ├── AuditLogger
│   └── ExternalService
├── StateManager (no dependencies)
├── AuditLogger (depends on Winston)
└── ExternalService (depends on simulation config)
```

**Dependency Injection**: All components injected into orchestrator for testability

## Error Handling Strategy

### Error Categories

1. **Client Errors (4xx)**
   - Invalid schema
   - Missing required fields
   - Invalid workflow name
   - Response: Immediate rejection with details

2. **Server Errors (5xx)**
   - External dependency failure
   - Database connection failure
   - Unexpected exceptions
   - Response: Retry or manual review

3. **Transient Errors**
   - Network timeouts
   - Rate limiting
   - Temporary unavailability
   - Response: Retry with backoff

### Error Recovery

- **Retry**: Exponential backoff for transient errors
- **Fallback**: Manual review when automation fails
- **Circuit Breaker**: Stop calling failing dependencies
- **Dead Letter Queue**: Store unprocessable requests

## Data Models

### Request State
```typescript
{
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
```

### Audit Log
```typescript
{
  id: string;
  requestId: string;
  timestamp: string;
  eventType: AuditEventType;
  actor: string;
  details: Record<string, any>;
}
```

### Workflow Configuration
```typescript
{
  workflowName: string;
  schema: JSONSchema;
  rules: Rule[];
  stages: Record<string, Stage>;
  externalDependencies: Record<string, ExternalDependency>;
}
```

## Configurability Deep Dive

### What Can Be Changed Without Code?

1. **Workflow Structure**
   - Add/remove stages
   - Change stage transitions
   - Modify stage actions

2. **Business Rules**
   - Add new rules
   - Modify thresholds
   - Change rule order
   - Update failure actions

3. **Validation Schema**
   - Add/remove fields
   - Change validation constraints
   - Update field types

4. **External Dependencies**
   - Add new services
   - Modify retry policies
   - Change timeout values
   - Update endpoints

5. **Simulation Scenarios**
   - Add test scenarios
   - Modify response data
   - Change failure probabilities

### Configuration Change Process

1. Edit JSON file in `config/workflows/`
2. System auto-reloads (if enabled)
3. New requests use updated config
4. No deployment needed
5. Validate changes via API test

## Testing Strategy

### Test Coverage

1. **Unit Tests**: Individual components (rules engine, state manager)
2. **Integration Tests**: Component interactions
3. **End-to-End Tests**: Full workflow execution
4. **Edge Case Tests**: Failures, retries, duplicates
5. **Performance Tests**: Load testing, stress testing

### Test Scenarios

- ✅ Happy path (all rules pass)
- ✅ Invalid input (schema validation)
- ✅ Duplicate requests (idempotency)
- ✅ External dependency failure
- ✅ Retry flow
- ✅ Manual review workflow
- ✅ Rule changes
- ✅ State history tracking
- ✅ Audit trail completeness

## Production Deployment Checklist

- [ ] Replace in-memory storage with PostgreSQL
- [ ] Add Redis for caching and idempotency
- [ ] Implement authentication (JWT)
- [ ] Add rate limiting
- [ ] Set up monitoring (Prometheus)
- [ ] Configure log aggregation (ELK)
- [ ] Add circuit breakers
- [ ] Implement health checks
- [ ] Set up CI/CD pipeline
- [ ] Configure auto-scaling
- [ ] Add distributed tracing
- [ ] Implement backup strategy
- [ ] Security audit
- [ ] Load testing
- [ ] Disaster recovery plan

## Conclusion

This architecture prioritizes configurability, auditability, and resilience. The modular design allows each component to evolve independently. The configuration-driven approach enables business users to modify workflows without engineering involvement. The comprehensive audit trail ensures compliance and debuggability.
