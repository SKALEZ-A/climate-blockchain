import AWS from 'aws-sdk';
import { logger } from '../utils/logger';

interface AWSConfig {
  region: string;
  accessKeyId?: string;
  secretAccessKey?: string;
}

const config: AWSConfig = {
  region: process.env.AWS_REGION || 'us-east-1',
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
};

AWS.config.update(config);

export class AWSService {
  private static instance: AWSService;
  private s3: AWS.S3;
  private ses: AWS.SES;
  private sns: AWS.SNS;
  private sqs: AWS.SQS;
  private lambda: AWS.Lambda;

  private constructor() {
    this.s3 = new AWS.S3({ apiVersion: '2006-03-01' });
    this.ses = new AWS.SES({ apiVersion: '2010-12-01' });
    this.sns = new AWS.SNS({ apiVersion: '2010-03-31' });
    this.sqs = new AWS.SQS({ apiVersion: '2012-11-05' });
    this.lambda = new AWS.Lambda({ apiVersion: '2015-03-31' });
  }

  public static getInstance(): AWSService {
    if (!AWSService.instance) {
      AWSService.instance = new AWSService();
    }
    return AWSService.instance;
  }

  public async uploadToS3(
    bucket: string,
    key: string,
    body: Buffer | string,
    contentType?: string
  ): Promise<AWS.S3.ManagedUpload.SendData> {
    try {
      const params: AWS.S3.PutObjectRequest = {
        Bucket: bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
        ACL: 'public-read',
      };

      const result = await this.s3.upload(params).promise();
      logger.info(`File uploaded to S3: ${result.Location}`);
      return result;
    } catch (error) {
      logger.error('S3 upload error:', error);
      throw error;
    }
  }

  public async getFromS3(bucket: string, key: string): Promise<AWS.S3.GetObjectOutput> {
    try {
      const params: AWS.S3.GetObjectRequest = {
        Bucket: bucket,
        Key: key,
      };

      const result = await this.s3.getObject(params).promise();
      return result;
    } catch (error) {
      logger.error('S3 get error:', error);
      throw error;
    }
  }

  public async deleteFromS3(bucket: string, key: string): Promise<void> {
    try {
      const params: AWS.S3.DeleteObjectRequest = {
        Bucket: bucket,
        Key: key,
      };

      await this.s3.deleteObject(params).promise();
      logger.info(`File deleted from S3: ${key}`);
    } catch (error) {
      logger.error('S3 delete error:', error);
      throw error;
    }
  }

  public async sendEmail(
    to: string[],
    subject: string,
    body: string,
    from?: string
  ): Promise<AWS.SES.SendEmailResponse> {
    try {
      const params: AWS.SES.SendEmailRequest = {
        Source: from || process.env.SES_FROM_EMAIL || 'noreply@climateaction.com',
        Destination: {
          ToAddresses: to,
        },
        Message: {
          Subject: {
            Data: subject,
          },
          Body: {
            Html: {
              Data: body,
            },
          },
        },
      };

      const result = await this.ses.sendEmail(params).promise();
      logger.info(`Email sent: ${result.MessageId}`);
      return result;
    } catch (error) {
      logger.error('SES send email error:', error);
      throw error;
    }
  }

  public async publishToSNS(topicArn: string, message: string, subject?: string): Promise<AWS.SNS.PublishResponse> {
    try {
      const params: AWS.SNS.PublishInput = {
        TopicArn: topicArn,
        Message: message,
        Subject: subject,
      };

      const result = await this.sns.publish(params).promise();
      logger.info(`Message published to SNS: ${result.MessageId}`);
      return result;
    } catch (error) {
      logger.error('SNS publish error:', error);
      throw error;
    }
  }

  public async sendToSQS(queueUrl: string, messageBody: string): Promise<AWS.SQS.SendMessageResult> {
    try {
      const params: AWS.SQS.SendMessageRequest = {
        QueueUrl: queueUrl,
        MessageBody: messageBody,
      };

      const result = await this.sqs.sendMessage(params).promise();
      logger.info(`Message sent to SQS: ${result.MessageId}`);
      return result;
    } catch (error) {
      logger.error('SQS send message error:', error);
      throw error;
    }
  }

  public async invokeLambda(
    functionName: string,
    payload: any
  ): Promise<AWS.Lambda.InvocationResponse> {
    try {
      const params: AWS.Lambda.InvocationRequest = {
        FunctionName: functionName,
        Payload: JSON.stringify(payload),
      };

      const result = await this.lambda.invoke(params).promise();
      logger.info(`Lambda function invoked: ${functionName}`);
      return result;
    } catch (error) {
      logger.error('Lambda invocation error:', error);
      throw error;
    }
  }

  public getS3Client(): AWS.S3 {
    return this.s3;
  }

  public getSESClient(): AWS.SES {
    return this.ses;
  }

  public getSNSClient(): AWS.SNS {
    return this.sns;
  }

  public getSQSClient(): AWS.SQS {
    return this.sqs;
  }

  public getLambdaClient(): AWS.Lambda {
    return this.lambda;
  }
}

export default AWSService.getInstance();
