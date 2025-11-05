import Redis from 'ioredis';
import { EventEmitter } from 'events';

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  prefix?: string;
  compress?: boolean;
}

export interface CacheStats {
  hits: number;
  misses: number;
  sets: number;
  deletes: number;
  hitRate: number;
}

class CacheService extends EventEmitter {
  private redis: Redis;
  private localCache: Map<string, { value: any; expires: number }> = new Map();
  private stats: CacheStats = {
    hits: 0,
    misses: 0,
    sets: 0,
    deletes: 0,
    hitRate: 0,
  };
  private defaultTTL: number = 3600; // 1 hour
  private useLocalCache: boolean = true;
  private localCacheTTL: number = 300; // 5 minutes

  constructor() {
    super();
    this.initializeRedis();
    this.startCleanupInterval();
  }

  private initializeRedis(): void {
    const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
    
    this.redis = new Redis(redisUrl, {
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 3,
    });

    this.redis.on('connect', () => {
      console.log('Redis connected');
      this.emit('redis:connected');
    });

    this.redis.on('error', (error) => {
      console.error('Redis error:', error);
      this.emit('redis:error', error);
    });
  }

  /**
   * Gets a value from cache
   */
  async get<T>(key: string, options: CacheOptions = {}): Promise<T | null> {
    const fullKey = this.buildKey(key, options.prefix);

    // Try local cache first
    if (this.useLocalCache) {
      const localValue = this.getFromLocalCache(fullKey);
      if (localValue !== null) {
        this.stats.hits++;
        this.updateHitRate();
        return localValue as T;
      }
    }

    try {
      const value = await this.redis.get(fullKey);
      
      if (value === null) {
        this.stats.misses++;
        this.updateHitRate();
        return null;
      }

      const parsed = JSON.parse(value);
      
      // Store in local cache
      if (this.useLocalCache) {
        this.setInLocalCache(fullKey, parsed);
      }

      this.stats.hits++;
      this.updateHitRate();
      this.emit('cache:hit', { key: fullKey });
      
      return parsed as T;
    } catch (error) {
      console.error('Cache get error:', error);
      this.stats.misses++;
      this.updateHitRate();
      return null;
    }
  }

  /**
   * Sets a value in cache
   */
  async set(
    key: string,
    value: any,
    options: CacheOptions = {}
  ): Promise<void> {
    const fullKey = this.buildKey(key, options.prefix);
    const ttl = options.ttl || this.defaultTTL;

    try {
      const serialized = JSON.stringify(value);
      
      if (ttl > 0) {
        await this.redis.setex(fullKey, ttl, serialized);
      } else {
        await this.redis.set(fullKey, serialized);
      }

      // Store in local cache
      if (this.useLocalCache) {
        this.setInLocalCache(fullKey, value);
      }

      this.stats.sets++;
      this.emit('cache:set', { key: fullKey, ttl });
    } catch (error) {
      console.error('Cache set error:', error);
      throw error;
    }
  }

  /**
   * Deletes a value from cache
   */
  async delete(key: string, options: CacheOptions = {}): Promise<void> {
    const fullKey = this.buildKey(key, options.prefix);

    try {
      await this.redis.del(fullKey);
      this.localCache.delete(fullKey);
      this.stats.deletes++;
      this.emit('cache:delete', { key: fullKey });
    } catch (error) {
      console.error('Cache delete error:', error);
      throw error;
    }
  }

  /**
   * Checks if a key exists
   */
  async exists(key: string, options: CacheOptions = {}): Promise<boolean> {
    const fullKey = this.buildKey(key, options.prefix);

    if (this.useLocalCache && this.localCache.has(fullKey)) {
      return true;
    }

    try {
      const result = await this.redis.exists(fullKey);
      return result === 1;
    } catch (error) {
      console.error('Cache exists error:', error);
      return false;
    }
  }

  /**
   * Gets multiple values from cache
   */
  async mget<T>(keys: string[], options: CacheOptions = {}): Promise<(T | null)[]> {
    const fullKeys = keys.map((k) => this.buildKey(k, options.prefix));

    try {
      const values = await this.redis.mget(...fullKeys);
      return values.map((v) => (v ? JSON.parse(v) : null));
    } catch (error) {
      console.error('Cache mget error:', error);
      return keys.map(() => null);
    }
  }

  /**
   * Sets multiple values in cache
   */
  async mset(
    entries: Array<{ key: string; value: any }>,
    options: CacheOptions = {}
  ): Promise<void> {
    const ttl = options.ttl || this.defaultTTL;

    try {
      const pipeline = this.redis.pipeline();

      entries.forEach(({ key, value }) => {
        const fullKey = this.buildKey(key, options.prefix);
        const serialized = JSON.stringify(value);
        
        if (ttl > 0) {
          pipeline.setex(fullKey, ttl, serialized);
        } else {
          pipeline.set(fullKey, serialized);
        }
      });

      await pipeline.exec();
      this.stats.sets += entries.length;
    } catch (error) {
      console.error('Cache mset error:', error);
      throw error;
    }
  }

  /**
   * Increments a value
   */
  async increment(key: string, options: CacheOptions = {}): Promise<number> {
    const fullKey = this.buildKey(key, options.prefix);

    try {
      const result = await this.redis.incr(fullKey);
      
      if (options.ttl) {
        await this.redis.expire(fullKey, options.ttl);
      }

      return result;
    } catch (error) {
      console.error('Cache increment error:', error);
      throw error;
    }
  }

  /**
   * Decrements a value
   */
  async decrement(key: string, options: CacheOptions = {}): Promise<number> {
    const fullKey = this.buildKey(key, options.prefix);

    try {
      const result = await this.redis.decr(fullKey);
      
      if (options.ttl) {
        await this.redis.expire(fullKey, options.ttl);
      }

      return result;
    } catch (error) {
      console.error('Cache decrement error:', error);
      throw error;
    }
  }

  /**
   * Gets or sets a value (cache-aside pattern)
   */
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    options: CacheOptions = {}
  ): Promise<T> {
    const cached = await this.get<T>(key, options);
    
    if (cached !== null) {
      return cached;
    }

    const value = await factory();
    await this.set(key, value, options);
    
    return value;
  }

  /**
   * Invalidates cache by pattern
   */
  async invalidatePattern(pattern: string): Promise<number> {
    try {
      const keys = await this.redis.keys(pattern);
      
      if (keys.length === 0) {
        return 0;
      }

      await this.redis.del(...keys);
      
      // Clear from local cache
      keys.forEach((key) => this.localCache.delete(key));
      
      this.stats.deletes += keys.length;
      this.emit('cache:invalidate', { pattern, count: keys.length });
      
      return keys.length;
    } catch (error) {
      console.error('Cache invalidate pattern error:', error);
      throw error;
    }
  }

  /**
   * Clears all cache
   */
  async clear(): Promise<void> {
    try {
      await this.redis.flushdb();
      this.localCache.clear();
      this.emit('cache:cleared');
    } catch (error) {
      console.error('Cache clear error:', error);
      throw error;
    }
  }

  /**
   * Gets cache statistics
   */
  getStats(): CacheStats {
    return { ...this.stats };
  }

  /**
   * Resets cache statistics
   */
  resetStats(): void {
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      hitRate: 0,
    };
  }

  /**
   * Gets from local cache
   */
  private getFromLocalCache(key: string): any | null {
    const entry = this.localCache.get(key);
    
    if (!entry) {
      return null;
    }

    if (Date.now() > entry.expires) {
      this.localCache.delete(key);
      return null;
    }

    return entry.value;
  }

  /**
   * Sets in local cache
   */
  private setInLocalCache(key: string, value: any): void {
    this.localCache.set(key, {
      value,
      expires: Date.now() + this.localCacheTTL * 1000,
    });
  }

  /**
   * Builds cache key with prefix
   */
  private buildKey(key: string, prefix?: string): string {
    const basePrefix = process.env.CACHE_PREFIX || 'climate:';
    return `${basePrefix}${prefix ? prefix + ':' : ''}${key}`;
  }

  /**
   * Updates hit rate
   */
  private updateHitRate(): void {
    const total = this.stats.hits + this.stats.misses;
    this.stats.hitRate = total > 0 ? (this.stats.hits / total) * 100 : 0;
  }

  /**
   * Starts cleanup interval for local cache
   */
  private startCleanupInterval(): void {
    setInterval(() => {
      const now = Date.now();
      
      for (const [key, entry] of this.localCache.entries()) {
        if (now > entry.expires) {
          this.localCache.delete(key);
        }
      }
    }, 60000); // Clean up every minute
  }

  /**
   * Closes Redis connection
   */
  async close(): Promise<void> {
    await this.redis.quit();
  }
}

export default new CacheService();
