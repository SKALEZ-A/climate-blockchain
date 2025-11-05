import { EventEmitter } from 'events';

interface Metric {
  name: string;
  value: number;
  timestamp: Date;
  tags?: Record<string, string>;
}

interface Alert {
  id: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  message: string;
  timestamp: Date;
  resolved: boolean;
}

interface HealthCheck {
  service: string;
  status: 'healthy' | 'degraded' | 'unhealthy';
  lastCheck: Date;
  responseTime: number;
  details?: any;
}

export class MonitoringService extends EventEmitter {
  private metrics: Map<string, Metric[]>;
  private alerts: Alert[];
  private healthChecks: Map<string, HealthCheck>;
  private thresholds: Map<string, number>;

  constructor() {
    super();
    this.metrics = new Map();
    this.alerts = [];
    this.healthChecks = new Map();
    this.thresholds = new Map();
    this.initializeThresholds();
  }

  private initializeThresholds(): void {
    this.thresholds.set('cpu_usage', 80);
    this.thresholds.set('memory_usage', 85);
    this.thresholds.set('disk_usage', 90);
    this.thresholds.set('response_time', 1000);
    this.thresholds.set('error_rate', 5);
  }

  recordMetric(name: string, value: number, tags?: Record<string, string>): void {
    const metric: Metric = {
      name,
      value,
      timestamp: new Date(),
      tags
    };

    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }

    const metricsList = this.metrics.get(name)!;
    metricsList.push(metric);

    if (metricsList.length > 1000) {
      metricsList.shift();
    }

    this.checkThreshold(name, value);
    this.emit('metric', metric);
  }

  private checkThreshold(name: string, value: number): void {
    const threshold = this.thresholds.get(name);
    if (threshold && value > threshold) {
      this.createAlert('warning', `${name} exceeded threshold: ${value} > ${threshold}`);
    }
  }

  createAlert(severity: Alert['severity'], message: string): string {
    const alert: Alert = {
      id: this.generateId(),
      severity,
      message,
      timestamp: new Date(),
      resolved: false
    };

    this.alerts.push(alert);
    this.emit('alert', alert);
    return alert.id;
  }

  resolveAlert(id: string): boolean {
    const alert = this.alerts.find(a => a.id === id);
    if (alert) {
      alert.resolved = true;
      this.emit('alertResolved', alert);
      return true;
    }
    return false;
  }

  getMetrics(name: string, limit: number = 100): Metric[] {
    const metrics = this.metrics.get(name) || [];
    return metrics.slice(-limit);
  }

  getAggregatedMetrics(name: string, interval: 'minute' | 'hour' | 'day'): any[] {
    const metrics = this.metrics.get(name) || [];
    const intervalMs = this.getIntervalMs(interval);
    const aggregated: Map<number, { sum: number; count: number }> = new Map();

    metrics.forEach(metric => {
      const bucket = Math.floor(metric.timestamp.getTime() / intervalMs) * intervalMs;
      const existing = aggregated.get(bucket) || { sum: 0, count: 0 };
      existing.sum += metric.value;
      existing.count += 1;
      aggregated.set(bucket, existing);
    });

    return Array.from(aggregated.entries()).map(([timestamp, data]) => ({
      timestamp: new Date(timestamp),
      average: data.sum / data.count,
      count: data.count
    }));
  }

  private getIntervalMs(interval: 'minute' | 'hour' | 'day'): number {
    switch (interval) {
      case 'minute': return 60 * 1000;
      case 'hour': return 60 * 60 * 1000;
      case 'day': return 24 * 60 * 60 * 1000;
    }
  }

  async performHealthCheck(service: string, checkFn: () => Promise<any>): Promise<HealthCheck> {
    const startTime = Date.now();
    let status: HealthCheck['status'] = 'healthy';
    let details: any = null;

    try {
      details = await checkFn();
      const responseTime = Date.now() - startTime;
      
      if (responseTime > 5000) {
        status = 'degraded';
      }
    } catch (error) {
      status = 'unhealthy';
      details = { error: (error as Error).message };
    }

    const healthCheck: HealthCheck = {
      service,
      status,
      lastCheck: new Date(),
      responseTime: Date.now() - startTime,
      details
    };

    this.healthChecks.set(service, healthCheck);
    this.emit('healthCheck', healthCheck);

    if (status === 'unhealthy') {
      this.createAlert('error', `Health check failed for ${service}`);
    }

    return healthCheck;
  }

  getHealthCheck(service: string): HealthCheck | undefined {
    return this.healthChecks.get(service);
  }

  getAllHealthChecks(): HealthCheck[] {
    return Array.from(this.healthChecks.values());
  }

  getSystemHealth(): { status: string; services: HealthCheck[] } {
    const services = this.getAllHealthChecks();
    const unhealthyCount = services.filter(s => s.status === 'unhealthy').length;
    const degradedCount = services.filter(s => s.status === 'degraded').length;

    let status = 'healthy';
    if (unhealthyCount > 0) {
      status = 'unhealthy';
    } else if (degradedCount > 0) {
      status = 'degraded';
    }

    return { status, services };
  }

  getAlerts(resolved: boolean = false): Alert[] {
    return this.alerts.filter(a => a.resolved === resolved);
  }

  getMetricsSummary(): any {
    const summary: any = {};
    
    this.metrics.forEach((metrics, name) => {
      const values = metrics.map(m => m.value);
      summary[name] = {
        count: values.length,
        min: Math.min(...values),
        max: Math.max(...values),
        avg: values.reduce((a, b) => a + b, 0) / values.length,
        latest: values[values.length - 1]
      };
    });

    return summary;
  }

  clearOldMetrics(daysToKeep: number): void {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    this.metrics.forEach((metrics, name) => {
      const filtered = metrics.filter(m => m.timestamp >= cutoffDate);
      this.metrics.set(name, filtered);
    });
  }

  setThreshold(metric: string, value: number): void {
    this.thresholds.set(metric, value);
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
