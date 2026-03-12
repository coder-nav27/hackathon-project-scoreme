#!/bin/bash

# CLI Testing Script for Workflow Decision Platform

BASE_URL="http://localhost:3000/api/v1"

echo "╔════════════════════════════════════════════════════════════╗"
echo "║   Workflow Decision Platform - CLI Test Suite             ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Test 1: Happy Path
echo "TEST 1: Happy Path - Loan Approved"
echo "-----------------------------------"
RESPONSE=$(curl -s -X POST $BASE_URL/process \
  -H "Content-Type: application/json" \
  -d '{
    "workflowName": "loan-application",
    "data": {
      "applicantId": "ABCD1234",
      "amount": 50000,
      "creditScore": 750,
      "income": 100000,
      "employmentYears": 5
    }
  }')

echo "$RESPONSE" | jq '.'
REQUEST_ID=$(echo "$RESPONSE" | jq -r '.requestId')
echo "✓ Request ID: $REQUEST_ID"
echo ""

# Test 2: Invalid Input
echo "TEST 2: Invalid Input - Schema Validation"
echo "------------------------------------------"
curl -s -X POST $BASE_URL/process \
  -H "Content-Type: application/json" \
  -d '{
    "workflowName": "loan-application",
    "data": {
      "applicantId": "INVALID",
      "amount": -1000
    }
  }' | jq '.'
echo ""

# Test 3: Idempotency
echo "TEST 3: Idempotency - Duplicate Request"
echo "----------------------------------------"
echo "First request:"
FIRST=$(curl -s -X POST $BASE_URL/process \
  -H "Content-Type: application/json" \
  -H "X-Idempotency-Key: test-key-123" \
  -d '{
    "workflowName": "loan-application",
    "data": {
      "applicantId": "WXYZ5678",
      "amount": 40000,
      "creditScore": 720,
      "income": 90000
    }
  }')

FIRST_ID=$(echo "$FIRST" | jq -r '.requestId')
echo "Request ID: $FIRST_ID"

echo "Second request (same key):"
SECOND=$(curl -s -X POST $BASE_URL/process \
  -H "Content-Type: application/json" \
  -H "X-Idempotency-Key: test-key-123" \
  -d '{
    "workflowName": "loan-application",
    "data": {
      "applicantId": "WXYZ5678",
      "amount": 40000,
      "creditScore": 720,
      "income": 90000
    }
  }')

SECOND_ID=$(echo "$SECOND" | jq -r '.requestId')
echo "Request ID: $SECOND_ID"

if [ "$FIRST_ID" == "$SECOND_ID" ]; then
  echo "✓ Idempotency working: Same request ID returned"
else
  echo "✗ Idempotency failed: Different request IDs"
fi
echo ""

# Test 4: Get Status
echo "TEST 4: Get Request Status"
echo "--------------------------"
if [ ! -z "$REQUEST_ID" ]; then
  curl -s -X GET $BASE_URL/status/$REQUEST_ID | jq '.'
fi
echo ""

# Test 5: Get Audit Logs
echo "TEST 5: Get Audit Logs"
echo "----------------------"
if [ ! -z "$REQUEST_ID" ]; then
  curl -s -X GET $BASE_URL/audit/$REQUEST_ID | jq '.'
fi
echo ""

# Test 6: Manual Review
echo "TEST 6: Manual Review - High Value Loan"
echo "----------------------------------------"
MANUAL_RESPONSE=$(curl -s -X POST $BASE_URL/process \
  -H "Content-Type: application/json" \
  -d '{
    "workflowName": "loan-application",
    "data": {
      "applicantId": "MNOP7890",
      "amount": 600000,
      "creditScore": 780,
      "income": 250000
    }
  }')

echo "$MANUAL_RESPONSE" | jq '.'
MANUAL_ID=$(echo "$MANUAL_RESPONSE" | jq -r '.requestId')
echo ""

echo "TEST 7: Get Manual Review Queue"
echo "--------------------------------"
curl -s -X GET $BASE_URL/manual-review | jq '.'
echo ""

echo "╔════════════════════════════════════════════════════════════╗"
echo "║   Test Suite Complete                                      ║"
echo "╚════════════════════════════════════════════════════════════╝"
