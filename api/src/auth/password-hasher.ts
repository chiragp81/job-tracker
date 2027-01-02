import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { Env } from '../config/env.js';

const KEY_LENGTH = 64;
const BLOCK_SIZE = 8;
const PARALLELIZATION = 3;

/**
 * Hashes passwords with scrypt from Node's own crypto module.
 * A stored hash reads `scrypt$<cost>$<salt>$<key>`, so the cost can be raised
 * later without breaking existing hashes.
 */
@Injectable()
export class PasswordHasher {
  private readonly cost: number;
  private placeholder?: Promise<string>;

  constructor(config: ConfigService<Env, true>) {
    this.cost = config.get('PASSWORD_COST', { infer: true });
  }

  async hash(password: string): Promise<string> {
    const salt = randomBytes(16);
    const key = await derive(password, salt, this.cost);
    return ['scrypt', this.cost, salt.toString('base64'), key.toString('base64')].join('$');
  }

  /**
   * Checks a password against a stored hash. With no stored hash (unknown
   * user) it still does the same work and returns false, so the response time
   * does not reveal which emails are registered.
   */
  async verify(password: string, stored: string | undefined): Promise<boolean> {
    const [scheme, cost, salt, key] = (stored ?? (await this.placeholderHash())).split('$');
    if (scheme !== 'scrypt' || !salt || !key) {
      return false;
    }
    const expected = Buffer.from(key, 'base64');
    const actual = await derive(password, Buffer.from(salt, 'base64'), Number(cost));
    const matches = actual.length === expected.length && timingSafeEqual(actual, expected);
    return stored !== undefined && matches;
  }

  private placeholderHash(): Promise<string> {
    this.placeholder ??= this.hash(randomBytes(16).toString('hex'));
    return this.placeholder;
  }
}

function derive(password: string, salt: Buffer, cost: number): Promise<Buffer> {
  if (!Number.isInteger(cost) || cost < 10 || cost > 20) {
    return Promise.reject(new Error('Unsupported password hash cost'));
  }
  const N = 2 ** cost;
  const options = { N, r: BLOCK_SIZE, p: PARALLELIZATION, maxmem: 256 * N * BLOCK_SIZE };
  return new Promise((resolve, reject) => {
    scrypt(password, salt, KEY_LENGTH, options, (error, key) =>
      error ? reject(error) : resolve(key),
    );
  });
}
