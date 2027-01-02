import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from '../../app.config';
import { API_URL } from '../../core/api-url';
import { JobsStore } from '../../core/jobs/jobs.store';

const API = 'http://api.test';
const session = { accessToken: 'token-1', user: { id: 'u1', email: 'asha@example.com' } };

describe('Account page', () => {
  let harness: RouterTestingHarness;
  let page: HTMLElement;
  let server: HttpTestingController;

  const fill = (id: string, value: string) => {
    const input = page.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const submit = async () => {
    fill('email', 'asha@example.com');
    fill('password', 'a-long-password');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
  };
  const button = (text: string) =>
    [...page.querySelectorAll('button')].find((item) => item.textContent?.includes(text))!;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        ...appConfig.providers,
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
      ],
    });
    server = TestBed.inject(HttpTestingController);
    harness = await RouterTestingHarness.create('/account');
    await harness.fixture.whenStable();
    page = harness.fixture.nativeElement;
  });
  afterEach(() => server.verify());

  it('signs in, then shows the jobs from the account in place of the sample jobs', async () => {
    const store = TestBed.inject(JobsStore);
    expect(store.jobs().length).toBeGreaterThan(0);

    await submit();
    server.expectOne(`${API}/auth/login`).flush(session);
    await vi.waitFor(() => server.expectOne(`${API}/jobs`).flush([]));
    await harness.fixture.whenStable();

    expect(store.jobs()).toEqual([]);
    expect(page.textContent).toContain('asha@example.com');
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/board'));
  });

  it('creates an account when that mode is chosen', async () => {
    button('Create an account instead').click();
    await harness.fixture.whenStable();

    await submit();
    const request = server.expectOne(`${API}/auth/register`);
    expect(request.request.body).toEqual({
      email: 'asha@example.com',
      password: 'a-long-password',
    });
    request.flush(session);
    await vi.waitFor(() => server.expectOne(`${API}/jobs`).flush([]));
  });

  it.each([
    [401, 'Wrong email or password.'],
    [409, 'already exists'],
    [429, 'Too many attempts'],
    [0, 'cannot be reached'],
  ])('explains a %s failure and stays signed out', async (status, message) => {
    await submit();
    const request = server.expectOne(`${API}/auth/login`);
    if (status === 0) {
      request.error(new ProgressEvent('error'));
    } else {
      request.flush(null, { status, statusText: 'Error' });
    }

    await vi.waitFor(() =>
      expect(page.querySelector('[role="alert"]')?.textContent).toContain(message),
    );
    expect(TestBed.inject(Router).url).toBe('/account');
  });

  it('does not send details that are clearly invalid', async () => {
    fill('email', 'not-an-email');
    fill('password', 'short');
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();

    expect(page.querySelectorAll('mat-error')).toHaveLength(2);
  });

  it('goes back to the sample jobs after signing out', async () => {
    await submit();
    server.expectOne(`${API}/auth/login`).flush(session);
    await vi.waitFor(() => server.expectOne(`${API}/jobs`).flush([]));
    await harness.navigateByUrl('/account');
    await harness.fixture.whenStable();

    button('Sign out').click();
    await harness.fixture.whenStable();

    await vi.waitFor(() => expect(TestBed.inject(JobsStore).jobs().length).toBeGreaterThan(0));
    expect(localStorage.getItem('job-tracker.session.v1')).toBeNull();
  });
});
