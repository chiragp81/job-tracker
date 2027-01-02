import { applyChanges, jobProblem } from './job-rules.js';
import { createJobSchema, JobFields } from './jobs.schemas.js';

describe('job rules', () => {
  const job: JobFields = createJobSchema.parse({
    company: 'Acme Cloud',
    role: 'Angular Developer',
  });

  it('fills in defaults for a job with only a company and role', () => {
    expect(job).toMatchObject({ status: 'applied', followUps: 0, notes: '', url: null });
  });

  it('reports a status change only when the status really changes', () => {
    expect(applyChanges(job, { notes: 'Called back' }).statusChanged).toBe(false);
    expect(applyChanges(job, { status: 'applied' }).statusChanged).toBe(false);
    expect(applyChanges(job, { status: 'interview' }).statusChanged).toBe(true);
  });

  it('keeps a close reason only while the job is rejected', () => {
    const rejected = applyChanges(job, { status: 'rejected', closeReason: 'no-reply' }).job;
    expect(rejected.closeReason).toBe('no-reply');

    expect(applyChanges(rejected, { status: 'applied' }).job.closeReason).toBeNull();
    expect(applyChanges(job, { closeReason: 'no-reply' }).job.closeReason).toBeNull();
  });

  it('rejects a salary range that is the wrong way round', () => {
    expect(jobProblem({ salaryMinLpa: 20, salaryMaxLpa: 15 })).toContain('salaryMaxLpa');
    expect(jobProblem({ salaryMinLpa: 15, salaryMaxLpa: 15 })).toBeNull();
    expect(jobProblem({ salaryMinLpa: 15, salaryMaxLpa: null })).toBeNull();
  });
});
