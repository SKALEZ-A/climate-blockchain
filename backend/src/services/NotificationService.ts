import { EventEmitter } from 'events';
import nodemailer from 'nodemailer';
import twilio from 'twilio';
import webpush from 'web-push';

export enum NotificationType {
  EMAIL = 'email',
  SMS = 'sms',
  PUSH = 'push',
  IN_APP = 'in_app',
}

export enum NotificationPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  URGENT = 'urgent',
}

export interface NotificationPayload {
  userId: string;
  type: NotificationType;
  priority: NotificationPriority;
  title: string;
  message: string;
  data?: Record<string, any>;
  actionUrl?: string;
  expiresAt?: Date;
}

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
  text?: string;
  attachments?: any[];
}

export interface SMSOptions {
  to: string;
  message: string;
}

export interface PushOptions {
  subscription: webpush.PushSubscription;
  payload: string;
  options?: webpush.RequestOptions;
}

class NotificationService extends EventEmitter {
  private emailTransporter: nodemailer.Transporter;
  private twilioClient: twilio.Twilio;
  private notificationQueue: NotificationPayload[] = [];
  private processing: boolean = false;

  constructor() {
    super();
    this.initializeEmailTransporter();
    this.initializeTwilioClient();
    this.initializeWebPush();
  }

  private initializeEmailTransporter(): void {
    this.emailTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  private initializeTwilioClient(): void {
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      this.twilioClient = twilio(
        process.env.TWILIO_ACCOUNT_SID,
        process.env.TWILIO_AUTH_TOKEN
      );
    }
  }

  private initializeWebPush(): void {
    if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
      webpush.setVapidDetails(
        process.env.VAPID_SUBJECT || 'mailto:admin@climateaction.com',
        process.env.VAPID_PUBLIC_KEY,
        process.env.VAPID_PRIVATE_KEY
      );
    }
  }

  /**
   * Sends an email notification
   */
  async sendEmail(options: EmailOptions): Promise<void> {
    try {
      const info = await this.emailTransporter.sendMail({
        from: process.env.SMTP_FROM || 'noreply@climateaction.com',
        to: options.to,
        subject: options.subject,
        html: options.html,
        text: options.text,
        attachments: options.attachments,
      });

      this.emit('email:sent', { messageId: info.messageId, to: options.to });
      console.log('Email sent:', info.messageId);
    } catch (error) {
      this.emit('email:error', { error, options });
      console.error('Email error:', error);
      throw error;
    }
  }

  /**
   * Sends an SMS notification
   */
  async sendSMS(options: SMSOptions): Promise<void> {
    if (!this.twilioClient) {
      throw new Error('Twilio client not initialized');
    }

    try {
      const message = await this.twilioClient.messages.create({
        body: options.message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: options.to,
      });

      this.emit('sms:sent', { sid: message.sid, to: options.to });
      console.log('SMS sent:', message.sid);
    } catch (error) {
      this.emit('sms:error', { error, options });
      console.error('SMS error:', error);
      throw error;
    }
  }

  /**
   * Sends a push notification
   */
  async sendPushNotification(options: PushOptions): Promise<void> {
    try {
      await webpush.sendNotification(
        options.subscription,
        options.payload,
        options.options
      );

      this.emit('push:sent', { subscription: options.subscription });
      console.log('Push notification sent');
    } catch (error) {
      this.emit('push:error', { error, options });
      console.error('Push notification error:', error);
      throw error;
    }
  }

  /**
   * Queues a notification for processing
   */
  async queueNotification(payload: NotificationPayload): Promise<void> {
    this.notificationQueue.push(payload);
    this.emit('notification:queued', payload);

    if (!this.processing) {
      await this.processQueue();
    }
  }

  /**
   * Processes the notification queue
   */
  private async processQueue(): Promise<void> {
    if (this.processing || this.notificationQueue.length === 0) {
      return;
    }

    this.processing = true;

    while (this.notificationQueue.length > 0) {
      const notification = this.notificationQueue.shift();
      if (!notification) continue;

      try {
        await this.sendNotification(notification);
        this.emit('notification:sent', notification);
      } catch (error) {
        this.emit('notification:error', { error, notification });
        console.error('Notification error:', error);
      }
    }

    this.processing = false;
  }

  /**
   * Sends a notification based on type
   */
  private async sendNotification(payload: NotificationPayload): Promise<void> {
    switch (payload.type) {
      case NotificationType.EMAIL:
        await this.sendEmailNotification(payload);
        break;
      case NotificationType.SMS:
        await this.sendSMSNotification(payload);
        break;
      case NotificationType.PUSH:
        await this.sendPushNotificationFromPayload(payload);
        break;
      case NotificationType.IN_APP:
        await this.sendInAppNotification(payload);
        break;
      default:
        throw new Error(`Unknown notification type: ${payload.type}`);
    }
  }

  /**
   * Sends email notification from payload
   */
  private async sendEmailNotification(payload: NotificationPayload): Promise<void> {
    const html = this.generateEmailTemplate(payload);
    await this.sendEmail({
      to: payload.data?.email || '',
      subject: payload.title,
      html,
      text: payload.message,
    });
  }

  /**
   * Sends SMS notification from payload
   */
  private async sendSMSNotification(payload: NotificationPayload): Promise<void> {
    await this.sendSMS({
      to: payload.data?.phone || '',
      message: `${payload.title}: ${payload.message}`,
    });
  }

  /**
   * Sends push notification from payload
   */
  private async sendPushNotificationFromPayload(
    payload: NotificationPayload
  ): Promise<void> {
    if (!payload.data?.subscription) {
      throw new Error('Push subscription not provided');
    }

    await this.sendPushNotification({
      subscription: payload.data.subscription,
      payload: JSON.stringify({
        title: payload.title,
        body: payload.message,
        icon: '/icon.png',
        badge: '/badge.png',
        data: payload.data,
      }),
    });
  }

  /**
   * Sends in-app notification
   */
  private async sendInAppNotification(payload: NotificationPayload): Promise<void> {
    // Store in database or emit via WebSocket
    this.emit('in_app:notification', payload);
  }

  /**
   * Generates email template
   */
  private generateEmailTemplate(payload: NotificationPayload): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
            .priority-${payload.priority} { border-left: 4px solid ${this.getPriorityColor(payload.priority)}; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>${payload.title}</h1>
            </div>
            <div class="content priority-${payload.priority}">
              <p>${payload.message}</p>
              ${payload.actionUrl ? `<a href="${payload.actionUrl}" class="button">Take Action</a>` : ''}
            </div>
            <div class="footer">
              <p>Climate Action Platform | Making a difference together</p>
              <p>You received this email because you're subscribed to our notifications.</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  /**
   * Gets priority color
   */
  private getPriorityColor(priority: NotificationPriority): string {
    const colors = {
      [NotificationPriority.LOW]: '#4CAF50',
      [NotificationPriority.MEDIUM]: '#FF9800',
      [NotificationPriority.HIGH]: '#F44336',
      [NotificationPriority.URGENT]: '#9C27B0',
    };
    return colors[priority] || '#4CAF50';
  }

  /**
   * Sends bulk notifications
   */
  async sendBulkNotifications(payloads: NotificationPayload[]): Promise<void> {
    const promises = payloads.map((payload) => this.queueNotification(payload));
    await Promise.all(promises);
  }

  /**
   * Sends notification to user
   */
  async notifyUser(
    userId: string,
    title: string,
    message: string,
    options: Partial<NotificationPayload> = {}
  ): Promise<void> {
    const payload: NotificationPayload = {
      userId,
      type: options.type || NotificationType.IN_APP,
      priority: options.priority || NotificationPriority.MEDIUM,
      title,
      message,
      data: options.data,
      actionUrl: options.actionUrl,
      expiresAt: options.expiresAt,
    };

    await this.queueNotification(payload);
  }

  /**
   * Sends achievement notification
   */
  async notifyAchievement(
    userId: string,
    achievementName: string,
    description: string
  ): Promise<void> {
    await this.notifyUser(
      userId,
      `🏆 Achievement Unlocked: ${achievementName}`,
      description,
      {
        priority: NotificationPriority.HIGH,
        type: NotificationType.IN_APP,
        actionUrl: '/achievements',
      }
    );
  }

  /**
   * Sends reward notification
   */
  async notifyReward(
    userId: string,
    rewardAmount: number,
    reason: string
  ): Promise<void> {
    await this.notifyUser(
      userId,
      `💰 You earned ${rewardAmount} tokens!`,
      reason,
      {
        priority: NotificationPriority.MEDIUM,
        type: NotificationType.IN_APP,
        actionUrl: '/wallet',
      }
    );
  }

  /**
   * Sends challenge notification
   */
  async notifyChallengeUpdate(
    userId: string,
    challengeName: string,
    status: string
  ): Promise<void> {
    await this.notifyUser(
      userId,
      `Challenge Update: ${challengeName}`,
      `Status: ${status}`,
      {
        priority: NotificationPriority.MEDIUM,
        type: NotificationType.IN_APP,
        actionUrl: '/challenges',
      }
    );
  }
}

export default new NotificationService();
