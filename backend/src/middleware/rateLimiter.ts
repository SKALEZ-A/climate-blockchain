import { Request, Response, NextFunction } from 'express';
import { redisClient } from '../index';
import { logger } from '../utils/logger';

interface RateLimitConfig {
  windowMs: number;
  maxRequests: number;
}

const defaultConfig: RateLimitConfig = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 100
};

export const rateLimiter = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const identifier = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `rate_limit:${identifier}`;

    const current = await redisClient.get(key);
    const count = current ? parseInt(current) : 0;

    if (count >= defaultConfig.maxRequests) {
      return res.status(429).json({
        error: 'Too many requests',
        message: 'Please try again later'
      });
    }

    await redisClient.set(key, count + 1, {
      EX: Math.floor(defaultConfig.windowMs / 1000),
      NX: count === 0
    });

    res.setHeader('X-RateLimit-Limit', defaultConfig.maxRequests.toString());
    res.setHeader('X-RateLimit-Remaining', (defaultConfig.maxRequests - count - 1).toString());

    next();
  } catch (error) {
    logger.error('Rate limiter error:', error);
    // Continue without rate limiting if Redis fails
    next();
  }
};

export const createRateLimiter = (config: Partial<RateLimitConfig>) => {
  const finalConfig = { ...defaultConfig, ...config };

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const identifier = req.ip || req.socket.remoteAddress || 'unknown';
      const key = `rate_limit:${req.path}:${identifier}`;

      const current = await redisClient.get(key);
      const count = current ? parseInt(current) : 0;

      if (count >= finalConfig.maxRequests) {
        return res.status(429).json({
          error: 'Too many requests',
          message: 'Please try again later'
        });
      }

      await redisClient.set(key, count + 1, {
        EX: Math.floor(finalConfig.windowMs / 1000),
        NX: count === 0
      });

      res.setHeader('X-RateLimit-Limit', finalConfig.maxRequests.toString());
      res.setHeader('X-RateLimit-Remaining', (finalConfig.maxRequests - count - 1).toString());

      next();
    } catch (error) {
      logger.error('Rate limiter error:', error);
      next();
    }
  };
};
