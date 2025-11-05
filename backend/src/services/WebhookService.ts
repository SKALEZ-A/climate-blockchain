import axios from 'axios';
import crypto from 'crypto';

interface WebhookPayload {
  event: string;
  data: any;
  timestamp: string;
  signature?: string;
}

interface WebhookSubscription {
  id: string;
  url: string;
  events: string[];
  secret: string;
  active: boolean;
}

export class WebhookService {
  private subscriptions: Map<string, WebhookSubscription>;
  private retryAttempts: number = 3;
  private retryDelay: number = 1000;

  constructor() {
    this.subscriptions = new Map();
  }

  subscribe(url: string, events: string[], secret?: string): string {
    const id = crypto.randomBytes(16).toString('hex');
    const subscription: WebhookSubscription = {
      id,
      url,
      events,
      secret: secret || crypto.randomBytes(32).toString('hex'),
      active: true
    };
    
    this.subscriptions.set(id, subscription);
    return id;
  }

  unsubscribe(id: string): boolean {
    return this.subscriptions.delete(id);
  }

  async trigger(event: string, data: any): Promise<void> {
    const payload: WebhookPayload = {
      event,
      data,
      timestamp: new Date().toISOString()
    };

    const relevantSubscriptions = Array.from(this.subscriptions.values())
      .filter(sub => sub.active && sub.events.includes(event));

    await Promise.all(
      relevantSubscriptions.map(sub => this.sendWebhook(sub, payload))
    );
  }

  private async sendWebhook(subscription: WebhookSubscription, payload: WebhookPayload): Promise<void> {
    const signedPayload = {
      ...payload,
      signature: this.generateSignature(payload, subscription.secret)
    };

    for (let attempt = 0; attempt < this.retryAttempts; attempt++) {
      try {
        await axios.post(subscription.url, signedPayload, {
          headers: {
            'Content-Type': 'application/json',
            'X-Webhook-Signature': signedPayload.signature,
            'X-Webhook-Event': payload.event
          },
          timeout: 5000
        });
        return;
      } catch (error) {
        if (attempt === this.retryAttempts - 1) {
          console.error(`Failed to send webhook to ${subscription.url} after ${this.retryAttempts} attempts`);
          this.handleFailedWebhook(subscription, payload, error);
        } else {
          await this.delay(this.retryDelay * Math.pow(2, attempt));
        }
      }
    }
  }

  private generateSignature(payload: WebhookPayload, secret: string): string {
    const data = JSON.stringify(payload);
    return crypto
      .createHmac('sha256', secret)
      .update(data)
      .digest('hex');
  }

  verifySignature(payload: WebhookPayload, signature: string, secret: string): boolean {
    const expectedSignature = this.generateSignature(payload, secret);
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }

  private async handleFailedWebhook(subscription: WebhookSubscription, payload: WebhookPayload, error: any): Promise<void> {
    // Log failed webhook for manual retry or investigation
    console.error('Webhook failed:', {
      subscriptionId: subscription.id,
      url: subscription.url,
      event: payload.event,
      error: error.message
    });
    
    // Optionally deactivate subscription after multiple failures
    // subscription.active = false;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  getSubscription(id: string): WebhookSubscription | undefined {
    return this.subscriptions.get(id);
  }

  getAllSubscriptions(): WebhookSubscription[] {
    return Array.from(this.subscriptions.values());
  }

  updateSubscription(id: string, updates: Partial<WebhookSubscription>): boolean {
    const subscription = this.subscriptions.get(id);
    if (!subscription) return false;
    
    Object.assign(subscription, updates);
    return true;
  }
}
