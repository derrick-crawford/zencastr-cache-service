import { Router } from 'express';
import { CacheController } from './CacheController';

export function createRoutes(cacheController: CacheController): Router {
  const router = Router();

  // Cache operations
  router.post('/cache/set', (req, res) => cacheController.set(req, res));
  router.get('/cache/get/:key', (req, res) => cacheController.get(req, res));
  router.delete('/cache/delete/:key', (req, res) => cacheController.delete(req, res));
  router.get('/cache/has/:key', (req, res) => cacheController.has(req, res));

  // Cache management
  router.get('/cache/stats', (req, res) => cacheController.getStats(req, res));
  router.post('/cache/clear', (req, res) => cacheController.clear(req, res));
  router.get('/cache/keys', (req, res) => cacheController.getKeys(req, res));
  router.get('/cache/size', (req, res) => cacheController.getSize(req, res));

  // Bulk operations
  router.post('/cache/bulk', (req, res) => cacheController.bulk(req, res));

  // Health check
  router.get('/health', (req, res) => {
    res.json({
      success: true,
      data: {
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
      },
    });
  });

  return router;
} 