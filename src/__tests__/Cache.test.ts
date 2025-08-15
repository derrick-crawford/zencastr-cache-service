import { Cache } from '../core/Cache';

describe('Cache System - Real World Tests', () => {
  let cache: Cache;

  beforeEach(() => {
    cache = new Cache({
      maxSize: 100,
      maxMemoryMB: 10,
      defaultTTL: 1000, // 1 second for testing
      cleanupInterval: 500,
      evictionPolicy: 'LRU',
    });
  });

  afterEach(() => {
    cache.destroy();
  });

  describe('Basic Functionality Tests', () => {
    test('should set and retrieve a simple value', () => {
      const result = cache.set('user:123', { name: 'John', age: 30 });
      expect(result.success).toBe(true);
      expect(result.data).toEqual({ name: 'John', age: 30 });

      const getResult = cache.get('user:123');
      expect(getResult.success).toBe(true);
      expect(getResult.data).toEqual({ name: 'John', age: 30 });
    });

    test('should handle different data types', () => {
      cache.set('string', 'hello world');
      expect(cache.get('string').data).toBe('hello world');

      cache.set('number', 42);
      expect(cache.get('number').data).toBe(42);

      cache.set('boolean', true);
      expect(cache.get('boolean').data).toBe(true);

      cache.set('array', [1, 2, 3]);
      expect(cache.get('array').data).toEqual([1, 2, 3]);

      cache.set('object', { key: 'value' });
      expect(cache.get('object').data).toEqual({ key: 'value' });

      cache.set('null', null);
      expect(cache.get('null').data).toBeNull();
    });

    test('should update existing values', () => {
      cache.set('key', 'old value');
      cache.set('key', 'new value');
      
      const result = cache.get('key');
      expect(result.success).toBe(true);
      expect(result.data).toBe('new value');
    });

    test('should delete values correctly', () => {
      cache.set('to-delete', 'value');
      expect(cache.has('to-delete')).toBe(true);

      const deleteResult = cache.delete('to-delete');
      expect(deleteResult.success).toBe(true);

      expect(cache.has('to-delete')).toBe(false);
      expect(cache.get('to-delete').success).toBe(false);
    });

    test('should return false for non-existent keys', () => {
      expect(cache.has('non-existent')).toBe(false);
      expect(cache.get('non-existent').success).toBe(false);
    });
  });

  describe('TTL (Time To Live) Tests', () => {
    test('should expire items after TTL', async () => {
      cache.set('expiring', 'value', 100); // 100ms TTL
      
      expect(cache.has('expiring')).toBe(true);
      
      await new Promise(resolve => setTimeout(resolve, 150));
      
      expect(cache.has('expiring')).toBe(false);
      expect(cache.get('expiring').success).toBe(false);
    });

    test('should use default TTL when not specified', async () => {
      cache.set('default-ttl', 'value'); // Uses default TTL (1000ms)
      
      expect(cache.has('default-ttl')).toBe(true);
      
      await new Promise(resolve => setTimeout(resolve, 1100));
      
      expect(cache.has('default-ttl')).toBe(false);
    });

    test('should not expire items without TTL', async () => {
      cache.set('no-ttl', 'value', 0); // No TTL
      
      await new Promise(resolve => setTimeout(resolve, 100));
      expect(cache.has('no-ttl')).toBe(true);
    });

    test('should update TTL when setting existing key', async () => {
      cache.set('update-ttl', 'value', 1000); // 1 second TTL
      
      cache.set('update-ttl', 'new value', 100); // 100ms TTL
      
      expect(cache.has('update-ttl')).toBe(true);
      
      await new Promise(resolve => setTimeout(resolve, 150));
      
      expect(cache.has('update-ttl')).toBe(false);
    });
  });

  describe('LRU Eviction Tests', () => {
    test('should evict least recently used items when capacity is reached', () => {
      for (let i = 0; i < 100; i++) {
        cache.set(`key${i}`, `value${i}`);
      }
      
      expect(cache.size()).toBe(100);
      
      cache.set('overflow', 'value');
      
      expect(cache.size()).toBeLessThanOrEqual(100);
      
      expect(cache.has('key0')).toBe(false);
      
      expect(cache.has('key99')).toBe(true);
      expect(cache.has('overflow')).toBe(true);
    });

    test('should update access order on get operations', () => {
      for (let i = 0; i < 100; i++) {
        cache.set(`key${i}`, `value${i}`);
      }
      
      cache.get('key0');
      cache.set('new-key', 'new-value');
      
      expect(cache.has('key0')).toBe(true);
      
      expect(cache.has('key1')).toBe(false);
    });

    test('should handle access pattern updates correctly', () => {
      const smallCache = new Cache({ maxSize: 5 });
      
      for (let i = 0; i < 5; i++) {
        smallCache.set(`key${i}`, `value${i}`);
      }
      
      for (let i = 4; i >= 0; i--) {
        smallCache.get(`key${i}`);
      }
      smallCache.set('key5', 'value5');
      
      expect(smallCache.has('key4')).toBe(false);
      
      expect(smallCache.has('key0')).toBe(true);
      expect(smallCache.has('key5')).toBe(true);
      
      expect(smallCache.getStats().evictionCount).toBeGreaterThan(0);
    });
  });

  describe('Memory Management Tests', () => {
    test('should track memory usage', () => {
      const initialMemory = cache.getStats().memoryUsageMB;
      
      cache.set('small', 'value');
      const afterSmallMemory = cache.getStats().memoryUsageMB;
      expect(afterSmallMemory).toBeGreaterThan(initialMemory);
      
      cache.set('large', 'x'.repeat(1000));
      const afterLargeMemory = cache.getStats().memoryUsageMB;
      expect(afterLargeMemory).toBeGreaterThan(afterSmallMemory);
    });

    test('should update memory usage after deletions', () => {
      cache.set('key1', 'value1');
      cache.set('key2', 'value2');
      
      const memoryWithBoth = cache.getStats().memoryUsageMB;
      
      cache.delete('key1');
      const memoryAfterDelete = cache.getStats().memoryUsageMB;
      
      expect(memoryAfterDelete).toBeLessThanOrEqual(memoryWithBoth);
    });
  });

  describe('Statistics Tests', () => {
    test('should track hit and miss statistics', () => {
      const initialStats = cache.getStats();
      expect(initialStats.hitCount).toBe(0);
      expect(initialStats.missCount).toBe(0);
      
      cache.set('test', 'value');
      expect(cache.getStats().totalItems).toBe(1);
      
      cache.get('test');
      expect(cache.getStats().hitCount).toBe(1);
      
      cache.get('non-existent');
      expect(cache.getStats().missCount).toBe(1);
    });

    test('should calculate hit rate correctly', () => {
      cache.set('key', 'value');
      
      cache.get('key');
      expect(cache.getStats().hitRate).toBe(1);
      
      cache.get('non-existent');
      expect(cache.getStats().hitRate).toBe(0.5);
      
      cache.get('key');
      expect(cache.getStats().hitRate).toBe(2/3);
    });

    test('should track eviction count', () => {
      const smallCache = new Cache({ maxSize: 50 });
      
      for (let i = 0; i < 60; i++) {
        smallCache.set(`key${i}`, `value${i}`);
      }
      
      expect(smallCache.getStats().evictionCount).toBeGreaterThan(0);
    });
  });

  describe('Concurrent Access Tests', () => {
    test('should handle concurrent set operations', async () => {
      const promises: Promise<void>[] = [];
      
      for (let i = 0; i < 50; i++) {
        promises.push(
          new Promise<void>((resolve) => {
            cache.set(`concurrent${i}`, `value${i}`);
            resolve();
          })
        );
      }
      
      await Promise.all(promises);
      
      for (let i = 0; i < 50; i++) {
        expect(cache.has(`concurrent${i}`)).toBe(true);
        expect(cache.get(`concurrent${i}`).data).toBe(`value${i}`);
      }
    });

    test('should handle concurrent get operations', async () => {
      for (let i = 0; i < 10; i++) {
        cache.set(`concurrent${i}`, `value${i}`);
      }
      
      const promises: Promise<void>[] = [];
      
      for (let i = 0; i < 100; i++) {
        promises.push(
          new Promise<void>((resolve) => {
            const key = `concurrent${i % 10}`;
            const result = cache.get(key);
            expect(result.success).toBe(true);
            expect(result.data).toBe(`value${i % 10}`);
            resolve();
          })
        );
      }
      
      await Promise.all(promises);
    });
  });

  describe('Edge Cases and Error Handling', () => {
    test('should handle very large values', () => {
      const largeValue = 'x'.repeat(10000);
      const result = cache.set('large', largeValue);
      expect(result.success).toBe(true);
      
      const getResult = cache.get('large');
      expect(getResult.success).toBe(true);
      expect(getResult.data).toBe(largeValue);
    });

    test('should handle special characters in keys', () => {
      const specialKeys = [
        'key with spaces',
        'key-with-dashes',
        'key_with_underscores',
        'key.with.dots',
        'key:with:colons',
        'key/with/slashes',
        'key\\with\\backslashes',
        'key@with@symbols',
        'key#with#hashes',
        'key$with$dollars',
        'key%with%percentages',
        'key^with^carets',
        'key&with&ampersands',
        'key*with*asterisks',
        'key(with)parentheses',
        'key[with]brackets',
        'key{with}braces',
        'key"with"quotes',
        "key'with'apostrophes",
        'key`with`backticks',
        'key~with~tildes',
        'key|with|pipes',
        'key+with+pluses',
        'key=with=equals',
        'key<with>angles',
        'key?with?questions',
        'key!with!exclamations',
      ];
      
      specialKeys.forEach((key, index) => {
        cache.set(key, `value${index}`);
        expect(cache.has(key)).toBe(true);
        expect(cache.get(key).data).toBe(`value${index}`);
      });
    });

    test('should handle empty strings and null values', () => {
      cache.set('empty-string', '');
      expect(cache.get('empty-string').data).toBe('');
      
      cache.set('null-value', null);
      expect(cache.get('null-value').data).toBeNull();
      
      cache.set('undefined-value', undefined);
      expect(cache.get('undefined-value').data).toBeUndefined();
    });

    test('should handle nested objects and arrays', () => {
      const complexObject = {
        string: 'value',
        number: 42,
        boolean: true,
        null: null,
        array: [1, 2, 3, { nested: 'object' }],
        object: {
          nested: {
            deeply: {
              value: 'test'
            }
          }
        }
      };
      
      cache.set('complex', complexObject);
      const result = cache.get('complex');
      expect(result.success).toBe(true);
      expect(result.data).toEqual(complexObject);
    });
  });

  describe('Performance Tests', () => {
    test('should handle rapid operations efficiently', () => {
      const startTime = Date.now();
      
      for (let i = 0; i < 1000; i++) {
        cache.set(`perf${i}`, `value${i}`);
        cache.get(`perf${i}`);
      }
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      expect(duration).toBeLessThan(100);
    });

    test('should maintain performance under load', () => {
      const operations: (() => void)[] = [];
      
      for (let i = 0; i < 1000; i++) {
        operations.push(() => cache.set(`load${i}`, `value${i}`));
        operations.push(() => cache.get(`load${i}`));
      }
      
      const startTime = Date.now();
      
      operations.forEach(op => op());
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      expect(duration).toBeLessThan(200);
      expect(cache.size()).toBeLessThanOrEqual(100); // Max size enforced
    });
  });

  describe('Configuration Tests', () => {
    test('should respect custom configuration', () => {
      const customCache = new Cache({
        maxSize: 5,
        defaultTTL: 2000,
        evictionPolicy: 'FIFO',
      });

      expect(customCache.size()).toBe(0);
      
      for (let i = 0; i < 10; i++) {
        customCache.set(`key${i}`, `value${i}`);
      }
      
      expect(customCache.size()).toBeLessThanOrEqual(5);
      
      customCache.destroy();
    });

    test('should handle different eviction policies', () => {
      const lruCache = new Cache({ maxSize: 3, evictionPolicy: 'LRU' });
      const lfuCache = new Cache({ maxSize: 3, evictionPolicy: 'LFU' });
      const fifoCache = new Cache({ maxSize: 3, evictionPolicy: 'FIFO' });
      
      lruCache.set('a', 1);
      lruCache.set('b', 2);
      lruCache.set('c', 3);
      lruCache.get('a'); // Make 'a' most recently used
      lruCache.set('d', 4); // Should evict 'b' (least recently used)
      expect(lruCache.has('a')).toBe(true);
      expect(lruCache.has('b')).toBe(false);
      expect(lruCache.has('c')).toBe(true);
      expect(lruCache.has('d')).toBe(true);
      
      fifoCache.set('a', 1);
      fifoCache.set('b', 2);
      fifoCache.set('c', 3);
      fifoCache.set('d', 4); // Should evict 'a' (first in)
      expect(fifoCache.has('a')).toBe(false);
      expect(fifoCache.has('b')).toBe(true);
      expect(fifoCache.has('c')).toBe(true);
      expect(fifoCache.has('d')).toBe(true);
      
      lruCache.destroy();
      lfuCache.destroy();
      fifoCache.destroy();
    });
  });

  describe('Integration Tests', () => {
    test('should work correctly in a complete workflow', async () => {
      cache.set('user:123', { name: 'John', email: 'john@example.com' });
      cache.set('user:456', { name: 'Jane', email: 'jane@example.com' });
      
      expect(cache.has('user:123')).toBe(true);
      expect(cache.has('user:456')).toBe(true);
      
      const user123 = cache.get('user:123');
      expect(user123.success).toBe(true);
      expect(user123.data).toEqual({ name: 'John', email: 'john@example.com' });
      
      cache.set('user:123', { name: 'John Updated', email: 'john@example.com' });
      const updatedUser = cache.get('user:123');
      expect(updatedUser.data).toEqual({ name: 'John Updated', email: 'john@example.com' });
      
      const stats = cache.getStats();
      expect(stats.totalItems).toBe(2);
      expect(stats.hitCount).toBeGreaterThan(0);
      
      cache.delete('user:456');
      expect(cache.has('user:456')).toBe(false);
      
      expect(cache.size()).toBe(1);
      expect(cache.has('user:123')).toBe(true);
    });

    test('should handle cache warming and access patterns', async () => {
      const smallCache = new Cache({ maxSize: 5 });
      
      const popularItems = ['item1', 'item2', 'item3'];
      
      popularItems.forEach(item => {
        smallCache.set(item, `value-${item}`);
      });
      
      for (let i = 0; i < 5; i++) smallCache.get('item1');
      for (let i = 0; i < 3; i++) smallCache.get('item2');
      for (let i = 0; i < 1; i++) smallCache.get('item3');
      
      for (let i = 4; i <= 6; i++) {
        smallCache.set(`item${i}`, `value-${i}`);
      }
      
      const stats = smallCache.getStats();
      expect(stats.evictionCount).toBeGreaterThan(0);
      
      const remainingItems = smallCache.keys();
      expect(remainingItems.length).toBe(5); // Should be at max size
      
      const hasPopularItem = popularItems.some(item => smallCache.has(item));
      expect(hasPopularItem).toBe(true);
      
      smallCache.destroy();
    });
  });
}); 