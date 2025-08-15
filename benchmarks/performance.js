const axios = require('axios');

class PerformanceBenchmark {
  constructor(baseURL = 'http://localhost:3000/api/v1') {
    this.baseURL = baseURL;
  }

  async measureLatency(operation, iterations = 1000) {
    const times = [];
    
    for (let i = 0; i < iterations; i++) {
      const start = process.hrtime.bigint();
      
      try {
        await operation(i);
        const end = process.hrtime.bigint();
        const duration = Number(end - start) / 1000000; // Convert to milliseconds
        times.push(duration);
      } catch (error) {
        console.error(`Operation failed at iteration ${i}:`, error.message);
      }
    }
    
    return this.calculateStats(times);
  }

  calculateStats(times) {
    const sorted = times.sort((a, b) => a - b);
    const sum = times.reduce((a, b) => a + b, 0);
    const mean = sum / times.length;
    const median = sorted[Math.floor(sorted.length / 2)];
    const min = sorted[0];
    const max = sorted[sorted.length - 1];
    const p95 = sorted[Math.floor(sorted.length * 0.95)];
    const p99 = sorted[Math.floor(sorted.length * 0.99)];
    
    return {
      count: times.length,
      mean: mean.toFixed(2),
      median: median.toFixed(2),
      min: min.toFixed(2),
      max: max.toFixed(2),
      p95: p95.toFixed(2),
      p99: p99.toFixed(2),
      opsPerSec: (1000 / mean).toFixed(0),
    };
  }

  async benchmarkSet() {
    console.log('🔧 Benchmarking SET operations...');
    
    const stats = await this.measureLatency(async (i) => {
      await axios.post(`${this.baseURL}/cache/set`, {
        key: `benchmark:${i}`,
        value: { id: i, data: `value-${i}`, timestamp: Date.now() },
        ttl: 60000,
      });
    });
    
    console.log('SET Performance:');
    console.log(`  Operations: ${stats.count}`);
    console.log(`  Mean latency: ${stats.mean}ms`);
    console.log(`  Median latency: ${stats.median}ms`);
    console.log(`  P95 latency: ${stats.p95}ms`);
    console.log(`  P99 latency: ${stats.p99}ms`);
    console.log(`  Throughput: ${stats.opsPerSec} ops/sec\n`);
    
    return stats;
  }

  async benchmarkGet() {
    console.log('🔍 Benchmarking GET operations...');
    
    // First, populate cache with some data
    for (let i = 0; i < 1000; i++) {
      await axios.post(`${this.baseURL}/cache/set`, {
        key: `benchmark:${i}`,
        value: { id: i, data: `value-${i}`, timestamp: Date.now() },
        ttl: 60000,
      });
    }
    
    const stats = await this.measureLatency(async (i) => {
      await axios.get(`${this.baseURL}/cache/get/benchmark:${i % 1000}`);
    });
    
    console.log('GET Performance:');
    console.log(`  Operations: ${stats.count}`);
    console.log(`  Mean latency: ${stats.mean}ms`);
    console.log(`  Median latency: ${stats.median}ms`);
    console.log(`  P95 latency: ${stats.p95}ms`);
    console.log(`  P99 latency: ${stats.p99}ms`);
    console.log(`  Throughput: ${stats.opsPerSec} ops/sec\n`);
    
    return stats;
  }

  async benchmarkBulk() {
    console.log('📦 Benchmarking BULK operations...');
    
    const stats = await this.measureLatency(async (i) => {
      const operations = [];
      for (let j = 0; j < 100; j++) {
        operations.push({
          operation: 'SET',
          key: `bulk:${i}:${j}`,
          value: { id: `${i}:${j}`, data: `bulk-value-${i}-${j}` },
          ttl: 60000,
        });
      }
      
      await axios.post(`${this.baseURL}/cache/bulk`, { operations });
    }, 100); // Fewer iterations for bulk operations
    
    console.log('BULK Performance (100 operations per batch):');
    console.log(`  Batches: ${stats.count}`);
    console.log(`  Mean latency: ${stats.mean}ms`);
    console.log(`  Median latency: ${stats.median}ms`);
    console.log(`  P95 latency: ${stats.p95}ms`);
    console.log(`  P99 latency: ${stats.p99}ms`);
    console.log(`  Throughput: ${stats.opsPerSec} batches/sec`);
    console.log(`  Effective throughput: ${(stats.opsPerSec * 100).toFixed(0)} ops/sec\n`);
    
    return stats;
  }

  async benchmarkConcurrent(concurrency = 10) {
    console.log(`⚡ Benchmarking concurrent operations (${concurrency} concurrent requests)...`);
    
    const start = process.hrtime.bigint();
    
    const promises = [];
    for (let i = 0; i < 1000; i++) {
      promises.push(
        axios.post(`${this.baseURL}/cache/set`, {
          key: `concurrent:${i}`,
          value: { id: i, data: `concurrent-value-${i}` },
          ttl: 60000,
        }).catch(err => ({ error: err.message }))
      );
    }
    
    const results = await Promise.all(promises);
    const end = process.hrtime.bigint();
    const duration = Number(end - start) / 1000000; // Convert to milliseconds
    
    const successful = results.filter(r => !r.error).length;
    const failed = results.filter(r => r.error).length;
    const throughput = (successful / duration * 1000).toFixed(0);
    
    console.log('Concurrent Performance:');
    console.log(`  Total operations: ${results.length}`);
    console.log(`  Successful: ${successful}`);
    console.log(`  Failed: ${failed}`);
    console.log(`  Duration: ${duration.toFixed(2)}ms`);
    console.log(`  Throughput: ${throughput} ops/sec\n`);
    
    return { successful, failed, duration, throughput };
  }

  async benchmarkMemory() {
    console.log('💾 Benchmarking memory usage...');
    
    const initialStats = await axios.get(`${this.baseURL}/cache/stats`);
    const initialMemory = initialStats.data.data.memoryUsageMB;
    
    console.log(`Initial memory usage: ${initialMemory.toFixed(3)}MB`);
    
    // Add 10,000 items
    for (let i = 0; i < 10000; i++) {
      await axios.post(`${this.baseURL}/cache/set`, {
        key: `memory:${i}`,
        value: { 
          id: i, 
          data: `memory-test-${i}`.repeat(10), // Larger values
          timestamp: Date.now(),
          metadata: { test: true, iteration: i }
        },
        ttl: 300000,
      });
    }
    
    const finalStats = await axios.get(`${this.baseURL}/cache/stats`);
    const finalMemory = finalStats.data.data.memoryUsageMB;
    const memoryIncrease = finalMemory - initialMemory;
    
    console.log(`Final memory usage: ${finalMemory.toFixed(3)}MB`);
    console.log(`Memory increase: ${memoryIncrease.toFixed(3)}MB`);
    console.log(`Memory per item: ${(memoryIncrease / 10000).toFixed(3)}MB\n`);
    
    return { initialMemory, finalMemory, memoryIncrease };
  }

  async runAllBenchmarks() {
    console.log('🚀 Starting Zencastr Cache Performance Benchmarks\n');
    
    try {
      // Check if service is running
      await axios.get(`${this.baseURL}/health`);
      console.log('✅ Cache service is running\n');
    } catch (error) {
      console.error('❌ Cache service is not running. Please start the service first.');
      process.exit(1);
    }
    
    const results = {};
    
    results.set = await this.benchmarkSet();
    results.get = await this.benchmarkGet();
    results.bulk = await this.benchmarkBulk();
    results.concurrent = await this.benchmarkConcurrent();
    results.memory = await this.benchmarkMemory();
    
    console.log('📊 Benchmark Summary:');
    console.log('=====================');
    console.log(`SET Operations: ${results.set.opsPerSec} ops/sec`);
    console.log(`GET Operations: ${results.get.opsPerSec} ops/sec`);
    console.log(`BULK Operations: ${results.bulk.opsPerSec} batches/sec`);
    console.log(`Concurrent Operations: ${results.concurrent.throughput} ops/sec`);
    console.log(`Memory Efficiency: ${results.memory.memoryIncrease.toFixed(3)}MB for 10k items`);
    
    return results;
  }
}

// Run benchmarks if called directly
if (require.main === module) {
  const benchmark = new PerformanceBenchmark();
  benchmark.runAllBenchmarks().catch(console.error);
}

module.exports = PerformanceBenchmark; 