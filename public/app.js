// Detect API base URL - use current host if available
const API_BASE = window.location.hostname === 'localhost' 
  ? `http://localhost:3000/api/v1`
  : `${window.location.protocol}//${window.location.host}/api/v1`;

const examples = {
  'loan-application': {
    applicantId: 'ABCD1234',
    amount: 50000,
    creditScore: 750,
    income: 100000,
    employmentYears: 5
  },
  'claim-processing': {
    claimId: 'CLM-1234567890',
    policyNumber: 'POL-12345678',
    claimAmount: 3000,
    claimType: 'auto',
    incidentDate: '2026-03-01',
    description: 'Minor vehicle damage'
  },
  'employee-onboarding': {
    employeeId: 'EMP123456',
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@example.com',
    department: 'engineering',
    startDate: '2026-04-01',
    position: 'Software Engineer',
    managerId: 'EMP654321',
    backgroundCheckCompleted: true
  }
};

document.getElementById('requestForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const workflow = document.getElementById('workflow').value;
  const idempotencyKey = document.getElementById('idempotencyKey').value;
  const requestData = document.getElementById('requestData').value;

  try {
    const data = JSON.parse(requestData);
    
    const headers = {
      'Content-Type': 'application/json'
    };
    
    if (idempotencyKey) {
      headers['X-Idempotency-Key'] = idempotencyKey;
    }

    console.log('Sending request to:', `${API_BASE}/process`);
    
    const response = await fetch(`${API_BASE}/process`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        workflowName: workflow,
        data
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    displayResponse(result, true);
  } catch (error) {
    console.error('Request failed:', error);
    displayError(`Failed to submit request: ${error.message}`);
  }
});

document.getElementById('loadExample').addEventListener('click', () => {
  const workflow = document.getElementById('workflow').value;
  if (workflow && examples[workflow]) {
    document.getElementById('requestData').value = JSON.stringify(examples[workflow], null, 2);
  }
});

document.getElementById('workflow').addEventListener('change', (e) => {
  const workflow = e.target.value;
  if (workflow && examples[workflow]) {
    document.getElementById('requestData').value = JSON.stringify(examples[workflow], null, 2);
  }
});

document.getElementById('checkStatus').addEventListener('click', async () => {
  const requestId = document.getElementById('statusRequestId').value;
  if (!requestId) {
    document.getElementById('statusResult').innerHTML = `<div class="error">Please enter a request ID</div>`;
    return;
  }

  try {
    console.log('Fetching status for:', requestId);
    const response = await fetch(`${API_BASE}/status/${requestId}`);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const result = await response.json();
    document.getElementById('statusResult').innerHTML = formatState(result);
  } catch (error) {
    console.error('Status fetch failed:', error);
    document.getElementById('statusResult').innerHTML = `<div class="error">Failed to fetch status: ${error.message}</div>`;
  }
});

document.getElementById('getAudit').addEventListener('click', async () => {
  const requestId = document.getElementById('auditRequestId').value;
  if (!requestId) {
    document.getElementById('auditResult').innerHTML = `<div class="error">Please enter a request ID</div>`;
    return;
  }

  try {
    console.log('Fetching audit logs for:', requestId);
    const response = await fetch(`${API_BASE}/audit/${requestId}`);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const result = await response.json();
    document.getElementById('auditResult').innerHTML = formatAuditLogs(result.logs);
  } catch (error) {
    console.error('Audit fetch failed:', error);
    document.getElementById('auditResult').innerHTML = `<div class="error">Failed to fetch audit logs: ${error.message}</div>`;
  }
});

document.getElementById('loadManualReview').addEventListener('click', async () => {
  try {
    console.log('Fetching manual review queue');
    const response = await fetch(`${API_BASE}/manual-review`);
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    const result = await response.json();
    document.getElementById('manualReviewQueue').innerHTML = formatManualReviewQueue(result.requests);
  } catch (error) {
    console.error('Manual review fetch failed:', error);
    document.getElementById('manualReviewQueue').innerHTML = `<div class="error">Failed to fetch manual review queue: ${error.message}</div>`;
  }
});

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const tabName = btn.dataset.tab;
    
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    
    btn.classList.add('active');
    document.getElementById(`${tabName}-tab`).classList.add('active');
  });
});

function displayResponse(result, success) {
  const container = document.getElementById('response');
  
  if (success) {
    container.innerHTML = `
      <div class="success">Request processed successfully</div>
      <h3>Decision</h3>
      <p><strong>Request ID:</strong> ${result.requestId}</p>
      <p><strong>Status:</strong> <span class="status-badge status-${result.status}">${result.status}</span></p>
      <p><strong>Stage:</strong> ${result.stage}</p>
      <p><strong>Outcome:</strong> ${result.decision.outcome}</p>
      <p><strong>Reason:</strong> ${result.decision.reason}</p>
      
      <h3>Explanation</h3>
      <p><strong>Reasoning:</strong> ${result.explanation.reasoning}</p>
      <p><strong>Rules Evaluated:</strong> ${result.explanation.rulesEvaluated.length}</p>
      <p><strong>External Calls:</strong> ${result.explanation.externalCallsMade.join(', ') || 'None'}</p>
      
      <h3>Full Response</h3>
      <pre>${JSON.stringify(result, null, 2)}</pre>
    `;
  } else {
    container.innerHTML = `<div class="error">${result.error || 'Request failed'}</div>`;
  }
}

function displayError(message) {
  document.getElementById('response').innerHTML = `<div class="error">${message}</div>`;
}

function formatState(state) {
  return `
    <h3>Request State</h3>
    <p><strong>Request ID:</strong> ${state.requestId}</p>
    <p><strong>Workflow:</strong> ${state.workflowName}</p>
    <p><strong>Status:</strong> <span class="status-badge status-${state.status}">${state.status}</span></p>
    <p><strong>Current Stage:</strong> ${state.currentStage}</p>
    <p><strong>Retry Count:</strong> ${state.retryCount}</p>
    <p><strong>Created:</strong> ${new Date(state.createdAt).toLocaleString()}</p>
    <p><strong>Updated:</strong> ${new Date(state.updatedAt).toLocaleString()}</p>
    
    <h3>Change History</h3>
    <pre>${JSON.stringify(state.history, null, 2)}</pre>
  `;
}

function formatAuditLogs(logs) {
  if (!logs || logs.length === 0) {
    return '<p class="placeholder">No audit logs found</p>';
  }

  const logItems = logs.map(log => `
    <div style="border-bottom: 1px solid #e9ecef; padding: 15px 0;">
      <p><strong>Event:</strong> ${log.eventType}</p>
      <p><strong>Time:</strong> ${new Date(log.timestamp).toLocaleString()}</p>
      <p><strong>Actor:</strong> ${log.actor}</p>
      <pre>${JSON.stringify(log.details, null, 2)}</pre>
    </div>
  `).join('');

  return `<h3>Audit Trail (${logs.length} events)</h3>${logItems}`;
}

function formatManualReviewQueue(requests) {
  if (!requests || requests.length === 0) {
    return '<p class="placeholder">No requests in manual review</p>';
  }

  const items = requests.map(req => `
    <div style="border: 1px solid #e9ecef; padding: 15px; margin-bottom: 15px; border-radius: 4px;">
      <p><strong>Request ID:</strong> ${req.requestId}</p>
      <p><strong>Workflow:</strong> ${req.workflowName}</p>
      <p><strong>Stage:</strong> ${req.currentStage}</p>
      <p><strong>Created:</strong> ${new Date(req.createdAt).toLocaleString()}</p>
      <button onclick="approveRequest('${req.requestId}')" class="btn-primary" style="margin-right: 10px;">Approve</button>
      <button onclick="rejectRequest('${req.requestId}')" class="btn-secondary">Reject</button>
    </div>
  `).join('');

  return `<h3>Manual Review Queue (${requests.length})</h3>${items}`;
}

async function approveRequest(requestId) {
  try {
    console.log('Approving request:', requestId);
    const response = await fetch(`${API_BASE}/manual-review/${requestId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision: 'approve',
        reviewer: 'web-ui-user',
        notes: 'Approved via web UI'
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    alert(`Request ${requestId} approved`);
    document.getElementById('loadManualReview').click();
  } catch (error) {
    console.error('Approve failed:', error);
    alert(`Error approving request: ${error.message}`);
  }
}

async function rejectRequest(requestId) {
  try {
    console.log('Rejecting request:', requestId);
    const response = await fetch(`${API_BASE}/manual-review/${requestId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        decision: 'reject',
        reviewer: 'web-ui-user',
        notes: 'Rejected via web UI'
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const result = await response.json();
    alert(`Request ${requestId} rejected`);
    document.getElementById('loadManualReview').click();
  } catch (error) {
    console.error('Reject failed:', error);
    alert(`Error rejecting request: ${error.message}`);
  }
}
