import { EventEmitter } from 'events';

export interface AnalyticsEvent {
  userId?: string;
  sessionId?: string;
  eventName: string;
  eventType: EventType;
  properties: Record<string, any>;
  timestamp: Date;
  metadata?: {
    userAgent?: string;
    ipAddress?: string;
    location?: string;
    device?: string;
  };
}

export enum EventType {
  PAGE_VIEW = 'page_view',
  USER_ACTION = 'user_action',
  TRANSACTION = 'transaction',
  ERROR = 'error',
  PERFORMANCE = 'performance',
  CUSTOM = 'custom',
}

export interface UserMetrics {
  userId: string;
  totalActions: number;
  totalCarbonOffset: number;
  totalRewards: number;
  totalNFTs: number;
  engagementScore: number;
  lastActive: Date;
  joinedAt: Date;
}

export interface PlatformMetrics {
  totalUsers: number;
  activeUsers: number;
  totalCarbonOffset: number;
  totalTransactions: number;
  totalRewardsDistributed: number;
  averageEngagement: number;
  growthRate: number;
}

class AnalyticsService extends EventEmitter {
  private events: AnalyticsEvent[] = [];
  private userMetrics: Map<string, UserMetrics> = new Map();
  private sessionData: Map<string, any> = new Map();

  constructor() {
    super();
    this.initializeAnalytics();
  }

  private initializeAnalytics(): void {
    // Initialize analytics providers (Google Analytics, Mixpanel, etc.)
    console.log('Analytics service initialized');
  }

  /**
   * Tracks an analytics event
   */
  async trackEvent(event: Omit<AnalyticsEvent, 'timestamp'>): Promise<void> {
    const fullEvent: AnalyticsEvent = {
      ...event,
      timestamp: new Date(),
    };

    this.events.push(fullEvent);
    this.emit('event:tracked', fullEvent);

    // Send to analytics providers
    await this.sendToProviders(fullEvent);

    // Update user metrics if userId is present
    if (event.userId) {
      await this.updateUserMetrics(event.userId, fullEvent);
    }
  }

  /**
   * Tracks a page view
   */
  async trackPageView(
    userId: string | undefined,
    page: string,
    properties: Record<string, any> = {}
  ): Promise<void> {
    await this.trackEvent({
      userId,
      eventName: 'page_view',
      eventType: EventType.PAGE_VIEW,
      properties: {
        page,
        ...properties,
      },
    });
  }

  /**
   * Tracks a user action
   */
  async trackUserAction(
    userId: string,
    action: string,
    properties: Record<string, any> = {}
  ): Promise<void> {
    await this.trackEvent({
      userId,
      eventName: action,
      eventType: EventType.USER_ACTION,
      properties,
    });
  }

  /**
   * Tracks a transaction
   */
  async trackTransaction(
    userId: string,
    transactionType: string,
    amount: number,
    properties: Record<string, any> = {}
  ): Promise<void> {
    await this.trackEvent({
      userId,
      eventName: 'transaction',
      eventType: EventType.TRANSACTION,
      properties: {
        transactionType,
        amount,
        ...properties,
      },
    });
  }

  /**
   * Tracks an error
   */
  async trackError(
    error: Error,
    userId?: string,
    context: Record<string, any> = {}
  ): Promise<void> {
    await this.trackEvent({
      userId,
      eventName: 'error',
      eventType: EventType.ERROR,
      properties: {
        errorMessage: error.message,
        errorStack: error.stack,
        ...context,
      },
    });
  }

  /**
   * Tracks performance metrics
   */
  async trackPerformance(
    metricName: string,
    value: number,
    properties: Record<string, any> = {}
  ): Promise<void> {
    await this.trackEvent({
      eventName: metricName,
      eventType: EventType.PERFORMANCE,
      properties: {
        value,
        ...properties,
      },
    });
  }

  /**
   * Sends event to analytics providers
   */
  private async sendToProviders(event: AnalyticsEvent): Promise<void> {
    // Send to Google Analytics
    if (process.env.GA_TRACKING_ID) {
      await this.sendToGoogleAnalytics(event);
    }

    // Send to Mixpanel
    if (process.env.MIXPANEL_TOKEN) {
      await this.sendToMixpanel(event);
    }

    // Send to custom analytics endpoint
    if (process.env.ANALYTICS_ENDPOINT) {
      await this.sendToCustomEndpoint(event);
    }
  }

  /**
   * Sends event to Google Analytics
   */
  private async sendToGoogleAnalytics(event: AnalyticsEvent): Promise<void> {
    // Implementation for Google Analytics
    console.log('Sending to Google Analytics:', event.eventName);
  }

  /**
   * Sends event to Mixpanel
   */
  private async sendToMixpanel(event: AnalyticsEvent): Promise<void> {
    // Implementation for Mixpanel
    console.log('Sending to Mixpanel:', event.eventName);
  }

  /**
   * Sends event to custom endpoint
   */
  private async sendToCustomEndpoint(event: AnalyticsEvent): Promise<void> {
    // Implementation for custom analytics endpoint
    console.log('Sending to custom endpoint:', event.eventName);
  }

  /**
   * Updates user metrics
   */
  private async updateUserMetrics(
    userId: string,
    event: AnalyticsEvent
  ): Promise<void> {
    let metrics = this.userMetrics.get(userId);

    if (!metrics) {
      metrics = {
        userId,
        totalActions: 0,
        totalCarbonOffset: 0,
        totalRewards: 0,
        totalNFTs: 0,
        engagementScore: 0,
        lastActive: new Date(),
        joinedAt: new Date(),
      };
    }

    // Update metrics based on event type
    if (event.eventType === EventType.USER_ACTION) {
      metrics.totalActions++;
    }

    if (event.properties.carbonOffset) {
      metrics.totalCarbonOffset += event.properties.carbonOffset;
    }

    if (event.properties.rewardAmount) {
      metrics.totalRewards += event.properties.rewardAmount;
    }

    metrics.lastActive = new Date();
    metrics.engagementScore = this.calculateEngagementScore(metrics);

    this.userMetrics.set(userId, metrics);
  }

  /**
   * Calculates user engagement score
   */
  private calculateEngagementScore(metrics: UserMetrics): number {
    const daysSinceJoined = Math.max(
      1,
      (Date.now() - metrics.joinedAt.getTime()) / (1000 * 60 * 60 * 24)
    );

    const actionsPerDay = metrics.totalActions / daysSinceJoined;
    const carbonOffsetScore = Math.min(100, metrics.totalCarbonOffset / 10);
    const rewardScore = Math.min(100, metrics.totalRewards / 1000);
    const nftScore = Math.min(100, metrics.totalNFTs * 10);

    return Math.round(
      actionsPerDay * 10 + carbonOffsetScore * 0.3 + rewardScore * 0.2 + nftScore * 0.4
    );
  }

  /**
   * Gets user metrics
   */
  async getUserMetrics(userId: string): Promise<UserMetrics | null> {
    return this.userMetrics.get(userId) || null;
  }

  /**
   * Gets platform metrics
   */
  async getPlatformMetrics(): Promise<PlatformMetrics> {
    const users = Array.from(this.userMetrics.values());
    const now = Date.now();
    const dayAgo = now - 24 * 60 * 60 * 1000;

    const activeUsers = users.filter(
      (u) => u.lastActive.getTime() > dayAgo
    ).length;

    const totalCarbonOffset = users.reduce(
      (sum, u) => sum + u.totalCarbonOffset,
      0
    );

    const totalRewardsDistributed = users.reduce(
      (sum, u) => sum + u.totalRewards,
      0
    );

    const averageEngagement =
      users.reduce((sum, u) => sum + u.engagementScore, 0) / users.length || 0;

    const transactionEvents = this.events.filter(
      (e) => e.eventType === EventType.TRANSACTION
    );

    return {
      totalUsers: users.length,
      activeUsers,
      totalCarbonOffset,
      totalTransactions: transactionEvents.length,
      totalRewardsDistributed,
      averageEngagement,
      growthRate: this.calculateGrowthRate(users),
    };
  }

  /**
   * Calculates growth rate
   */
  private calculateGrowthRate(users: UserMetrics[]): number {
    const now = Date.now();
    const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
    const twoWeeksAgo = now - 14 * 24 * 60 * 60 * 1000;

    const lastWeekUsers = users.filter(
      (u) => u.joinedAt.getTime() > weekAgo
    ).length;

    const previousWeekUsers = users.filter(
      (u) => u.joinedAt.getTime() > twoWeeksAgo && u.joinedAt.getTime() <= weekAgo
    ).length;

    if (previousWeekUsers === 0) return 0;

    return ((lastWeekUsers - previousWeekUsers) / previousWeekUsers) * 100;
  }

  /**
   * Gets events by user
   */
  async getUserEvents(
    userId: string,
    limit: number = 100
  ): Promise<AnalyticsEvent[]> {
    return this.events
      .filter((e) => e.userId === userId)
      .slice(-limit)
      .reverse();
  }

  /**
   * Gets events by type
   */
  async getEventsByType(
    eventType: EventType,
    limit: number = 100
  ): Promise<AnalyticsEvent[]> {
    return this.events
      .filter((e) => e.eventType === eventType)
      .slice(-limit)
      .reverse();
  }

  /**
   * Gets events in time range
   */
  async getEventsInRange(
    startDate: Date,
    endDate: Date
  ): Promise<AnalyticsEvent[]> {
    return this.events.filter(
      (e) => e.timestamp >= startDate && e.timestamp <= endDate
    );
  }

  /**
   * Generates analytics report
   */
  async generateReport(
    startDate: Date,
    endDate: Date
  ): Promise<{
    summary: PlatformMetrics;
    topUsers: UserMetrics[];
    eventBreakdown: Record<string, number>;
    trends: any;
  }> {
    const events = await this.getEventsInRange(startDate, endDate);
    const summary = await getPlatformMetrics();

    const eventBreakdown: Record<string, number> = {};
    events.forEach((e) => {
      eventBreakdown[e.eventName] = (eventBreakdown[e.eventName] || 0) + 1;
    });

    const topUsers = Array.from(this.userMetrics.values())
      .sort((a, b) => b.engagementScore - a.engagementScore)
      .slice(0, 10);

    return {
      summary,
      topUsers,
      eventBreakdown,
      trends: this.calculateTrends(events),
    };
  }

  /**
   * Calculates trends from events
   */
  private calculateTrends(events: AnalyticsEvent[]): any {
    const dailyEvents: Record<string, number> = {};

    events.forEach((e) => {
      const date = e.timestamp.toISOString().split('T')[0];
      dailyEvents[date] = (dailyEvents[date] || 0) + 1;
    });

    return {
      dailyEvents,
      totalEvents: events.length,
      averagePerDay: events.length / Object.keys(dailyEvents).length || 0,
    };
  }

  /**
   * Clears old events (data retention)
   */
  async clearOldEvents(daysToKeep: number = 90): Promise<void> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    this.events = this.events.filter((e) => e.timestamp >= cutoffDate);
    this.emit('events:cleared', { cutoffDate, remaining: this.events.length });
  }
}

export default new AnalyticsService();
