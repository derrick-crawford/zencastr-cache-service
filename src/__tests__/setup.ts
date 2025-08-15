// Jest setup file
import { jest } from '@jest/globals';

// Mock console methods to reduce noise in tests
global.console = {
  ...console,
  log: jest.fn(),
  debug: jest.fn(),
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

// Set test timeout
jest.setTimeout(10000);

// Dummy test to prevent Jest from treating this as a test suite
describe('Setup', () => {
  test('should load setup file', () => {
    expect(true).toBe(true);
  });
}); 