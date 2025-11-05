import cron from 'node-cron';

interface ScheduledTask {
  id: string;
  name: string;
  schedule: string;
  handler: () => Promise<void>;
  enabled: boolean;
  lastRun?: Date;
  nextRun?: Date;
}

export class SchedulerService {
  private tasks: Map<string, ScheduledTask>;
  private cronJobs: Map<string, cron.ScheduledTask>;

  constructor() {
    this.tasks = new Map();
    this.cronJobs = new Map();
  }

  scheduleTask(
    id: string,
    name: string,
    schedule: string,
    handler: () => Promise<void>
  ): boolean {
    if (!cron.validate(schedule)) {
      throw new Error('Invalid cron schedule');
    }

    const task: ScheduledTask = {
      id,
      name,
      schedule,
      handler,
      enabled: true
    };

    this.tasks.set(id, task);

    const job = cron.schedule(schedule, async () => {
      if (task.enabled) {
        try {
          task.lastRun = new Date();
          await handler();
        } catch (error) {
          console.error(`Error executing scheduled task ${name}:`, error);
        }
      }
    });

    this.cronJobs.set(id, job);
    return true;
  }

  unscheduleTask(id: string): boolean {
    const job = this.cronJobs.get(id);
    if (job) {
      job.stop();
      this.cronJobs.delete(id);
      this.tasks.delete(id);
      return true;
    }
    return false;
  }

  enableTask(id: string): boolean {
    const task = this.tasks.get(id);
    if (task) {
      task.enabled = true;
      return true;
    }
    return false;
  }

  disableTask(id: string): boolean {
    const task = this.tasks.get(id);
    if (task) {
      task.enabled = false;
      return true;
    }
    return false;
  }

  getTask(id: string): ScheduledTask | undefined {
    return this.tasks.get(id);
  }

  getAllTasks(): ScheduledTask[] {
    return Array.from(this.tasks.values());
  }

  async runTaskNow(id: string): Promise<void> {
    const task = this.tasks.get(id);
    if (!task) {
      throw new Error('Task not found');
    }

    try {
      task.lastRun = new Date();
      await task.handler();
    } catch (error) {
      throw new Error(`Failed to run task: ${error}`);
    }
  }

  initializeDefaultTasks(): void {
    this.scheduleTask(
      'daily-cleanup',
      'Daily Cleanup',
      '0 0 * * *',
      async () => {
        console.log('Running daily cleanup...');
      }
    );

    this.scheduleTask(
      'hourly-analytics',
      'Hourly Analytics Update',
      '0 * * * *',
      async () => {
        console.log('Updating analytics...');
      }
    );

    this.scheduleTask(
      'weekly-report',
      'Weekly Report Generation',
      '0 9 * * 1',
      async () => {
        console.log('Generating weekly report...');
      }
    );

    this.scheduleTask(
      'backup',
      'Database Backup',
      '0 2 * * *',
      async () => {
        console.log('Running database backup...');
      }
    );
  }

  stopAll(): void {
    this.cronJobs.forEach(job => job.stop());
    this.cronJobs.clear();
  }

  getTaskStatus(id: string): { enabled: boolean; lastRun?: Date; nextRun?: Date } | null {
    const task = this.tasks.get(id);
    if (!task) return null;

    return {
      enabled: task.enabled,
      lastRun: task.lastRun,
      nextRun: task.nextRun
    };
  }
}
