import { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { Connection } from 'mongoose';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';

export type TestApp = INestApplication<App>;

/** Starts the real app on an emptied test database. Rate limiting is off unless asked for. */
export async function createTestApp({ rateLimit = false } = {}): Promise<TestApp> {
  const builder = Test.createTestingModule({ imports: [AppModule] });
  if (!rateLimit) {
    builder.overrideGuard(ThrottlerGuard).useValue({ canActivate: () => true });
  }
  const app: TestApp = (await builder.compile()).createNestApplication();
  configureApp(app);
  await app.init();

  const database = app.get<Connection>(getConnectionToken());
  if (!database.name.endsWith('-test')) {
    throw new Error(`Refusing to empty "${database.name}": not a test database.`);
  }
  await database.dropDatabase();
  await database.syncIndexes();
  return app;
}

/** Registers a user and returns the Authorization header value for them. */
export async function signUp(app: TestApp, email: string): Promise<string> {
  const response = await request(app.getHttpServer())
    .post('/auth/register')
    .send({ email, password: 'a-long-password' })
    .expect(201);
  return `Bearer ${(response.body as { accessToken: string }).accessToken}`;
}
