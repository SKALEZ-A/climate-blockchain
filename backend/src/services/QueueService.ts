import Bull, { Queue, Job, JobOptions } from 'bull';
import { logger } from '../utils/logger';
import redisConnection from '../config/redis';

interface QueueConfig {
  name: string;
  options?: Bull.QueueOptions;
}

interface JobData {
  type: string;
  payload: any;
  userId?: string;
  timestamp?: number;
}

export class QueueService {
  private static instance: QueueService;
  private queues: Map<string, Queue> = new Map();
  private readonly defaultJobOptions: JobOptions = {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: true,
    removeOnFail: false,
  };

  private constructor() {
    this.initializeQueues();
  }

  public static getInstance(): QueueService {
    if (!QueueService.instance) {
      QueueService.instance = new QueueService();
    }
    return QueueService.instance;
  }

  private initializeQueues(): void {
    const queueConfigs: QueueConfig[] = [
      { name: 'email' },
      { name: 'nft-minting' },
      { name: 'verification' },
      { name: 'analytics' },
      { name: 'notifications' },
      { name: 'blockchain-sync' },
      { name: 'ai-processing' },
      { name: 'image-processing' },
    ];

    queueConfigs.forEach((config) => {
      this.createQueue(config.name, config.options);
    });
  }

  private createQueue(name: string, options?: Bull.QueueOptions): Queue {
    const redis = redisConnection.getClient();
    
    const queue = new Bull(name, {
      redis: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        password: process.env.REDIS_PASSWORD,
      },
      ...options,
    });

    queue.on('error', (error) => {
      logger.error(`Queue ${name} error:`, error);
    });

    queue.on('failed', (job, error) => {
      logger.error(`Job ${job.id} in queue ${name} failed:`, error);
    });

    queue.on('completed', (job) => {
      logger.info(`Job ${job.id} in queue ${name} completed`);
    });

    this.queues.set(name, queue);
    logger.info(`Queue ${name} initialized`);

    return queue;
  }

  public async addJob(
    queueName: string,
    data: JobData,
    options?: JobOptions
  ): Promise<Job> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    const jobOptions = { ...this.defaultJobOptions, ...options };
    const job = await queue.add(data, jobOptions);
    
    logger.info(`Job ${job.id} added to queue ${queueName}`);
    return job;
  }

  public async addBulkJobs(
    queueName: string,
    jobs: Array<{ data: JobData; options?: JobOptions }>
  ): Promise<Job[]> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    const bulkJobs = jobs.map((job) => ({
      data: job.data,
      opts: { ...this.defaultJobOptions, ...job.options },
    }));

    const addedJobs = await queue.addBulk(bulkJobs);
    logger.info(`${addedJobs.length} jobs added to queue ${queueName}`);
    
    return addedJobs;
  }

  public processQueue(
    queueName: string,
    processor: (job: Job<JobData>) => Promise<any>,
    concurrency: number = 1
  ): void {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    queue.process(concurrency, async (job) => {
      logger.info(`Processing job ${job.id} in queue ${queueName}`);
      try {
        const result = await processor(job);
        return result;
      } catch (error) {
        logger.error(`Error processing job ${job.id}:`, error);
        throw error;
      }
    });

    logger.info(`Processor registered for queue ${queueName} with concurrency ${concurrency}`);
  }

  public async getJob(queueName: string, jobId: string): Promise<Job | null> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    return await queue.getJob(jobId);
  }

  public async getJobCounts(queueName: string): Promise<Bull.JobCounts> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    return await queue.getJobCounts();
  }

  public async getWaiting(queueName: string): Promise<Job[]> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    return await queue.getWaiting();
  }

  public async getActive(queueName: string): Promise<Job[]> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    return await queue.getActive();
  }

  public async getCompleted(queueName: string): Promise<Job[]> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    return await queue.getCompleted();
  }

  public async getFailed(queueName: string): Promise<Job[]> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    return await queue.getFailed();
  }

  public async removeJob(queueName: string, jobId: string): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    const job = await queue.getJob(jobId);
    if (job) {
      await job.remove();
      logger.info(`Job ${jobId} removed from queue ${queueName}`);
    }
  }

  public async cleanQueue(
    queueName: string,
    grace: number = 0,
    status?: 'completed' | 'wait' | 'active' | 'delayed' | 'failed'
  ): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    await queue.clean(grace, status);
    logger.info(`Queue ${queueName} cleaned`);
  }

  public async pauseQueue(queueName: string): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    await queue.pause();
    logger.info(`Queue ${queueName} paused`);
  }

  public async resumeQueue(queueName: string): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    await queue.resume();
    logger.info(`Queue ${queueName} resumed`);
  }

  public async closeQueue(queueName: string): Promise<void> {
    const queue = this.queues.get(queueName);
    if (!queue) {
      throw new Error(`Queue ${queueName} not found`);
    }

    await queue.close();
    this.queues.delete(queueName);
    logger.info(`Queue ${queueName} closed`);
  }

  public async closeAllQueues(): Promise<void> {
    const closePromises = Array.from(this.queues.keys()).map((queueName) =>
      this.closeQueue(queueName)
    );

    await Promise.all(closePromises);
    logger.info('All queues closed');
  }

  public getQueue(queueName: string): Queue | undefined {
    return this.queues.get(queueName);
  }

  public getAllQueues(): Map<string, Queue> {
    return this.queues;
  }
}

export default QueueService.getInstance();
