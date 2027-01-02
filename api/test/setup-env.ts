// End-to-end tests use their own database and a cheap password cost.
process.env.MONGODB_URI =
  process.env.MONGODB_URI_TEST ?? 'mongodb://127.0.0.1:27017/job-tracker-test';
process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters';
process.env.PASSWORD_COST = '10';
