import { AnalyticsService } from './AnalyticsService';
import { DataExportService } from './DataExportService';

interface ReportConfig {
  type: 'daily' | 'weekly' | 'monthly' | 'custom';
  startDate?: Date;
  endDate?: Date;
  metrics: string[];
  format: 'csv' | 'json' | 'pdf' | 'excel';
}

interface ReportData {
  title: string;
  period: string;
  generatedAt: Date;
  metrics: Record<string, any>;
  summary: string;
}

export class ReportingService {
  private analyticsService: AnalyticsService;
  private exportService: DataExportService;

  constructor() {
    this.analyticsService = new AnalyticsService();
    this.exportService = new DataExportService();
  }

  async generateReport(config: ReportConfig): Promise<Buffer> {
    const reportData = await this.collectReportData(config);
    const formattedData = this.formatReportData(reportData);
    
    return await this.exportService.exportData([formattedData], {
      format: config.format
    });
  }

  private async collectReportData(config: ReportConfig): Promise<ReportData> {
    const { startDate, endDate } = this.getDateRange(config.type, config.startDate, config.endDate);
    
    const metrics: Record<string, any> = {};
    
    for (const metric of config.metrics) {
      metrics[metric] = await this.getMetricData(metric, startDate, endDate);
    }

    return {
      title: `${config.type.charAt(0).toUpperCase() + config.type.slice(1)} Report`,
      period: `${startDate.toISOString()} - ${endDate.toISOString()}`,
      generatedAt: new Date(),
      metrics,
      summary: this.generateSummary(metrics)
    };
  }

  private getDateRange(type: string, customStart?: Date, customEnd?: Date): { startDate: Date; endDate: Date } {
    const endDate = new Date();
    let startDate = new Date();

    switch (type) {
      case 'daily':
        startDate.setDate(endDate.getDate() - 1);
        break;
      case 'weekly':
        startDate.setDate(endDate.getDate() - 7);
        break;
      case 'monthly':
        startDate.setMonth(endDate.getMonth() - 1);
        break;
      case 'custom':
        if (customStart && customEnd) {
          return { startDate: customStart, endDate: customEnd };
        }
        break;
    }

    return { startDate, endDate };
  }

  private async getMetricData(metric: string, startDate: Date, endDate: Date): Promise<any> {
    switch (metric) {
      case 'totalUsers':
        return await this.analyticsService.getTotalUsers(startDate, endDate);
      case 'totalActions':
        return await this.analyticsService.getTotalActions(startDate, endDate);
      case 'carbonOffset':
        return await this.analyticsService.getTotalCarbonOffset(startDate, endDate);
      case 'activeUsers':
        return await this.analyticsService.getActiveUsers(startDate, endDate);
      case 'revenue':
        return await this.analyticsService.getRevenue(startDate, endDate);
      default:
        return null;
    }
  }

  private formatReportData(data: ReportData): any {
    return {
      'Report Title': data.title,
      'Period': data.period,
      'Generated At': data.generatedAt.toISOString(),
      ...data.metrics,
      'Summary': data.summary
    };
  }

  private generateSummary(metrics: Record<string, any>): string {
    const summaryParts: string[] = [];
    
    Object.entries(metrics).forEach(([key, value]) => {
      if (typeof value === 'number') {
        summaryParts.push(`${key}: ${value.toLocaleString()}`);
      }
    });

    return summaryParts.join(', ');
  }

  async scheduleReport(config: ReportConfig, schedule: string): Promise<void> {
    // Implementation would use a job scheduler
    console.log(`Scheduled ${config.type} report with schedule: ${schedule}`);
  }

  async getReportHistory(limit: number = 10): Promise<any[]> {
    // Implementation would fetch from database
    return [];
  }

  async generateImpactReport(userId: string): Promise<Buffer> {
    const userImpact = await this.analyticsService.getUserImpact(userId);
    
    const reportData = {
      userId,
      totalCarbonSaved: userImpact.totalCarbonSaved,
      actionsCompleted: userImpact.actionsCompleted,
      challengesWon: userImpact.challengesWon,
      rank: userImpact.rank,
      generatedAt: new Date()
    };

    return await this.exportService.exportData([reportData], {
      format: 'pdf'
    });
  }

  async generateChallengeReport(challengeId: string): Promise<Buffer> {
    // Fetch challenge data
    const challengeData = await this.getChallengeData(challengeId);
    
    return await this.exportService.exportData([challengeData], {
      format: 'pdf'
    });
  }

  private async getChallengeData(challengeId: string): Promise<any> {
    // Implementation would fetch from database
    return {};
  }
}
