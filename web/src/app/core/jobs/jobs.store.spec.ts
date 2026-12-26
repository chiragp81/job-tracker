import { TestBed } from '@angular/core/testing';
import { JobsRepository } from './jobs.repository';
import { JobsStore } from './jobs.store';
import { LocalJobsRepository } from './local-jobs.repository';

describe('JobsStore', () => {
  let store: JobsStore;
  let repository: JobsRepository;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [{ provide: JobsRepository, useClass: LocalJobsRepository }],
    });
    repository = TestBed.inject(JobsRepository);
    store = TestBed.inject(JobsStore);
    await store.load();
  });

  it('moves a job to another column', async () => {
    const [job] = store.jobs();

    await store.update(job.id, { status: 'offer' });

    const offers = store.columns().find((column) => column.status === 'offer');
    expect(offers?.jobs.map((item) => item.id)).toContain(job.id);
  });

  it('restores the job when saving fails', async () => {
    const [job] = store.jobs();
    vi.spyOn(repository, 'update').mockRejectedValue(new Error('offline'));

    const update = store.update(job.id, { status: 'offer' });
    expect(store.jobs()[0].status).toBe('offer');

    await expect(update).rejects.toThrow('offline');
    expect(store.jobs()[0]).toEqual(job);
  });

  it('reports a failed load', async () => {
    vi.spyOn(repository, 'list').mockRejectedValue(new Error('offline'));

    await store.load();

    expect(store.state()).toBe('error');
  });
});
