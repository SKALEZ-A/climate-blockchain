class StorageManager {
  private prefix: string;

  constructor(prefix: string = 'climate_action_') {
    this.prefix = prefix;
  }

  private getKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  set(key: string, value: any, expirationMinutes?: number): void {
    try {
      const item = {
        value,
        timestamp: Date.now(),
        expiration: expirationMinutes ? Date.now() + expirationMinutes * 60 * 1000 : null
      };
      localStorage.setItem(this.getKey(key), JSON.stringify(item));
    } catch (error) {
      console.error('Error saving to localStorage:', error);
    }
  }

  get<T>(key: string): T | null {
    try {
      const itemStr = localStorage.getItem(this.getKey(key));
      if (!itemStr) {
        return null;
      }

      const item = JSON.parse(itemStr);
      
      if (item.expiration && Date.now() > item.expiration) {
        this.remove(key);
        return null;
      }

      return item.value as T;
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      return null;
    }
  }

  remove(key: string): void {
    try {
      localStorage.removeItem(this.getKey(key));
    } catch (error) {
      console.error('Error removing from localStorage:', error);
    }
  }

  clear(): void {
    try {
      const keys = Object.keys(localStorage);
      keys.forEach(key => {
        if (key.startsWith(this.prefix)) {
          localStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.error('Error clearing localStorage:', error);
    }
  }

  has(key: string): boolean {
    return this.get(key) !== null;
  }

  keys(): string[] {
    try {
      const keys = Object.keys(localStorage);
      return keys
        .filter(key => key.startsWith(this.prefix))
        .map(key => key.replace(this.prefix, ''));
    } catch (error) {
      console.error('Error getting keys from localStorage:', error);
      return [];
    }
  }

  size(): number {
    return this.keys().length;
  }

  clearExpired(): void {
    try {
      const keys = this.keys();
      keys.forEach(key => {
        this.get(key);
      });
    } catch (error) {
      console.error('Error clearing expired items:', error);
    }
  }
}

class SessionStorageManager {
  private prefix: string;

  constructor(prefix: string = 'climate_action_') {
    this.prefix = prefix;
  }

  private getKey(key: string): string {
    return `${this.prefix}${key}`;
  }

  set(key: string, value: any): void {
    try {
      sessionStorage.setItem(this.getKey(key), JSON.stringify(value));
    } catch (error) {
      console.error('Error saving to sessionStorage:', error);
    }
  }

  get<T>(key: string): T | null {
    try {
      const itemStr = sessionStorage.getItem(this.getKey(key));
      return itemStr ? JSON.parse(itemStr) : null;
    } catch (error) {
      console.error('Error reading from sessionStorage:', error);
      return null;
    }
  }

  remove(key: string): void {
    try {
      sessionStorage.removeItem(this.getKey(key));
    } catch (error) {
      console.error('Error removing from sessionStorage:', error);
    }
  }

  clear(): void {
    try {
      const keys = Object.keys(sessionStorage);
      keys.forEach(key => {
        if (key.startsWith(this.prefix)) {
          sessionStorage.removeItem(key);
        }
      });
    } catch (error) {
      console.error('Error clearing sessionStorage:', error);
    }
  }
}

class CookieManager {
  set(name: string, value: string, days?: number, path: string = '/'): void {
    let expires = '';
    if (days) {
      const date = new Date();
      date.setTime(date.getTime() + days * 24 * 60 * 60 * 1000);
      expires = `; expires=${date.toUTCString()}`;
    }
    document.cookie = `${name}=${value}${expires}; path=${path}`;
  }

  get(name: string): string | null {
    const nameEQ = `${name}=`;
    const cookies = document.cookie.split(';');
    
    for (let cookie of cookies) {
      cookie = cookie.trim();
      if (cookie.indexOf(nameEQ) === 0) {
        return cookie.substring(nameEQ.length);
      }
    }
    return null;
  }

  remove(name: string, path: string = '/'): void {
    this.set(name, '', -1, path);
  }

  has(name: string): boolean {
    return this.get(name) !== null;
  }
}

class CacheManager {
  private cache: Map<string, { value: any; expiration: number }>;

  constructor() {
    this.cache = new Map();
  }

  set(key: string, value: any, ttlSeconds: number = 300): void {
    const expiration = Date.now() + ttlSeconds * 1000;
    this.cache.set(key, { value, expiration });
  }

  get<T>(key: string): T | null {
    const item = this.cache.get(key);
    
    if (!item) {
      return null;
    }

    if (Date.now() > item.expiration) {
      this.cache.delete(key);
      return null;
    }

    return item.value as T;
  }

  has(key: string): boolean {
    return this.get(key) !== null;
  }

  remove(key: string): void {
    this.cache.delete(key);
  }

  clear(): void {
    this.cache.clear();
  }

  clearExpired(): void {
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if (now > item.expiration) {
        this.cache.delete(key);
      }
    }
  }

  size(): number {
    return this.cache.size;
  }
}

export const storage = new StorageManager();
export const sessionStorage = new SessionStorageManager();
export const cookies = new CookieManager();
export const cache = new CacheManager();

setInterval(() => {
  storage.clearExpired();
  cache.clearExpired();
}, 60000);
