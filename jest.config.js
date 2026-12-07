module.exports = {
  testEnvironment: 'node',
  setupFilesAfterEnv: ['./tests/setup.js'],
  testTimeout: 60000, // Increased to 60 seconds for slow binary downloads
  verbose: true,
};
