/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  globalSetup: '<rootDir>/tests/globalSetup.ts',
  testMatch: ['**/tests/**/*.test.ts'],
  testTimeout: 30000,
};
