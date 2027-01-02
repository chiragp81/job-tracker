import request from 'supertest';
import { createTestApp, TestApp } from './test-app.js';

describe('Auth', () => {
  let app: TestApp;
  const http = () => request(app.getHttpServer());
  const credentials = { email: 'asha@example.com', password: 'a-long-password' };

  beforeAll(async () => {
    app = await createTestApp();
    await http().post('/auth/register').send(credentials).expect(201);
  });
  afterAll(() => app.close());

  it('registers a user and returns a token that works', async () => {
    const { body } = await http()
      .post('/auth/register')
      .send({ email: '  New.User@Example.com ', password: 'a-long-password' })
      .expect(201);

    expect(body.user).toEqual({ id: expect.any(String), email: 'new.user@example.com' });
    expect(JSON.stringify(body)).not.toContain('password');
    await http()
      .get('/auth/me')
      .set('Authorization', `Bearer ${body.accessToken}`)
      .expect(200, body.user);
  });

  it('refuses a second account with the same email, whatever the letter case', async () => {
    await http()
      .post('/auth/register')
      .send({ ...credentials, email: 'ASHA@example.com' })
      .expect(409);
  });

  it.each([
    [{ email: 'not-an-email', password: 'a-long-password' }],
    [{ email: 'short@example.com', password: 'short' }],
    [{ ...credentials, isAdmin: true }],
    [{}],
  ])('rejects invalid sign-up details %j', async (body) => {
    await http().post('/auth/register').send(body).expect(400);
  });

  it('logs in with the right password', async () => {
    const { body } = await http().post('/auth/login').send(credentials).expect(200);

    expect(body.user.email).toBe(credentials.email);
    expect(body.accessToken).toEqual(expect.any(String));
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrongPassword = await http()
      .post('/auth/login')
      .send({ ...credentials, password: 'not-the-password' })
      .expect(401);
    const unknownEmail = await http()
      .post('/auth/login')
      .send({ ...credentials, email: 'nobody@example.com' })
      .expect(401);

    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it.each([
    ['no token', undefined],
    ['a malformed token', 'Bearer not-a-token'],
    ['another scheme', 'Basic abc'],
  ])('turns away a request with %s', async (_name, header) => {
    const call = http().get('/auth/me');
    await (header ? call.set('Authorization', header) : call).expect(401);
  });

  it('lets only the web app call it from a browser', async () => {
    const preflight = (origin: string) =>
      http()
        .options('/auth/login')
        .set('Origin', origin)
        .set('Access-Control-Request-Method', 'POST');

    const allowed = await preflight('http://localhost:4200');
    const other = await preflight('https://elsewhere.example');

    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:4200');
    expect(other.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('leaves the health check open', async () => {
    await http().get('/health').expect(200, { status: 'ok' });
  });
});

describe('Auth rate limit', () => {
  let app: TestApp;

  beforeAll(async () => {
    app = await createTestApp({ rateLimit: true });
  });
  afterAll(() => app.close());

  it('blocks sign-in attempts after ten in a minute', async () => {
    const attempt = () =>
      request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'asha@example.com', password: 'a-wrong-password' });

    for (let count = 0; count < 10; count++) {
      await attempt().expect(401);
    }
    await attempt().expect(429);
  });
});
