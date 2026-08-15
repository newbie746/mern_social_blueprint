// Runs before any test file is imported (Jest "setupFiles"). server.js
// validates required env vars at import time, so they must exist before
// the test file's own imports execute.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_do_not_use_in_production';
// Unused by the tests themselves (mongodb-memory-server provides the real
// connection string), but validateEnv() requires the key to be present.
process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/unused_in_tests';
