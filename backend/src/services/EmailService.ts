import nodemailer from 'nodemailer';
import { logger } from '../utils/logger';
import awsService from '../config/aws';

interface EmailOptions {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

interface EmailTemplate {
  subject: string;
  html: string;
}

export class EmailService {
  private static instance: EmailService;
  private transporter: nodemailer.Transporter | null = null;
  private useAWS: boolean;

  private constructor() {
    this.useAWS = process.env.USE_AWS_SES === 'true';
    if (!this.useAWS) {
      this.initializeTransporter();
    }
  }

  public static getInstance(): EmailService {
    if (!EmailService.instance) {
      EmailService.instance = new EmailService();
    }
    return EmailService.instance;
  }

  private initializeTransporter(): void {
    this.transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  public async sendEmail(options: EmailOptions): Promise<void> {
    try {
      const recipients = Array.isArray(options.to) ? options.to : [options.to];

      if (this.useAWS) {
        await awsService.sendEmail(
          recipients,
          options.subject,
          options.html || options.text || ''
        );
      } else {
        if (!this.transporter) {
          throw new Error('Email transporter not initialized');
        }

        await this.transporter.sendMail({
          from: process.env.EMAIL_FROM || 'noreply@climateaction.com',
          to: recipients,
          subject: options.subject,
          html: options.html,
          text: options.text,
          attachments: options.attachments,
        });
      }

      logger.info(`Email sent successfully to ${recipients.join(', ')}`);
    } catch (error) {
      logger.error('Failed to send email:', error);
      throw error;
    }
  }

  public async sendWelcomeEmail(email: string, username: string): Promise<void> {
    const template = this.getWelcomeTemplate(username);
    await this.sendEmail({
      to: email,
      subject: template.subject,
      html: template.html,
    });
  }

  public async sendVerificationEmail(email: string, token: string): Promise<void> {
    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email?token=${token}`;
    const template = this.getVerificationTemplate(verificationUrl);
    await this.sendEmail({
      to: email,
      subject: template.subject,
      html: template.html,
    });
  }

  public async sendPasswordResetEmail(email: string, token: string): Promise<void> {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
    const template = this.getPasswordResetTemplate(resetUrl);
    await this.sendEmail({
      to: email,
      subject: template.subject,
      html: template.html,
    });
  }

  public async sendChallengeCompletionEmail(
    email: string,
    challengeName: string,
    reward: number
  ): Promise<void> {
    const template = this.getChallengeCompletionTemplate(challengeName, reward);
    await this.sendEmail({
      to: email,
      subject: template.subject,
      html: template.html,
    });
  }

  public async sendNFTMintedEmail(
    email: string,
    nftName: string,
    tokenId: string
  ): Promise<void> {
    const template = this.getNFTMintedTemplate(nftName, tokenId);
    await this.sendEmail({
      to: email,
      subject: template.subject,
      html: template.html,
    });
  }

  public async sendWeeklyDigest(
    email: string,
    stats: {
      actionsCompleted: number;
      carbonOffset: number;
      tokensEarned: number;
      rank: number;
    }
  ): Promise<void> {
    const template = this.getWeeklyDigestTemplate(stats);
    await this.sendEmail({
      to: email,
      subject: template.subject,
      html: template.html,
    });
  }

  private getWelcomeTemplate(username: string): EmailTemplate {
    return {
      subject: 'Welcome to Climate Action Platform!',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
            .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Welcome to Climate Action!</h1>
            </div>
            <div class="content">
              <h2>Hi ${username}! 🌍</h2>
              <p>Thank you for joining our mission to combat climate change through blockchain technology and collective action.</p>
              <p>Here's what you can do on our platform:</p>
              <ul>
                <li>Complete climate-positive actions and earn rewards</li>
                <li>Mint NFTs representing your carbon offset achievements</li>
                <li>Trade carbon credits in our marketplace</li>
                <li>Participate in challenges and compete on leaderboards</li>
                <li>Join our DAO and vote on important decisions</li>
              </ul>
              <a href="${process.env.FRONTEND_URL}/dashboard" class="button">Get Started</a>
              <p>Together, we can make a difference!</p>
            </div>
            <div class="footer">
              <p>© 2024 Climate Action Platform. All rights reserved.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };
  }

  private getVerificationTemplate(verificationUrl: string): EmailTemplate {
    return {
      subject: 'Verify Your Email Address',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #667eea; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Email Verification</h1>
            </div>
            <div class="content">
              <p>Please verify your email address by clicking the button below:</p>
              <a href="${verificationUrl}" class="button">Verify Email</a>
              <p>If you didn't create an account, please ignore this email.</p>
              <p>This link will expire in 24 hours.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };
  }

  private getPasswordResetTemplate(resetUrl: string): EmailTemplate {
    return {
      subject: 'Reset Your Password',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #667eea; color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Password Reset</h1>
            </div>
            <div class="content">
              <p>You requested to reset your password. Click the button below to proceed:</p>
              <a href="${resetUrl}" class="button">Reset Password</a>
              <p>If you didn't request this, please ignore this email.</p>
              <p>This link will expire in 1 hour.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };
  }

  private getChallengeCompletionTemplate(challengeName: string, reward: number): EmailTemplate {
    return {
      subject: `Congratulations! You completed ${challengeName}`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .reward { font-size: 48px; color: #667eea; font-weight: bold; text-align: center; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 Challenge Completed!</h1>
            </div>
            <div class="content">
              <p>Congratulations on completing the <strong>${challengeName}</strong> challenge!</p>
              <div class="reward">+${reward} CAT</div>
              <p>Your reward has been added to your account. Keep up the great work in fighting climate change!</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };
  }

  private getNFTMintedTemplate(nftName: string, tokenId: string): EmailTemplate {
    return {
      subject: `Your NFT "${nftName}" has been minted!`,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .token-id { background: #667eea; color: white; padding: 10px; border-radius: 5px; text-align: center; margin: 20px 0; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎨 NFT Minted Successfully!</h1>
            </div>
            <div class="content">
              <p>Your carbon credit NFT <strong>"${nftName}"</strong> has been successfully minted!</p>
              <div class="token-id">Token ID: ${tokenId}</div>
              <p>This NFT represents your verified carbon offset contribution. You can now:</p>
              <ul>
                <li>View it in your profile</li>
                <li>List it for sale in the marketplace</li>
                <li>Fractionalize it for shared ownership</li>
                <li>Hold it as proof of your climate action</li>
              </ul>
            </div>
          </div>
        </body>
        </html>
      `,
    };
  }

  private getWeeklyDigestTemplate(stats: {
    actionsCompleted: number;
    carbonOffset: number;
    tokensEarned: number;
    rank: number;
  }): EmailTemplate {
    return {
      subject: 'Your Weekly Climate Action Summary',
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .stats { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin: 20px 0; }
            .stat-card { background: white; padding: 20px; border-radius: 10px; text-align: center; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
            .stat-value { font-size: 32px; color: #667eea; font-weight: bold; }
            .stat-label { color: #666; margin-top: 5px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📊 Your Weekly Summary</h1>
            </div>
            <div class="content">
              <p>Here's what you accomplished this week:</p>
              <div class="stats">
                <div class="stat-card">
                  <div class="stat-value">${stats.actionsCompleted}</div>
                  <div class="stat-label">Actions Completed</div>
                </div>
                <div class="stat-card">
                  <div class="stat-value">${stats.carbonOffset}</div>
                  <div class="stat-label">kg CO₂ Offset</div>
                </div>
                <div class="stat-card">
                  <div class="stat-value">${stats.tokensEarned}</div>
                  <div class="stat-label">CAT Earned</div>
                </div>
                <div class="stat-card">
                  <div class="stat-value">#${stats.rank}</div>
                  <div class="stat-label">Global Rank</div>
                </div>
              </div>
              <p>Keep up the amazing work! Every action counts in our fight against climate change.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    };
  }
}

export default EmailService.getInstance();
