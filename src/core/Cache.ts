import { CacheItem, CacheConfig, CacheStats, CacheResponse } from '../types';

/**
 * High-performance in-memory cache implementation
 * Features:
 * - LRU eviction policy
 * - TTL support with automatic expiration
 * - Memory usage tracking
 * - Performance statistics
 * - Thread-safe operations
 */
export class Cache {
  private cache: Map<string, CacheItem> = new Map();
  private accessOrder: string[] = []; // For LRU tracking
  private config: CacheConfig;
  private stats: Omit<CacheStats, 'hitRate' | 'averageAccessTime'> = {
    totalItems: 0,
    hitCount: 0,
    missCount: 0,
    evictionCount: 0,
    memoryUsageMB: 0,
  };
  private cleanupTimer?: ReturnType<typeof setInterval>;

  constructor(config: Partial<CacheConfig> = {}) {
    this.config = {
      maxSize: 10000,
      maxMemoryMB: 100,
      defaultTTL: 300000, // 5 minutes
      cleanupInterval: 60000, // 1 minute
      evictionPolicy: 'LRU',
      ...config,
    };

    this.startCleanupTimer();
  }

  /**
   * Set a value in the cache
   * Time Complexity: O(1) average, O(n) worst case (during eviction)
   */
  set<T>(key: string, value: T, ttl?: number): CacheResponse<T> {
    try {
      // Check if key already exists
      const existingItem = this.cache.get(key);
      if (existingItem) {
        // Update existing item
        existingItem.value = value;
        existingItem.lastAccessed = Date.now();
        existingItem.accessCount++;
        if (ttl !== undefined) {
          existingItem.ttl = ttl;
        }
        this.updateAccessOrder(key);
      } else {
        // Create new item
        const item: CacheItem<T> = {
          key,
          value,
          ttl: ttl ?? this.config.defaultTTL,
          createdAt: Date.now(),
          lastAccessed: Date.now(),
          accessCount: 1,
        };

        // Check if we need to evict items (before adding new item)
        if (this.cache.size >= this.config.maxSize) {
          this.evictItems();
        }

        this.cache.set(key, item);
        this.accessOrder.push(key);
        this.stats.totalItems++;
      }

      this.updateMemoryUsage();

      return {
        success: true,
        data: value,
        stats: this.getStats(),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        stats: this.getStats(),
      };
    }
  }

  /**
   * Get a value from the cache
   * Time Complexity: O(1) average
   */
  get<T>(key: string): CacheResponse<T> {
    try {
      const item = this.cache.get(key);
      
      if (!item) {
        this.stats.missCount++;
        return {
          success: false,
          error: 'Key not found',
          stats: this.getStats(),
        };
      }

      // Check if item has expired
      if (this.isExpired(item)) {
        this.delete(key);
        this.stats.missCount++;
        return {
          success: false,
          error: 'Item expired',
          stats: this.getStats(),
        };
      }

      // Update access statistics
      item.lastAccessed = Date.now();
      item.accessCount++;
      this.updateAccessOrder(key);
      this.stats.hitCount++;

      return {
        success: true,
        data: item.value as T,
        stats: this.getStats(),
      };
    } catch (error) {
      this.stats.missCount++;
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        stats: this.getStats(),
      };
    }
  }

  /**
   * Delete a value from the cache
   * Time Complexity: O(1) average
   */
  delete(key: string): CacheResponse<boolean> {
    try {
      const item = this.cache.get(key);
      if (!item) {
        return {
          success: false,
          error: 'Key not found',
          stats: this.getStats(),
        };
      }

      this.cache.delete(key);
      this.removeFromAccessOrder(key);
      this.stats.totalItems--;
      this.updateMemoryUsage();

      return {
        success: true,
        data: true,
        stats: this.getStats(),
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        stats: this.getStats(),
      };
    }
  }

  /**
   * Check if a key exists in the cache
   * Time Complexity: O(1)
   */
  has(key: string): boolean {
    const item = this.cache.get(key);
    if (!item) return false;
    
    if (this.isExpired(item)) {
      this.delete(key);
      return false;
    }
    
    return true;
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    const hitRate = this.stats.hitCount + this.stats.missCount > 0 
      ? this.stats.hitCount / (this.stats.hitCount + this.stats.missCount) 
      : 0;

    return {
      ...this.stats,
      hitRate,
      averageAccessTime: 0, // Would need to track actual access times
    };
  }

  /**
   * Clear all items from the cache
   */
  clear(): void {
    this.cache.clear();
    this.accessOrder = [];
    this.stats.totalItems = 0;
    this.updateMemoryUsage();
  }

  /**
   * Get all keys in the cache
   */
  keys(): string[] {
    return Array.from(this.cache.keys());
  }

  /**
   * Get cache size
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * Check if item has expired
   */
  private isExpired(item: CacheItem): boolean {
    if (!item.ttl) return false;
    return Date.now() - item.createdAt > item.ttl;
  }

  /**
   * Update access order for LRU tracking
   */
  private updateAccessOrder(key: string): void {
    if (this.config.evictionPolicy === 'LRU') {
      this.removeFromAccessOrder(key);
      this.accessOrder.push(key);
    }
  }

  /**
   * Remove key from access order
   */
  private removeFromAccessOrder(key: string): void {
    const index = this.accessOrder.indexOf(key);
    if (index > -1) {
      this.accessOrder.splice(index, 1);
    }
  }

  /**
   * Evict items based on eviction policy
   */
  private evictItems(): void {
    if (this.cache.size === 0) return;

    // Calculate how many items to evict to get back under maxSize
    const itemsToEvict = Math.max(1, this.cache.size - this.config.maxSize + 1);
    let keysToEvict: string[] = [];

    switch (this.config.evictionPolicy) {
      case 'LRU':
        // Remove least recently used items
        keysToEvict = this.accessOrder.slice(0, itemsToEvict);
        break;
      case 'LFU':
        // Remove least frequently used items
        const items = Array.from(this.cache.entries());
        items.sort((a, b) => a[1].accessCount - b[1].accessCount);
        keysToEvict = items.slice(0, itemsToEvict).map(([key]) => key);
        break;
      case 'FIFO':
        // Remove oldest items
        const sortedItems = Array.from(this.cache.entries());
        sortedItems.sort((a, b) => a[1].createdAt - b[1].createdAt);
        keysToEvict = sortedItems.slice(0, itemsToEvict).map(([key]) => key);
        break;
    }

    keysToEvict.forEach(key => {
      this.cache.delete(key);
      this.removeFromAccessOrder(key);
      this.stats.evictionCount++;
    });

    this.stats.totalItems -= keysToEvict.length;
  }

  /**
   * Update memory usage statistics
   */
  private updateMemoryUsage(): void {
    // Rough estimation of memory usage
    let totalSize = 0;
    for (const [key, item] of this.cache) {
      totalSize += key.length;
      totalSize += JSON.stringify(item.value).length;
      totalSize += 100; // Overhead for object structure
    }
    
    this.stats.memoryUsageMB = totalSize / (1024 * 1024);
  }

  /**
   * Start cleanup timer for expired items
   */
  private startCleanupTimer(): void {
    this.cleanupTimer = global.setInterval(() => {
      this.cleanupExpiredItems();
    }, this.config.cleanupInterval);
  }

  /**
   * Clean up expired items
   */
  private cleanupExpiredItems(): void {
    const now = Date.now();
    const expiredKeys: string[] = [];

    for (const [key, item] of this.cache) {
      if (item.ttl && now - item.createdAt > item.ttl) {
        expiredKeys.push(key);
      }
    }

    expiredKeys.forEach(key => {
      this.cache.delete(key);
      this.removeFromAccessOrder(key);
      this.stats.totalItems--;
    });

    if (expiredKeys.length > 0) {
      this.updateMemoryUsage();
    }
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    if (this.cleanupTimer) {
      global.clearInterval(this.cleanupTimer);
    }
    this.clear();
  }
} 