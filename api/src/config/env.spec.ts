import { validateEnv } from './env.js';

describe('validateEnv', () => {
  const valid = {
    MONGODB_URI: 'mongodb://127.0.0.1:27017/job-tracker',
    JWT_SECRET: 'x'.repeat(32),
  };

  it('fills in defaults and converts numbers', () => {
    expect(validateEnv({ ...valid, PORT: '4000' })).toEqual({
      ...valid,
      PORT: 4000,
      WEB_ORIGIN: 'http://localhost:4200',
      PASSWORD_COST: 15,
    });
  });

  it('names every setting that is wrong', () => {
    expect(() => validateEnv({ JWT_SECRET: 'short' })).toThrow(
      /MONGODB_URI.*JWT_SECRET must be at least 32 characters/,
    );
  });
});
