# Configuration Guide

This directory contains configuration files for the Workflow Decision Platform.

## Configuration Files

### Platform Configuration (`platform.json`)

Main platform settings including:
- Server configuration (port, host, API prefix)
- Storage settings (type, persistence)
- Idempotency configuration
- Audit logging settings
- Retry policies
- Performance tuning
- Workflow loading settings

### Workflow Configurations (`workflows/*.json`)

Each workflow is defined in a separate JSON file with:

#### Schema Definition
Defines the structure and validation rules for incoming requests using JSON Schema format.

#### Rules
Array of rules that evaluate request data:
- `mandatory`: Must pass for workflow to succeed
- `threshold`: Numeric comparisons against limits
- `conditional`: Branch based on conditions

Rule properties:
- `ruleId`: Unique identifier
- `type`: Rule type (mandatory, threshold, conditional)
- `condition`: Evaluation logic
- `onFailure`/`onMatch`: Stage to transition to
- `failureMessage`: Explanation for audit log

#### Stages
Workflow stages define the processing pipeline:
- `initial`: Entry point (validation, idempotency check)
- `evaluation`: Rules evaluation
- `success`: Terminal success state
- `reject`: Terminal rejection state
- `manual-review`: Pause for human decision
- `retry`: Retry with backoff

Stage properties:
- `name`: Stage identifier
- `actions`: Actions to perform
- `terminal`: Whether this ends the workflow
- `transitions`: Mapping of outcomes to next stages
- `maxRetries`: For retry stages
- `retryDelay`: Delay in seconds

#### External Dependencies
External services called during workflow execution:
- `endpoint`: Service URL
- `timeout`: Request timeout in milliseconds
- `retryPolicy`: Retry configuration
- `onFailure`: What to do if all retries fail

### Simulation Configuration (`simulation.json`)

Defines simulated responses for external dependencies:
- Enable/disable simulation mode
- Define scenarios with conditions
- Configure response data and delays
- Simulate failures and timeouts

## Example Workflows

### Loan Application (`loan-application.json`)
- Credit score validation
- Debt-to-income ratio calculation
- High-value loan review
- Employment stability check
- Credit bureau integration

### Claim Processing (`claim-processing.json`)
- Policy verification
- Auto-approval for small claims
- Fraud detection
- Large claim review
- Multiple external service calls

### Employee Onboarding (`employee-onboarding.json`)
- Background check verification
- Manager validation
- Start date validation
- Account provisioning
- Multi-step process with retries

## Adding New Workflows

1. Create a new JSON file in `config/workflows/`
2. Define the schema for request validation
3. Add rules for decision logic
4. Configure stages and transitions
5. Define external dependencies if needed
6. Add simulation scenarios in `simulation.json`
7. Restart the platform or wait for auto-reload

## Configuration Validation

The platform validates all configurations on startup:
- Schema correctness
- Rule references
- Stage transitions
- External dependency definitions

Invalid configurations will be rejected with detailed error messages.

## Environment-Specific Configuration

Use environment variables to override settings:
- `PLATFORM_PORT`: Server port
- `PLATFORM_ENV`: Environment (development, staging, production)
- `SIMULATION_ENABLED`: Enable/disable simulation mode
- `LOG_LEVEL`: Logging level

## Hot Reload

When `autoReload` is enabled in `platform.json`, the platform automatically reloads workflow configurations every 5 minutes without restart. New requests will use the updated configuration.
