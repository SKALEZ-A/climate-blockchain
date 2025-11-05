interface AnalyticsEvent {
  category: string;
  action: string;
  label?: string;
  value?: number;
  timestamp: Date;
}

interface PageView {
  path: string;
  title: string;
  timestamp: Date;
  duration?: number;
}

interface UserProperties {
  userId?: string;
  email?: string;
  name?: string;
  [key: string]: any;
}

class AnalyticsTracker {
  private events: AnalyticsEvent[];
  private pageViews: PageView[];
  private userProperties: UserProperties;
  private sessionId: string;
  private currentPageStartTime: number;

  constructor() {
    this.events = [];
    this.pageViews = [];
    this.userProperties = {};
    this.sessionId = this.generateSessionId();
    this.currentPageStartTime = Date.now();
    this.initializeTracking();
  }

  private generateSessionId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private initializeTracking(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('beforeunload', () => {
        this.trackPageDuration();
      });
    }
  }

  trackEvent(category: string, action: string, label?: string, value?: number): void {
    const event: AnalyticsEvent = {
      category,
      action,
      label,
      value,
      timestamp: new Date()
    };

    this.events.push(event);
    this.sendToAnalytics('event', event);
  }

  trackPageView(path: string, title: string): void {
    this.trackPageDuration();

    const pageView: PageView = {
      path,
      title,
      timestamp: new Date()
    };

    this.pageViews.push(pageView);
    this.currentPageStartTime = Date.now();
    this.sendToAnalytics('pageview', pageView);
  }

  private trackPageDuration(): void {
    if (this.pageViews.length > 0) {
      const lastPageView = this.pageViews[this.pageViews.length - 1];
      lastPageView.duration = Date.now() - this.currentPageStartTime;
    }
  }

  setUserProperties(properties: UserProperties): void {
    this.userProperties = { ...this.userProperties, ...properties };
    this.sendToAnalytics('user', this.userProperties);
  }

  trackClick(elementId: string, elementType: string): void {
    this.trackEvent('Interaction', 'Click', `${elementType}:${elementId}`);
  }

  trackFormSubmit(formName: string, success: boolean): void {
    this.trackEvent('Form', success ? 'Submit Success' : 'Submit Error', formName);
  }

  trackError(error: Error, context?: string): void {
    this.trackEvent('Error', error.name, context || error.message);
  }

  trackTiming(category: string, variable: string, time: number): void {
    this.trackEvent('Timing', variable, category, time);
  }

  trackSearch(query: string, resultsCount: number): void {
    this.trackEvent('Search', 'Query', query, resultsCount);
  }

  trackPurchase(transactionId: string, value: number, items: any[]): void {
    this.trackEvent('Ecommerce', 'Purchase', transactionId, value);
    this.sendToAnalytics('purchase', {
      transactionId,
      value,
      items,
      timestamp: new Date()
    });
  }

  trackSocialShare(platform: string, contentType: string): void {
    this.trackEvent('Social', 'Share', `${platform}:${contentType}`);
  }

  trackVideoPlay(videoId: string, videoTitle: string): void {
    this.trackEvent('Video', 'Play', `${videoId}:${videoTitle}`);
  }

  trackDownload(fileName: string, fileType: string): void {
    this.trackEvent('Download', fileType, fileName);
  }

  private sendToAnalytics(type: string, data: any): void {
    const payload = {
      type,
      data,
      sessionId: this.sessionId,
      userProperties: this.userProperties,
      timestamp: new Date().toISOString()
    };

    if (window.gtag) {
      this.sendToGoogleAnalytics(type, data);
    }

    if (window.mixpanel) {
      this.sendToMixpanel(type, data);
    }

    this.sendToBackend(payload);
  }

  private sendToGoogleAnalytics(type: string, data: any): void {
    if (type === 'event') {
      window.gtag('event', data.action, {
        event_category: data.category,
        event_label: data.label,
        value: data.value
      });
    } else if (type === 'pageview') {
      window.gtag('config', 'GA_MEASUREMENT_ID', {
        page_path: data.path,
        page_title: data.title
      });
    }
  }

  private sendToMixpanel(type: string, data: any): void {
    if (type === 'event') {
      window.mixpanel.track(`${data.category} - ${data.action}`, {
        label: data.label,
        value: data.value
      });
    } else if (type === 'pageview') {
      window.mixpanel.track('Page View', {
        path: data.path,
        title: data.title
      });
    }
  }

  private async sendToBackend(payload: any): Promise<void> {
    try {
      await fetch('/api/analytics/track', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });
    } catch (error) {
      console.error('Failed to send analytics to backend:', error);
    }
  }

  getEvents(): AnalyticsEvent[] {
    return this.events;
  }

  getPageViews(): PageView[] {
    return this.pageViews;
  }

  getSessionId(): string {
    return this.sessionId;
  }

  clearData(): void {
    this.events = [];
    this.pageViews = [];
  }
}

export const analytics = new AnalyticsTracker();

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    mixpanel?: any;
  }
}
