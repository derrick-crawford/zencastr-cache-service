import request from 'supertest';
import { app } from '../index';

describe('Cache API Integration Tests', () => {
  describe('Health Check', () => {
    test('GET /api/v1/health should return healthy status', async () => {
      const response = await request(app)
        .get('/api/v1/health')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.status).toBe('healthy');
      expect(response.body.data.timestamp).toBeDefined();
      expect(response.body.data.uptime).toBeDefined();
    });
  });

  describe('Cache Operations', () => {
    test('POST /api/v1/cache/set should set a value', async () => {
      const testData = {
        key: 'test-key',
        value: { name: 'John', age: 30 },
        ttl: 60000
      };

      const response = await request(app)
        .post('/api/v1/cache/set')
        .send(testData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(testData.value);
      expect(response.body.stats).toBeDefined();
    });

    test('GET /api/v1/cache/get/:key should retrieve a value', async () => {
      // First set a value
      const testData = { name: 'Jane', email: 'jane@example.com' };
      await request(app)
        .post('/api/v1/cache/set')
        .send({ key: 'user:123', value: testData });

      // Then retrieve it
      const response = await request(app)
        .get('/api/v1/cache/get/user:123')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toEqual(testData);
    });

    test('GET /api/v1/cache/get/:key should return 404 for non-existent key', async () => {
      const response = await request(app)
        .get('/api/v1/cache/get/non-existent')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Key not found');
    });

    test('DELETE /api/v1/cache/delete/:key should delete a value', async () => {
      // First set a value
      await request(app)
        .post('/api/v1/cache/set')
        .send({ key: 'to-delete', value: 'delete me' });

      // Then delete it
      const deleteResponse = await request(app)
        .delete('/api/v1/cache/delete/to-delete')
        .expect(200);

      expect(deleteResponse.body.success).toBe(true);

      // Verify it's deleted
      const getResponse = await request(app)
        .get('/api/v1/cache/get/to-delete')
        .expect(404);

      expect(getResponse.body.success).toBe(false);
    });

    test('GET /api/v1/cache/has/:key should check existence', async () => {
      // Set a value
      await request(app)
        .post('/api/v1/cache/set')
        .send({ key: 'exists', value: 'yes' });

      // Check it exists
      const existsResponse = await request(app)
        .get('/api/v1/cache/has/exists')
        .expect(200);

      expect(existsResponse.body.success).toBe(true);
      expect(existsResponse.body.data).toBe(true);

      // Check non-existent key
      const notExistsResponse = await request(app)
        .get('/api/v1/cache/has/not-exists')
        .expect(200);

      expect(notExistsResponse.body.success).toBe(true);
      expect(notExistsResponse.body.data).toBe(false);
    });
  });

  describe('Cache Management', () => {
    test('GET /api/v1/cache/stats should return statistics', async () => {
      const response = await request(app)
        .get('/api/v1/cache/stats')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('totalItems');
      expect(response.body.data).toHaveProperty('hitCount');
      expect(response.body.data).toHaveProperty('missCount');
      expect(response.body.data).toHaveProperty('evictionCount');
      expect(response.body.data).toHaveProperty('memoryUsageMB');
      expect(response.body.data).toHaveProperty('hitRate');
    });

    test('POST /api/v1/cache/clear should clear all items', async () => {
      // Set some values
      await request(app)
        .post('/api/v1/cache/set')
        .send({ key: 'key1', value: 'value1' });
      await request(app)
        .post('/api/v1/cache/set')
        .send({ key: 'key2', value: 'value2' });

      // Clear cache
      const clearResponse = await request(app)
        .post('/api/v1/cache/clear')
        .expect(200);

      expect(clearResponse.body.success).toBe(true);
      expect(clearResponse.body.data).toBe('Cache cleared successfully');

      // Verify items are cleared
      const statsResponse = await request(app)
        .get('/api/v1/cache/stats')
        .expect(200);

      expect(statsResponse.body.data.totalItems).toBe(0);
    });

    test('GET /api/v1/cache/keys should return all keys', async () => {
      // Set some values
      await request(app)
        .post('/api/v1/cache/set')
        .send({ key: 'key1', value: 'value1' });
      await request(app)
        .post('/api/v1/cache/set')
        .send({ key: 'key2', value: 'value2' });

      const response = await request(app)
        .get('/api/v1/cache/keys')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toContain('key1');
      expect(response.body.data).toContain('key2');
    });

    test('GET /api/v1/cache/size should return cache size', async () => {
      // Set some values
      await request(app)
        .post('/api/v1/cache/set')
        .send({ key: 'size1', value: 'value1' });
      await request(app)
        .post('/api/v1/cache/set')
        .send({ key: 'size2', value: 'value2' });

      const response = await request(app)
        .get('/api/v1/cache/size')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Bulk Operations', () => {
    test('POST /api/v1/cache/bulk should handle multiple operations', async () => {
      const operations = [
        { operation: 'SET', key: 'bulk1', value: 'value1', ttl: 60000 },
        { operation: 'SET', key: 'bulk2', value: 'value2', ttl: 60000 },
        { operation: 'GET', key: 'bulk1' },
        { operation: 'DELETE', key: 'bulk2' }
      ];

      const response = await request(app)
        .post('/api/v1/cache/bulk')
        .send({ operations })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.results).toHaveLength(4);
      expect(response.body.data.results[0].success).toBe(true);
      expect(response.body.data.results[1].success).toBe(true);
      expect(response.body.data.results[2].success).toBe(true);
      expect(response.body.data.results[3].success).toBe(true);
    });

    test('POST /api/v1/cache/bulk should handle mixed success/failure', async () => {
      const operations = [
        { operation: 'SET', key: 'mixed1', value: 'value1' },
        { operation: 'GET', key: 'non-existent' },
        { operation: 'DELETE', key: 'mixed1' },
        { operation: 'GET', key: 'mixed1' }
      ];

      const response = await request(app)
        .post('/api/v1/cache/bulk')
        .send({ operations })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.results).toHaveLength(4);
      expect(response.body.data.results[0].success).toBe(true);
      expect(response.body.data.results[1].success).toBe(false);
      expect(response.body.data.results[2].success).toBe(true);
      expect(response.body.data.results[3].success).toBe(false);
    });
  });

  describe('Error Handling', () => {
    test('POST /api/v1/cache/set should validate required fields', async () => {
      const response = await request(app)
        .post('/api/v1/cache/set')
        .send({ key: 'test' }) // Missing value
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Key and value are required');
    });

    test('POST /api/v1/cache/set should handle missing key', async () => {
      const response = await request(app)
        .post('/api/v1/cache/set')
        .send({ value: 'test' }) // Missing key
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Key and value are required');
    });

    test('POST /api/v1/cache/bulk should validate operations array', async () => {
      const response = await request(app)
        .post('/api/v1/cache/bulk')
        .send({ operations: 'not-an-array' })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.error).toBe('Operations array is required');
    });

    test('POST /api/v1/cache/bulk should handle invalid operations', async () => {
      const operations = [
        { operation: 'INVALID', key: 'test' }
      ];

      const response = await request(app)
        .post('/api/v1/cache/bulk')
        .send({ operations })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.results[0].success).toBe(false);
      expect(response.body.data.results[0].error).toContain('Unknown operation');
    });
  });

  describe('TTL and Expiration', () => {
    test('should handle TTL expiration via API', async () => {
      // Set a value with short TTL
      await request(app)
        .post('/api/v1/cache/set')
        .send({ key: 'expiring', value: 'will expire', ttl: 100 });

      const immediateResponse = await request(app)
        .get('/api/v1/cache/get/expiring')
        .expect(200);

      expect(immediateResponse.body.success).toBe(true);

      await new Promise(resolve => setTimeout(resolve, 150));

      const expiredResponse = await request(app)
        .get('/api/v1/cache/get/expiring')
        .expect(404);

      expect(expiredResponse.body.success).toBe(false);
      expect(expiredResponse.body.error).toBe('Item expired');
    });
  });

  describe('Performance and Load', () => {
    test('should handle rapid requests', async () => {
      const promises = [];

      for (let i = 0; i < 50; i++) {
        promises.push(
          request(app)
            .post('/api/v1/cache/set')
            .send({ key: `rapid${i}`, value: `value${i}` })
            .expect(200)
        );
      }

      const responses = await Promise.all(promises);
      
      responses.forEach(response => {
        expect(response.body.success).toBe(true);
      });
    });

    test('should handle concurrent operations', async () => {
      const promises = [];

      for (let i = 0; i < 25; i++) {
        promises.push(
          request(app)
            .post('/api/v1/cache/set')
            .send({ key: `concurrent${i}`, value: `value${i}` })
        );
        promises.push(
          request(app)
            .get(`/api/v1/cache/get/concurrent${i}`)
        );
      }

      const responses = await Promise.all(promises);

      const successfulResponses = responses.filter(r => r.body.success);
      expect(successfulResponses.length).toBeGreaterThan(responses.length * 0.8);
    });
  });

  describe('Data Types and Edge Cases', () => {
    test('should handle different data types', async () => {
      const testCases = [
        { key: 'string', value: 'hello world' },
        { key: 'number', value: 42 },
        { key: 'boolean', value: true },
        { key: 'array', value: [1, 2, 3] },
        { key: 'object', value: { name: 'test', active: true } },
        { key: 'null', value: null }
      ];

      for (const testCase of testCases) {
        // Set value
        const setResponse = await request(app)
          .post('/api/v1/cache/set')
          .send(testCase)
          .expect(200);

        expect(setResponse.body.success).toBe(true);

        // Get value
        const getResponse = await request(app)
          .get(`/api/v1/cache/get/${testCase.key}`)
          .expect(200);

        expect(getResponse.body.success).toBe(true);
        expect(getResponse.body.data).toEqual(testCase.value);
      }
    });

    test('should handle special characters in keys', async () => {
      const specialKeys = [
        'key with spaces',
        'key-with-dashes',
        'key:with:colons',
        'key/with/slashes',
        'key@with@symbols'
      ];

      for (const key of specialKeys) {
        const response = await request(app)
          .post('/api/v1/cache/set')
          .send({ key, value: 'test' })
          .expect(200);

        expect(response.body.success).toBe(true);

        const getResponse = await request(app)
          .get(`/api/v1/cache/get/${encodeURIComponent(key)}`)
          .expect(200);

        expect(getResponse.body.success).toBe(true);
      }
    });
  });
}); 