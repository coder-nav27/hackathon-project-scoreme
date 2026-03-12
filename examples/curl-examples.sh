#!/bin/bash

# Workflow Decision Platform - API Examples

BASE_URL="http://localhost:3000/api/v1"

echo "=== Health Check ==="
curl -X GET $BASE_URL/health
echo -e "\n"

echo "=== Submit Loan Application (Approved) ==="
curl -X POST $BASE_URL/process \
  -H "Content-Type: application/json" \
  -H "X-Idempotency-Key: loan-001" \
  -d '{
    "workflowName": "loan-application",
    "data": {
      "applicantId": "ABCD1234",
      "amount": 50000,
      "creditScore": 750,
      "income": 100000,
      "employmentYears": 5
    }
  }'
echo -e "\n"

echo "=== Submit Loan Application (Rejected - Low Credit) ==="
curl -X POST $BASE_URL/process \
  -H "Content-Type: application/json" \
  -d '{
    "workflowName": "loan-application",
    "data": {
      "applicantId": "WXYZ5678",
      "amount": 50000,
      "creditScore": 620,
      "income": 80000
    }
  }'
echo -e "\n"

echo "=== Submit Loan Application (Manual Review - High Amount) ==="
curl -X POST $BASE_URL/process \
  -H "Content-Type: application/json" \
  -d '{
    "workflowName": "loan-application",
    "data": {
      "applicantId": "EFGH9012",
      "amount": 600000,
      "creditScore": 780,
      "income": 250000
    }
  }'
echo -e "\n"

echo "=== Submit Claim (Auto-Approved) ==="
curl -X POST $BASE_URL/process \
  -H "Content-Type: application/json" \
  -d '{
    "workflowName": "claim-processing",
    "data": {
      "claimId": "CLM-1234567890",
      "policyNumber": "POL-12345678",
      "claimAmount": 3000,
      "claimType": "auto",
      "incidentDate": "2026-03-01",
      "description": "Minor fender bender"
    }
  }'
echo -e "\n"

echo "=== Get Request Status ==="
echo "Replace REQUEST_ID with actual ID from previous response"
# curl -X GET $BASE_URL/status/REQUEST_ID
echo -e "\n"

echo "=== Get Audit Logs ==="
echo "Replace REQUEST_ID with actual ID"
# curl -X GET $BASE_URL/audit/REQUEST_ID
echo -e "\n"

echo "=== Get Manual Review Queue ==="
curl -X GET $BASE_URL/manual-review
echo -e "\n"

echo "=== Submit Manual Decision (Approve) ==="
echo "Replace REQUEST_ID with actual ID"
# curl -X POST $BASE_URL/manual-review/REQUEST_ID \
#   -H "Content-Type: application/json" \
#   -d '{
#     "decision": "approve",
#     "reviewer": "john.doe@example.com",
#     "notes": "Verified documentation"
#   }'
echo -e "\n"

echo "=== Duplicate Request (Same Idempotency Key) ==="
curl -X POST $BASE_URL/process \
  -H "Content-Type: application/json" \
  -H "X-Idempotency-Key: loan-001" \
  -d '{
    "workflowName": "loan-application",
    "data": {
      "applicantId": "ABCD1234",
      "amount": 50000,
      "creditScore": 750,
      "income": 100000
    }
  }'
echo -e "\n"
