import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../api-url';
import { AuthStore } from '../auth/auth.store';
import { demoJobs } from './demo-jobs';
import { HttpJobsRepository } from './http-jobs.repository';
import { Job } from './job.model';
import { JobsRepository } from './jobs.repository';
import { LocalJobsRepository } from './local-jobs.repository';
import { SessionJobsRepository } from './session-jobs.repository';

const API = 'http://api.test';

describe('Job storage on the server', () => {
  let server: HttpTestingController;
  const [draft] = demoJobs(new Date());
  const stored = { ...draft, id: 'j1' } as Job;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: API_URL, useValue: API },
        { provide: JobsRepository, useClass: SessionJobsRepository },
      ],
    });
    server = TestBed.inject(HttpTestingController);
  });
  afterEach(() => server.verify());

  it('lists, changes and removes jobs through the API', async () => {
    const repository = TestBed.inject(HttpJobsRepository);

    const list = repository.list();
    server.expectOne({ method: 'GET', url: `${API}/jobs` }).flush([stored]);
    expect(await list).toEqual([stored]);

    const update = repository.update('j1', { notes: 'Called' });
    const patch = server.expectOne({ method: 'PATCH', url: `${API}/jobs/j1` });
    expect(patch.request.body).toEqual({ notes: 'Called' });
    patch.flush({ ...stored, notes: 'Called' });
    expect((await update).notes).toBe('Called');

    const remove = repository.remove('j1');
    server.expectOne({ method: 'DELETE', url: `${API}/jobs/j1` }).flush(null);
    await remove;
  });

  it('sends a large import in batches the API accepts', async () => {
    const repository = TestBed.inject(HttpJobsRepository);
    const drafts = Array.from({ length: 501 }, () => draft);

    const created = repository.create(drafts);
    const first = server.expectOne(`${API}/jobs/batch`);
    expect(first.request.body.jobs).toHaveLength(500);
    first.flush(first.request.body.jobs.map(() => stored));
    await Promise.resolve();
    await vi.waitFor(() => {
      const second = server.expectOne(`${API}/jobs/batch`);
      expect(second.request.body.jobs).toHaveLength(1);
      second.flush([stored]);
    });

    expect(await created).toHaveLength(501);
  });

  it('uses this browser when signed out and the server when signed in', async () => {
    const repository = TestBed.inject(JobsRepository);
    const local = vi.spyOn(TestBed.inject(LocalJobsRepository), 'list').mockResolvedValue([]);
    const remote = vi.spyOn(TestBed.inject(HttpJobsRepository), 'list').mockResolvedValue([]);

    await repository.list();
    expect([local.mock.calls.length, remote.mock.calls.length]).toEqual([1, 0]);

    const login = TestBed.inject(AuthStore).login({ email: 'a@example.com', password: 'password' });
    server
      .expectOne(`${API}/auth/login`)
      .flush({ accessToken: 't', user: { id: 'u1', email: 'a@example.com' } });
    await login;

    await repository.list();
    expect([local.mock.calls.length, remote.mock.calls.length]).toEqual([1, 1]);
  });
});
