/**
 * Jest configuration for the API / integration layer of the Group 8 suite.
 *
 * Tests run against a LIVE Library Management System instance (default
 * http://localhost:3000, override with the BASE_URL env var). The SUT must be
 * seeded and started before the suite runs — see README.md and `npm run test:ci`.
 */
module.exports = {
  testEnvironment: 'node',
  // Only the API/integration layer is owned by Jest. The UI/E2E layer is
  // driven by Playwright (tests/e2e) and must NOT be collected here.
  roots: ['<rootDir>/tests/api'],
  testMatch: ['**/*.test.js'],
  // A generous timeout: every test talks to the network and may create fixtures.
  testTimeout: 30000,
  reporters: [
    'default',
    ['jest-junit', {
      outputDirectory: 'reports/junit',
      outputName: 'api-results.xml',
      suiteName: 'Group 8 — API & Integration',
      classNameTemplate: '{filepath}',
      titleTemplate: '{title}',
      ancestorSeparator: ' › '
    }]
  ]
};
