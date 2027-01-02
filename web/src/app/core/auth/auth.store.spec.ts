import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../api-url';
import { authInterceptor } from './auth.interceptor';
import { AuthStore } from './auth.store';

const API = 'http://api.test';
const session = { accessToken: 'token-1', user: { id: 'u1', email: 'asha@example.com' } };
const credentials = { email: 'asha@example.com', password: 'a-long-password' };

describe('AuthStore', () => {
  let auth: AuthStore;
  let http: HttpClient;
  let server: HttpTestingController;

  const setUp = () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
      ],
    });
    auth = TestBed.inject(AuthStore);
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
  };
  const signIn = async () => {
    const done = auth.login(credentials);
    server.expectOne(`${API}/auth/login`).flush(session);
    await done;
  };

  beforeEach(() => {
    localStorage.clear();
    setUp();
  });
  afterEach(() => server.verify());

  it('starts signed out', () => {
    expect(auth.user()).toBeNull();
    expect(auth.available).toBe(true);
  });

  it('signs in, and stays signed in after a reload', async () => {
    await signIn();
    expect(auth.user()).toEqual(session.user);

    setUp();
    expect(auth.user()).toEqual(session.user);
  });

  it('stays signed out when the password is wrong', async () => {
    const attempt = auth.login(credentials);
    server
      .expectOne(`${API}/auth/login`)
      .flush({ message: 'Invalid' }, { status: 401, statusText: 'Unauthorized' });

    await expect(attempt).rejects.toMatchObject({ status: 401 });
    expect(auth.user()).toBeNull();
  });

  it('sends the token to the API and to nowhere else', async () => {
    await signIn();

    http.get(`${API}/jobs`).subscribe();
    http.get('https://elsewhere.example/data').subscribe();
    http.get(`${API}.evil.example/jobs`).subscribe();

    expect(server.expectOne(`${API}/jobs`).request.headers.get('Authorization')).toBe(
      'Bearer token-1',
    );
    for (const url of ['https://elsewhere.example/data', `${API}.evil.example/jobs`]) {
      expect(server.expectOne(url).request.headers.has('Authorization')).toBe(false);
    }
  });

  it('signs out when the API stops accepting the token', async () => {
    await signIn();

    http.get(`${API}/jobs`).subscribe({ error: () => undefined });
    server.expectOne(`${API}/jobs`).flush(null, { status: 401, statusText: 'Unauthorized' });

    expect(auth.user()).toBeNull();
    expect(localStorage.getItem('job-tracker.session.v1')).toBeNull();
  });

  it('ignores a saved session it cannot read', () => {
    localStorage.setItem('job-tracker.session.v1', '{broken');
    setUp();

    expect(auth.user()).toBeNull();
  });
});
