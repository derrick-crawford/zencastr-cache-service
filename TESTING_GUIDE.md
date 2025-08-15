# 🧪 Testing Guide - Zencastr Cache System

This guide provides essential instructions for testing the cache system to ensure it works correctly.

## 🚀 Quick Testing

### 1. Start the Service
```bash
npm install
npm run build
npm start
```

### 2. Run Tests
```bash
# Quick verification
node examples/client.js

# Automated tests
npm test

# Performance benchmarks
node benchmarks/performance.js
```

## 📋 Test Categories

### ✅ Core Functionality
- Set, get, delete operations
- All data types (string, number, boolean, array, object, null)
- TTL expiration and cleanup
- LRU eviction policy
- Memory management

### ✅ API Integration
- HTTP endpoints validation
- Error handling and edge cases
- Bulk operations
- Performance under load

### ✅ Real-World Scenarios
- Concurrent access
- High load testing
- Memory limits
- Cache warming patterns

## 🔍 Manual Verification

### Health Check
```bash
curl http://localhost:3000/api/v1/health
```

### Basic Operations
```bash
# Set a value
curl -X POST http://localhost:3000/api/v1/cache/set \
  -H "Content-Type: application/json" \
  -d '{"key": "test", "value": "hello world", "ttl": 60000}'

# Get the value
curl http://localhost:3000/api/v1/cache/get/test

# Check statistics
curl http://localhost:3000/api/v1/cache/stats
```

### TTL Testing
```bash
# Set item with short TTL
curl -X POST http://localhost:3000/api/v1/cache/set \
  -H "Content-Type: application/json" \
  -d '{"key": "expiring", "value": "will expire", "ttl": 1000}'

# Check immediately (should exist)
curl http://localhost:3000/api/v1/cache/get/expiring

# Wait 2 seconds, then check again (should be expired)
sleep 2
curl http://localhost:3000/api/v1/cache/get/expiring
```

## 🎯 Expected Results

### Performance Benchmarks
- **Single Operations**: < 1ms average latency
- **Bulk Operations**: < 5ms for 100 operations
- **Concurrent Requests**: 1000+ ops/sec
- **Memory Efficiency**: < 100 bytes overhead per item

### Statistics to Monitor
- **Hit Rate**: Should be > 80% for warmed cache
- **Memory Usage**: Should stay within configured limits
- **Eviction Count**: Should increase under load
- **Error Rate**: Should be < 1%

## 🐛 Troubleshooting

### Common Issues

1. **Server Not Starting**
   ```bash
   # Check if port is in use
   netstat -an | findstr :3000
   ```

2. **Build Errors**
   ```bash
   # Clean and rebuild
   rm -rf dist/
   npm run build
   ```

3. **Test Failures**
   ```bash
   # Run with verbose output
   npm test -- --verbose
   ```

## ✅ Verification Checklist

- [ ] Server starts without errors
- [ ] Health endpoint returns 200
- [ ] Basic set/get operations work
- [ ] TTL expiration works correctly
- [ ] LRU eviction functions properly
- [ ] Statistics are accurate
- [ ] Bulk operations succeed
- [ ] Error handling works
- [ ] Performance meets expectations
- [ ] Memory usage stays within limits
- [ ] Concurrent requests handled correctly
- [ ] All data types supported
- [ ] API responses are consistent

## 🎉 Success Criteria

The cache system is working correctly if:

1. **All tests pass** (>90% pass rate)
2. **Performance benchmarks meet targets**
3. **Memory usage stays within limits**
4. **No memory leaks detected**
5. **Error rate is < 1%**
6. **API responses are consistent and correct**

---

**Ready to test! Start with `node examples/client.js` for the quickest verification.** 🚀 