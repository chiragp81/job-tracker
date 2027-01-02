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

  it('filters by search text and channel together', () => {
    store.search.set('  ANGULAR ');
    store.channelFilter.set('linkedin');

    const visible = store.visibleJobs();
    expect(visible.length).toBeGreaterThan(0);
    expect(visible.every((job) => job.channel === 'linkedin' && /angular/i.test(job.role))).toBe(
      true,
    );
    expect(store.columns().flatMap((column) => column.jobs)).toHaveLength(visible.length);
  });

  it('stops counting follow-ups at the limit', async () => {
    const job = store.jobs().find((item) => item.followUps === 0)!;

    await store.logFollowUp(job.id);
    await store.logFollowUp(job.id);
    await store.logFollowUp(job.id);

    const updated = store.jobs().find((item) => item.id === job.id)!;
    expect(updated.followUps).toBe(2);
    expect(updated.nextAction).toBe('Close if no reply');
  });

  it('reports a failed load', async () => {
    vi.spyOn(repository, 'list').mockRejectedValue(new Error('offline'));

    await store.load();

    expect(store.state()).toBe('error');
  });
});
