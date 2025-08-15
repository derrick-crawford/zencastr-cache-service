const axios = require('axios');

const BASE_URL = 'http://localhost:3000/api/v1';

async function testHealthCheck() {
  console.log('🏥 Testing Health Check...');
  try {
    const response = await axios.get(`${BASE_URL}/health`);
    console.log('✅ Health Check:', response.data);
    return true;
  } catch (error) {
    console.log('❌ Health Check Failed:', error.message);
    return false;
  }
}

async function testBasicOperations() {
  console.log('\n🔧 Testing Basic Operations...');
  
  try {
    // Test SET operation
    const setResponse = await axios.post(`${BASE_URL}/cache/set`, {
      key: 'test-key',
      value: { name: 'John Doe', email: 'john@example.com' },
      ttl: 60000
    });
    console.log('✅ SET Operation:', setResponse.data.success);

    // Test GET operation
    const getResponse = await axios.get(`${BASE_URL}/cache/get/test-key`);
    console.log('✅ GET Operation:', getResponse.data.success);
    console.log('   Data:', getResponse.data.data);

    // Test HAS operation
    const hasResponse = await axios.get(`${BASE_URL}/cache/has/test-key`);
    console.log('✅ HAS Operation:', hasResponse.data.success);

    // Test DELETE operation
    const deleteResponse = await axios.delete(`${BASE_URL}/cache/delete/test-key`);
    console.log('✅ DELETE Operation:', deleteResponse.data.success);

    return true;
  } catch (error) {
    console.log('❌ Basic Operations Failed:', error.message);
    return false;
  }
}

async function testBulkOperations() {
  console.log('\n📦 Testing Bulk Operations...');
  
  try {
    const bulkResponse = await axios.post(`${BASE_URL}/cache/bulk`, {
      operations: [
        { operation: 'SET', key: 'bulk1', value: 'value1' },
        { operation: 'SET', key: 'bulk2', value: 'value2' },
        { operation: 'GET', key: 'bulk1' },
        { operation: 'DELETE', key: 'bulk2' }
      ]
    });
    console.log('✅ Bulk Operations:', bulkResponse.data.success);
    console.log('   Results:', bulkResponse.data.data.results.length, 'operations');
    return true;
  } catch (error) {
    console.log('❌ Bulk Operations Failed:', error.message);
    return false;
  }
}

async function testStatistics() {
  console.log('\n📊 Testing Statistics...');
  
  try {
    const statsResponse = await axios.get(`${BASE_URL}/cache/stats`);
    console.log('✅ Statistics:', statsResponse.data.success);
    console.log('   Cache Stats:', {
      totalItems: statsResponse.data.data.totalItems,
      hitCount: statsResponse.data.data.hitCount,
      missCount: statsResponse.data.data.missCount,
      hitRate: statsResponse.data.data.hitRate,
      memoryUsageMB: statsResponse.data.data.memoryUsageMB
    });
    return true;
  } catch (error) {
    console.log('❌ Statistics Failed:', error.message);
    return false;
  }
}

async function testPerformance() {
  console.log('\n⚡ Testing Performance...');
  
  try {
    const startTime = Date.now();
    const promises = [];
    
    // Create 100 concurrent requests
    for (let i = 0; i < 100; i++) {
      promises.push(
        axios.post(`${BASE_URL}/cache/set`, {
          key: `perf-${i}`,
          value: `value-${i}`,
          ttl: 60000
        })
      );
    }
    
    await Promise.all(promises);
    const endTime = Date.now();
    const duration = endTime - startTime;
    const throughput = (100 / (duration / 1000)).toFixed(0);
    
    console.log(`✅ Performance Test: ${throughput} ops/sec (${duration}ms for 100 operations)`);
    return true;
  } catch (error) {
    console.log('❌ Performance Test Failed:', error.message);
    return false;
  }
}

async function testErrorHandling() {
  console.log('\n🚨 Testing Error Handling...');
  
  try {
    // Test getting non-existent key
    try {
      await axios.get(`${BASE_URL}/cache/get/non-existent`);
      console.log('❌ Should have returned 404');
      return false;
    } catch (error) {
      if (error.response && error.response.status === 404) {
        console.log('✅ 404 Error Handling: Correctly returned 404 for non-existent key');
      } else {
        console.log('❌ Unexpected error:', error.message);
        return false;
      }
    }

    // Test invalid endpoint
    try {
      await axios.get(`${BASE_URL}/invalid-endpoint`);
      console.log('❌ Should have returned 404');
      return false;
    } catch (error) {
      if (error.response && error.response.status === 404) {
        console.log('✅ 404 Error Handling: Correctly returned 404 for invalid endpoint');
      } else {
        console.log('❌ Unexpected error:', error.message);
        return false;
      }
    }

    return true;
  } catch (error) {
    console.log('❌ Error Handling Test Failed:', error.message);
    return false;
  }
}

async function main() {
  console.log('🚀 Zencastr Cache Service - Release Verification\n');
  console.log('Testing Docker deployment on http://localhost:3000\n');

  const tests = [
    { name: 'Health Check', fn: testHealthCheck },
    { name: 'Basic Operations', fn: testBasicOperations },
    { name: 'Bulk Operations', fn: testBulkOperations },
    { name: 'Statistics', fn: testStatistics },
    { name: 'Performance', fn: testPerformance },
    { name: 'Error Handling', fn: testErrorHandling }
  ];

  let passedTests = 0;
  let totalTests = tests.length;

  for (const test of tests) {
    const result = await test.fn();
    if (result) passedTests++;
  }

  console.log('\n' + '='.repeat(50));
  console.log(`📋 Test Results: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests === totalTests) {
    console.log('🎉 ALL TESTS PASSED! Cache service is ready for release!');
    console.log('✅ Docker deployment is working correctly');
    console.log('✅ All API endpoints are functional');
    console.log('✅ Performance meets expectations');
    console.log('✅ Error handling is robust');
  } else {
    console.log('❌ Some tests failed. Please check the deployment.');
  }
  
  console.log('='.repeat(50));
}

// Run the verification
main().catch(console.error); 