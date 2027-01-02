import { ConfigService } from '@nestjs/config';
import { Env } from '../config/env.js';
import { PasswordHasher } from './password-hasher.js';

describe('PasswordHasher', () => {
  const hasher = new PasswordHasher({ get: () => 10 } as unknown as ConfigService<Env, true>);

  it('accepts the right password and rejects a wrong one', async () => {
    const hash = await hasher.hash('correct horse');

    expect(await hasher.verify('correct horse', hash)).toBe(true);
    expect(await hasher.verify('wrong horse', hash)).toBe(false);
  });

  it('never stores the password and salts every hash', async () => {
    const first = await hasher.hash('correct horse');
    const second = await hasher.hash('correct horse');

    expect(first).not.toContain('correct horse');
    expect(first).not.toBe(second);
  });

  it('rejects any password when there is no stored hash', async () => {
    expect(await hasher.verify('anything', undefined)).toBe(false);
  });

  it('rejects a hash it does not understand', async () => {
    expect(await hasher.verify('anything', 'plain-text')).toBe(false);
  });
});
