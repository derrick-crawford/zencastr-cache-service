const axios = require('axios');

class CacheClient {
  constructor(baseURL = 'http://localhost:3000/api/v1') {
    this.baseURL = baseURL;
  }

  async set(key, value, ttl) {
    try {
      const response = await axios.post(`${this.baseURL}/cache/set`, {
        key,
        value,
        ttl,
      });
      return response.data;
    } catch (error) {
      console.error('Error setting cache value:', error.response?.data || error.message);
      throw error;
    }
  }

  async get(key) {
    try {
      const response = await axios.get(`${this.baseURL}/cache/get/${encodeURIComponent(key)}`);
      return response.data;
    } catch (error) {
      console.error('Error getting cache value:', error.response?.data || error.message);
      throw error;
    }
  }

  async delete(key) {
    try {
      const response = await axios.delete(`${this.baseURL}/cache/delete/${encodeURIComponent(key)}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting cache value:', error.response?.data || error.message);
      throw error;
    }
  }

  async has(key) {
    try {
      const response = await axios.get(`${this.baseURL}/cache/has/${encodeURIComponent(key)}`);
      return response.data;
    } catch (error) {
      console.error('Error checking cache key:', error.response?.data || error.message);
      throw error;
    }
  }

  async getStats() {
    try {
      const response = await axios.get(`${this.baseURL}/cache/stats`);
      return response.data;
    } catch (error) {
      console.error('Error getting cache stats:', error.response?.data || error.message);
      throw error;
    }
  }

  async bulk(operations) {
    try {
      const response = await axios.post(`${this.baseURL}/cache/bulk`, {
        operations,
      });
      return response.data;
    } catch (error) {
      console.error('Error performing bulk operations:', error.response?.data || error.message);
      throw error;
    }
  }
}

// Example usage
async function main() {
  const client = new CacheClient();

  console.log('🚀 Zencastr Cache Client Example\n');

  try {
    // 1. Set some values
    console.log('1. Setting cache values...');
    await client.set('user:123', { name: 'John Doe', email: 'john@example.com' }, 60000);
    await client.set('user:456', { name: 'Jane Smith', email: 'jane@example.com' }, 60000);
    await client.set('config:app', { theme: 'dark', language: 'en' }, 300000);
    console.log('✅ Values set successfully\n');

    // 2. Get values
    console.log('2. Getting cache values...');
    const user123 = await client.get('user:123');
    console.log('User 123:', user123.data);
    
    const user456 = await client.get('user:456');
    console.log('User 456:', user456.data);
    
    const config = await client.get('config:app');
    console.log('App config:', config.data);
    console.log('✅ Values retrieved successfully\n');

    // 3. Check existence
    console.log('3. Checking key existence...');
    const hasUser123 = await client.has('user:123');
    console.log('user:123 exists:', hasUser123.data);
    
    const hasNonExistent = await client.has('non:existent');
    console.log('non:existent exists:', hasNonExistent.data);
    console.log('✅ Existence checks completed\n');

    // 4. Bulk operations
    console.log('4. Performing bulk operations...');
    const bulkResult = await client.bulk([
      { operation: 'SET', key: 'bulk:1', value: 'value1', ttl: 30000 },
      { operation: 'SET', key: 'bulk:2', value: 'value2', ttl: 30000 },
      { operation: 'GET', key: 'user:123' },
      { operation: 'DELETE', key: 'config:app' },
    ]);
    console.log('Bulk operations result:', bulkResult.data);
    console.log('✅ Bulk operations completed\n');

    // 5. Get statistics
    console.log('5. Cache statistics...');
    const stats = await client.getStats();
    console.log('Cache stats:', stats.data);
    console.log('✅ Statistics retrieved\n');

    // 6. Delete a value
    console.log('6. Deleting a value...');
    await client.delete('user:456');
    const deletedUser = await client.get('user:456');
    console.log('Deleted user retrieval result:', deletedUser.success);
    console.log('✅ Deletion completed\n');

  } catch (error) {
    console.error('❌ Error in example:', error.message);
  }
}

// Run the example
if (require.main === module) {
  main().catch(console.error);
}

module.exports = CacheClient; 