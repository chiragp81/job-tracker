import { demoJobs } from './demo-jobs';
import { LocalJobsRepository } from './local-jobs.repository';

describe('LocalJobsRepository', () => {
  let repository: LocalJobsRepository;

  beforeEach(() => {
    localStorage.clear();
    repository = new LocalJobsRepository();
  });

  it('seeds the demo jobs once', async () => {
    const first = await repository.list();
    const second = await repository.list();

    expect(first).toHaveLength(demoJobs(new Date()).length);
    expect(second).toEqual(first);
  });

  it('does not seed again after every job is removed', async () => {
    for (const job of await repository.list()) {
      await repository.remove(job.id);
    }

    expect(await repository.list()).toEqual([]);
  });

  it('records status changes in the timeline', async () => {
    const [job] = await repository.list();

    await repository.update(job.id, { notes: 'Edited' });
    const moved = await repository.update(job.id, { status: 'offer' });

    expect(moved.timeline.map((change) => change.status)).toEqual([job.status, 'offer']);
    expect((await repository.list()).find((item) => item.id === job.id)).toEqual(moved);
  });

  it('rejects unreadable data without overwriting it', async () => {
    localStorage.setItem('job-tracker.jobs.v1', 'not json');

    await expect(repository.list()).rejects.toThrow();
    expect(localStorage.getItem('job-tracker.jobs.v1')).toBe('not json');
  });
});
