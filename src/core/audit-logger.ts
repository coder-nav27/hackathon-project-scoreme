import { AuditLog, AuditEventType } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { Logger } from 'winston';

export class AuditLogger {
  private logs: AuditLog[] = [];
  private logger: Logger;

  constructor(logger: Logger) {
    this.logger = logger;
  }

  log(
    requestId: string,
    eventType: AuditEventType,
    actor: string,
    details: Record<string, any>,
    metadata?: Record<string, any>
  ): AuditLog {
    const auditLog: AuditLog = {
      id: uuidv4(),
      requestId,
      timestamp: new Date().toISOString(),
      eventType,
      actor,
      details,
      metadata
    };

    this.logs.push(auditLog);
    
    this.logger.info('Audit Log', {
      auditId: auditLog.id,
      requestId,
      eventType,
      actor,
      details
    });

    return auditLog;
  }

  getLogsByRequestId(requestId: string): AuditLog[] {
    return this.logs.filter(log => log.requestId === requestId);
  }

  getAllLogs(): AuditLog[] {
    return this.logs;
  }

  getLogsByEventType(eventType: AuditEventType): AuditLog[] {
    return this.logs.filter(log => log.eventType === eventType);
  }
}
