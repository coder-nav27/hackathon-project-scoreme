import { Router, Request, Response } from 'express';
import { WorkflowOrchestrator } from '../orchestrator';
import { WorkflowRequest } from '../types';

export function createRouter(orchestrator: WorkflowOrchestrator): Router {
  const router = Router();

  // Submit workflow request
  router.post('/process', async (req: Request, res: Response) => {
    try {
      const workflowRequest: WorkflowRequest = {
        workflowName: req.body.workflowName,
        data: req.body.data,
        idempotencyKey: req.headers['x-idempotency-key'] as string,
        metadata: req.body.metadata
      };

      const response = await orchestrator.processRequest(workflowRequest);
      
      res.status(200).json(response);
    } catch (error: any) {
      res.status(400).json({
        error: error.message,
        details: error.details || {}
      });
    }
  });

  // Get request status
  router.get('/status/:requestId', (req: Request, res: Response) => {
    try {
      const { requestId } = req.params;
      const state = orchestrator.getRequestStatus(requestId);
      
      if (!state) {
        return res.status(404).json({ error: 'Request not found' });
      }

      res.status(200).json(state);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get audit logs
  router.get('/audit/:requestId', (req: Request, res: Response) => {
    try {
      const { requestId } = req.params;
      const logs = orchestrator.getAuditLogs(requestId);
      
      res.status(200).json({ requestId, logs });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Get all requests in manual review
  router.get('/manual-review', (req: Request, res: Response) => {
    try {
      const requests = orchestrator.getManualReviewRequests();
      res.status(200).json({ requests });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Submit manual decision
  router.post('/manual-review/:requestId', async (req: Request, res: Response) => {
    try {
      const { requestId } = req.params;
      const { decision, reviewer, notes } = req.body;

      const response = await orchestrator.submitManualDecision(
        requestId,
        decision,
        reviewer,
        notes
      );

      res.status(200).json(response);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Health check
  router.get('/health', (req: Request, res: Response) => {
    res.status(200).json({ status: 'healthy', timestamp: new Date().toISOString() });
  });

  return router;
}
