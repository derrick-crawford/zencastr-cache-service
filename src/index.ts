import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import { Cache } from './core/Cache';
import { CacheController } from './api/CacheController';
import { createRoutes } from './api/routes';

// Configuration
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || 'localhost';

// Create cache instance with optimized configuration
const cache = new Cache({
  maxSize: 100000, // 100k items
  maxMemoryMB: 500, // 500MB
  defaultTTL: 300000, // 5 minutes
  cleanupInterval: 60000, // 1 minute
  evictionPolicy: 'LRU',
});

const app = express();

app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(compression());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again later.',
  },
});
app.use(limiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

const cacheController = new CacheController(cache);

const routes = createRoutes(cacheController);
app.use('/api/v1', routes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    success: true,
    data: {
      service: 'Zencastr Cache Service',
      version: '1.0.0',
      description: 'High-performance in-memory caching service',
      endpoints: {
        health: '/api/v1/health',
        cache: {
          set: 'POST /api/v1/cache/set',
          get: 'GET /api/v1/cache/get/:key',
          delete: 'DELETE /api/v1/cache/delete/:key',
          has: 'GET /api/v1/cache/has/:key',
          stats: 'GET /api/v1/cache/stats',
          clear: 'POST /api/v1/cache/clear',
          keys: 'GET /api/v1/cache/keys',
          size: 'GET /api/v1/cache/size',
          bulk: 'POST /api/v1/cache/bulk',
        },
      },
      documentation: 'See README.md for detailed API documentation',
    },
  });
});

app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.originalUrl,
  });
});

app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  cache.destroy();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  cache.destroy();
  process.exit(0);
});

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`🚀 Zencastr Cache Service running on http://${HOST}:${PORT}`);
    console.log(`📊 Cache stats: ${JSON.stringify(cache.getStats(), null, 2)}`);
    console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`⚡ Max cache size: ${cache['config'].maxSize} items`);
    console.log(`💾 Max memory: ${cache['config'].maxMemoryMB}MB`);
    console.log(`⏰ Default TTL: ${cache['config'].defaultTTL}ms`);
    console.log(`🔄 Eviction policy: ${cache['config'].evictionPolicy}`);
  });
}

export { app, cache }; 