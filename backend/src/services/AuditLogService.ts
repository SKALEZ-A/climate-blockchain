import { EventEmitter } from 'events';

interface AuditLogEntry {
  id: string;
  timestamp: Date;
  userId: string;
  action: string;
  resource: string;
  resourceId: string;
  changes?: any;
  metadata?: any;
  ipAddress?: string;
  userAgent?: string;
}

export class AuditLogService extends EventEmitter {
  private logs: AuditLogEntry[];
  private maxLogs: number = 10000;

  constructor() {
    super();
    this.logs = [];
  }

  log(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): void {
    const logEntry: AuditLogEntry = {
      id: this.generateId(),
      timestamp: new Date(),
      ...entry
    };

    this.logs.push(logEntry);
    
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    this.emit('log', logEntry);
  }

  async getUserLogs(userId: string, limit: number = 100): Promise<AuditLogEntry[]> {
    return this.logs
      .filter(log => log.userId === userId)
      .slice(-limit)
      .reverse();
  }

  async getResourceLogs(resource: string, resourceId: string, limit: number = 100): Promise<AuditLogEntry[]> {
    return this.logs
      .filter(log => log.resource === resource && log.resourceId === resourceId)
      .slice(-limit)
      .reverse();
  }

  async getLogsByAction(action: string, limit: number = 100): Promise<AuditLogEntry[]> {
    return this.logs
      .filter(log => log.action === action)
      .slice(-limit)
      .reverse();
  }

  async getLogsByDateRange(startDate: Date, endDate: Date): Promise<AuditLogEntry[]> {
    return this.logs.filter(log => 
      log.timestamp >= startDate && log.timestamp <= endDate
    );
  }

  async searchLogs(query: Partial<AuditLogEntry>): Promise<AuditLogEntry[]> {
    return this.logs.filter(log => {
      return Object.entries(query).every(([key, value]) => {
        return log[key as keyof AuditLogEntry] === value;
      });
    });
  }

  async getRecentLogs(limit: number = 100): Promise<AuditLogEntry[]> {
    return this.logs.slice(-limit).reverse();
  }

  async exportLogs(format: 'json' | 'csv'): Promise<string> {
    if (format === 'json') {
      return JSON.stringify(this.logs, null, 2);
    } else {
      const headers = ['id', 'timestamp', 'userId', 'action', 'resource', 'resourceId'];
      const rows = this.logs.map(log => 
        headers.map(h => log[h as keyof AuditLogEntry]).join(',')
      );
      return [headers.join(','), ...rows].join('\n');
    }
  }

  clearOldLogs(daysToKeep: number): number {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    
    const initialLength = this.logs.length;
    this.logs = this.logs.filter(log => log.timestamp >= cutoffDate);
    
    return initialLength - this.logs.length;
  }

  getStatistics(): any {
    const actionCounts: Record<string, number> = {};
    const userCounts: Record<string, number> = {};
    const resourceCounts: Record<string, number> = {};

    this.logs.forEach(log => {
      actionCounts[log.action] = (actionCounts[log.action] || 0) + 1;
      userCounts[log.userId] = (userCounts[log.userId] || 0) + 1;
      resourceCounts[log.resource] = (resourceCounts[log.resource] || 0) + 1;
    });

    return {
      totalLogs: this.logs.length,
      actionCounts,
      userCounts,
      resourceCounts,
      oldestLog: this.logs[0]?.timestamp,
      newestLog: this.logs[this.logs.length - 1]?.timestamp
    };
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
