import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';

export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn',
  INFO = 'info',
  HTTP = 'http',
  VERBOSE = 'verbose',
  DEBUG = 'debug',
  SILLY = 'silly',
}

export interface LogMetadata {
  userId?: string;
  requestId?: string;
  ip?: string;
  method?: string;
  url?: string;
  statusCode?: number;
  duration?: number;
  error?: Error;
  [key: string]: any;
}

class Logger {
  private logger: winston.Logger;
  private logDir: string = process.env.LOG_DIR || 'logs';

  constructor() {
    this.logger = this.createLogger();
  }

  private createLogger(): winston.Logger {
    const logFormat = winston.format.combine(
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      winston.format.errors({ stack: true }),
      winston.format.splat(),
      winston.format.json()
    );

    const consoleFormat = winston.format.combine(
      winston.format.colorize(),
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      winston.format.printf(({ timestamp, level, message, ...metadata }) => {
        let msg = `${timestamp} [${level}]: ${message}`;
        
        if (Object.keys(metadata).length > 0) {
          msg += ` ${JSON.stringify(metadata)}`;
        }
        
        return msg;
      })
    );

    const transports: winston.transport[] = [
      // Console transport
      new winston.transports.Console({
        format: consoleFormat,
        level: process.env.LOG_LEVEL || 'info',
      }),

      // Error log file
      new DailyRotateFile({
        filename: path.join(this.logDir, 'error-%DATE%.log'),
        datePattern: 'YYYY-MM-DD',
        level: 'error',
        format: logFormat,
        maxSize: '20m',
        maxFiles: '14d',
        zippedArchive: true,
      }),

      // Combined log file
      new DailyRotateFile({
        filename: path.join(this.logDir, 'combined-%DATE%.log'),
        datePattern: 'YYYY-MM-DD',
        format: logFormat,
        maxSize: '20m',
        maxFiles: '14d',
        zippedArchive: true,
      }),

      // HTTP log file
      new DailyRotateFile({
        filename: path.join(this.logDir, 'http-%DATE%.log'),
        datePattern: 'YYYY-MM-DD',
        level: 'http',
        format: logFormat,
        maxSize: '20m',
        maxFiles: '7d',
        zippedArchive: true,
      }),
    ];

    return winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: logFormat,
      transports,
      exitOnError: false,
    });
  }

  /**
   * Logs an error message
   */
  error(message: string, metadata?: LogMetadata): void {
    this.logger.error(message, metadata);
  }

  /**
   * Logs a warning message
   */
  warn(message: string, metadata?: LogMetadata): void {
    this.logger.warn(message, metadata);
  }

  /**
   * Logs an info message
   */
  info(message: string, metadata?: LogMetadata): void {
    this.logger.info(message, metadata);
  }

  /**
   * Logs an HTTP message
   */
  http(message: string, metadata?: LogMetadata): void {
    this.logger.http(message, metadata);
  }

  /**
   * Logs a verbose message
   */
  verbose(message: string, metadata?: LogMetadata): void {
    this.logger.verbose(message, metadata);
  }

  /**
   * Logs a debug message
   */
  debug(message: string, metadata?: LogMetadata): void {
    this.logger.debug(message, metadata);
  }

  /**
   * Logs a silly message
   */
  silly(message: string, metadata?: LogMetadata): void {
    this.logger.silly(message, metadata);
  }

  /**
   * Logs an exception
   */
  exception(error: Error, metadata?: LogMetadata): void {
    this.logger.error('Exception occurred', {
      ...metadata,
      error: {
        message: error.message,
        stack: error.stack,
        name: error.name,
      },
    });
  }

  /**
   * Logs a request
   */
  logRequest(
    method: string,
    url: string,
    statusCode: number,
    duration: number,
    metadata?: LogMetadata
  ): void {
    const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'http';
    
    this.logger.log(level, `${method} ${url} ${statusCode} ${duration}ms`, {
      ...metadata,
      method,
      url,
      statusCode,
      duration,
    });
  }

  /**
   * Logs a database query
   */
  logQuery(query: string, duration: number, metadata?: LogMetadata): void {
    this.logger.debug('Database query executed', {
      ...metadata,
      query,
      duration,
    });
  }

  /**
   * Logs a blockchain transaction
   */
  logTransaction(
    txHash: string,
    type: string,
    status: string,
    metadata?: LogMetadata
  ): void {
    this.logger.info('Blockchain transaction', {
      ...metadata,
      txHash,
      type,
      status,
    });
  }

  /**
   * Logs a cache operation
   */
  logCache(operation: string, key: string, hit: boolean, metadata?: LogMetadata): void {
    this.logger.debug(`Cache ${operation}`, {
      ...metadata,
      operation,
      key,
      hit,
    });
  }

  /**
   * Logs an authentication event
   */
  logAuth(
    event: string,
    userId: string,
    success: boolean,
    metadata?: LogMetadata
  ): void {
    const level = success ? 'info' : 'warn';
    
    this.logger.log(level, `Auth: ${event}`, {
      ...metadata,
      event,
      userId,
      success,
    });
  }

  /**
   * Logs a security event
   */
  logSecurity(event: string, severity: string, metadata?: LogMetadata): void {
    const level = severity === 'critical' ? 'error' : severity === 'high' ? 'warn' : 'info';
    
    this.logger.log(level, `Security: ${event}`, {
      ...metadata,
      event,
      severity,
    });
  }

  /**
   * Logs a performance metric
   */
  logPerformance(metric: string, value: number, metadata?: LogMetadata): void {
    this.logger.info(`Performance: ${metric}`, {
      ...metadata,
      metric,
      value,
    });
  }

  /**
   * Creates a child logger with default metadata
   */
  child(defaultMetadata: LogMetadata): Logger {
    const childLogger = new Logger();
    const originalLogger = childLogger.logger;

    childLogger.logger = originalLogger.child(defaultMetadata);

    return childLogger;
  }

  /**
   * Streams logs (for Morgan middleware)
   */
  stream = {
    write: (message: string) => {
      this.logger.http(message.trim());
    },
  };
}

export default new Logger();
