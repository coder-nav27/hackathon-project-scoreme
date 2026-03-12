import { StateRecord, WorkflowStatus, StateChange } from '../types';
import { v4 as uuidv4 } from 'uuid';

export class StateManager {
  private states: Map<string, StateRecord> = new Map();
  private idempotencyMap: Map<string, string> = new Map();

  createState(workflowName: string, data: Record<string, any>, idempotencyKey?: string): StateRecord {
    const requestId = uuidv4();
    const now = new Date().toISOString();

    const state: StateRecord = {
      requestId,
      workflowName,
      status: WorkflowStatus.PENDING,
      currentStage: 'initial',
      data,
      history: [],
      createdAt: now,
      updatedAt: now,
      retryCount: 0
    };

    this.states.set(requestId, state);

    if (idempotencyKey) {
      this.idempotencyMap.set(idempotencyKey, requestId);
    }

    return state;
  }

  getState(requestId: string): StateRecord | undefined {
    return this.states.get(requestId);
  }

  getStateByIdempotencyKey(idempotencyKey: string): StateRecord | undefined {
    const requestId = this.idempotencyMap.get(idempotencyKey);
    return requestId ? this.states.get(requestId) : undefined;
  }

  updateState(
    requestId: string,
    updates: Partial<StateRecord>,
    reason: string,
    triggeredBy: string
  ): StateRecord {
    const state = this.states.get(requestId);
    if (!state) {
      throw new Error(`State not found for requestId: ${requestId}`);
    }

    const change: StateChange = {
      timestamp: new Date().toISOString(),
      fromStage: state.currentStage,
      toStage: updates.currentStage || state.currentStage,
      fromStatus: state.status,
      toStatus: updates.status || state.status,
      reason,
      triggeredBy
    };

    const updatedState: StateRecord = {
      ...state,
      ...updates,
      history: [...state.history, change],
      updatedAt: new Date().toISOString()
    };

    this.states.set(requestId, updatedState);
    return updatedState;
  }

  incrementRetryCount(requestId: string): number {
    const state = this.states.get(requestId);
    if (!state) {
      throw new Error(`State not found for requestId: ${requestId}`);
    }

    state.retryCount += 1;
    state.updatedAt = new Date().toISOString();
    this.states.set(requestId, state);
    
    return state.retryCount;
  }

  getAllStates(): StateRecord[] {
    return Array.from(this.states.values());
  }

  getStatesByStatus(status: WorkflowStatus): StateRecord[] {
    return Array.from(this.states.values()).filter(s => s.status === status);
  }
}
