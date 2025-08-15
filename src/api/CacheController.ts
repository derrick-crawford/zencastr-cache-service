import { Request, Response } from 'express';
import { Cache } from '../core/Cache';
import { BulkOperation, BulkResponse } from '../types';

export class CacheController {
  private cache: Cache;

  constructor(cache: Cache) {
    this.cache = cache;
  }

  /**
   * Set a value in the cache
   * POST /cache/set
   */
  set(req: Request, res: Response): void {
    try {
      const { key, value, ttl } = req.body;

      if (!key || value === undefined) {
        res.status(400).json({
          success: false,
          error: 'Key and value are required',
        });
        return;
      }

      const result = this.cache.set(key, value, ttl);
      res.status(result.success ? 200 : 400).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  }

  /**
   * Get a value from the cache
   * GET /cache/get/:key
   */
  get(req: Request, res: Response): void {
    try {
      const { key } = req.params;

      if (!key) {
        res.status(400).json({
          success: false,
          error: 'Key is required',
        });
        return;
      }

      const result = this.cache.get(key);
      res.status(result.success ? 200 : 404).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  }

  /**
   * Delete a value from the cache
   * DELETE /cache/delete/:key
   */
  delete(req: Request, res: Response): void {
    try {
      const { key } = req.params;

      if (!key) {
        res.status(400).json({
          success: false,
          error: 'Key is required',
        });
        return;
      }

      const result = this.cache.delete(key);
      res.status(result.success ? 200 : 404).json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  }

  /**
   * Check if a key exists in the cache
   * GET /cache/has/:key
   */
  has(req: Request, res: Response): void {
    try {
      const { key } = req.params;

      if (!key) {
        res.status(400).json({
          success: false,
          error: 'Key is required',
        });
        return;
      }

      const exists = this.cache.has(key);
      res.json({
        success: true,
        data: exists,
        stats: this.cache.getStats(),
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  }

  /**
   * Get cache statistics
   * GET /cache/stats
   */
  getStats(req: Request, res: Response): void {
    try {
      const stats = this.cache.getStats();
      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  }

  /**
   * Clear all items from the cache
   * POST /cache/clear
   */
  clear(req: Request, res: Response): void {
    try {
      this.cache.clear();
      res.json({
        success: true,
        data: 'Cache cleared successfully',
        stats: this.cache.getStats(),
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  }

  /**
   * Get all keys in the cache
   * GET /cache/keys
   */
  getKeys(req: Request, res: Response): void {
    try {
      const keys = this.cache.keys();
      res.json({
        success: true,
        data: keys,
        stats: this.cache.getStats(),
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  }

  /**
   * Get cache size
   * GET /cache/size
   */
  getSize(req: Request, res: Response): void {
    try {
      const size = this.cache.size();
      res.json({
        success: true,
        data: size,
        stats: this.cache.getStats(),
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  }

  /**
   * Bulk operations
   * POST /cache/bulk
   */
  bulk(req: Request, res: Response): void {
    try {
      const { operations } = req.body as { operations: BulkOperation[] };

      if (!Array.isArray(operations)) {
        res.status(400).json({
          success: false,
          error: 'Operations array is required',
        });
        return;
      }

      const results = operations.map((op) => {
        try {
          switch (op.operation) {
            case 'GET':
              const getResult = this.cache.get(op.key);
              return {
                key: op.key,
                success: getResult.success,
                data: getResult.data,
                error: getResult.error,
              };
            case 'SET':
              if (op.value === undefined) {
                return {
                  key: op.key,
                  success: false,
                  error: 'Value is required for SET operation',
                };
              }
              const setResult = this.cache.set(op.key, op.value, op.ttl);
              return {
                key: op.key,
                success: setResult.success,
                data: setResult.data,
                error: setResult.error,
              };
            case 'DELETE':
              const deleteResult = this.cache.delete(op.key);
              return {
                key: op.key,
                success: deleteResult.success,
                data: deleteResult.data,
                error: deleteResult.error,
              };
            default:
              return {
                key: op.key,
                success: false,
                error: `Unknown operation: ${op.operation}`,
              };
          }
        } catch (error) {
          return {
            key: op.key,
            success: false,
            error: error instanceof Error ? error.message : 'Operation failed',
          };
        }
      });

      const response: BulkResponse = {
        results,
        stats: this.cache.getStats(),
      };

      res.json({
        success: true,
        data: response,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: error instanceof Error ? error.message : 'Internal server error',
      });
    }
  }
} 