import { offlineEnvironment } from './scripts/test-environment.mjs';

// Importing future configuration must never fall back to a private env file.
Object.assign(process.env, offlineEnvironment());

/** @type {import('jest').Config} */
export default {
  testEnvironment: 'node',
  transform: {},
  injectGlobals: false,
  testMatch: [
    '<rootDir>/tests/new-modules.test.mjs',
    '<rootDir>/tests/trust-reviews.test.mjs',
    '<rootDir>/tests/operations-http.test.mjs',
    '<rootDir>/tests/transaction-domain.test.mjs',
    '<rootDir>/tests/account-vertical.test.mjs',
    '<rootDir>/tests/home-products.test.mjs',
    '<rootDir>/tests/jest-bootstrap.test.mjs',
    '<rootDir>/tests/http-foundation.test.mjs',
    '<rootDir>/tests/session-contract.test.mjs',
    '<rootDir>/tests/products-contract.test.mjs',
    '<rootDir>/tests/requests-contract.test.mjs',
    '<rootDir>/tests/product-rules.test.mjs',
    '<rootDir>/tests/purchase-request-rules.test.mjs',
    '<rootDir>/tests/access-adapter.test.mjs',
    '<rootDir>/tests/product-adapter.test.mjs',
    '<rootDir>/tests/request-adapter.test.mjs',
    '<rootDir>/tests/authenticated-catalog-cache.test.mjs',
    '<rootDir>/tests/openapi-docs.test.mjs',
    '<rootDir>/tests/openapi-contract.test.mjs',
    '<rootDir>/tests/public-catalog.test.mjs',
  ],
  cacheDirectory: '<rootDir>/test-results/jest-cache',
  collectCoverage: false, // Enabled explicitly by test:coverage; no approved threshold yet.
  coverageProvider: 'v8',
  collectCoverageFrom: ['apps/api/dist/modules/{users,catalog,tutoring,agreements,payments,trust,notifications,administration}/**/*.js'],
  coverageDirectory: '<rootDir>/coverage/jest',
  coverageReporters: ['text-summary', 'json', 'json-summary', 'lcov', 'html'],
  watchman: false,
};
