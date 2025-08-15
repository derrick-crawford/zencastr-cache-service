export interface CacheItem<T = any> {
  key: string;
  value: T;
  ttl?: number; // Time to live in milliseconds
  createdAt: number;
  lastAccessed: number;
  accessCount: number;
}

export interface CacheConfig {
  maxSize: number; // Maximum number of items in cache
  maxMemoryMB: number; // Maximum memory usage in MB
  defaultTTL: number; // Default TTL in milliseconds
  cleanupInterval: number; // Cleanup interval in milliseconds
  evictionPolicy: 'LRU' | 'LFU' | 'FIFO';
}

export interface CacheStats {
  totalItems: number;
  hitCount: number;
  missCount: number;
  evictionCount: number;
  memoryUsageMB: number;
  hitRate: number;
  averageAccessTime: number;
}

export interface CacheResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  stats?: CacheStats;
}

export interface BulkOperation {
  key: string;
  value?: any;
  ttl?: number;
  operation: 'GET' | 'SET' | 'DELETE';
}

export interface BulkResponse {
  results: Array<{
    key: string;
    success: boolean;
    data?: any;
    error?: string;
  }>;
  stats: CacheStats;
} 