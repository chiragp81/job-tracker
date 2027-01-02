import request from 'supertest';
import { createTestApp, signUp, TestApp } from './test-app.js';

describe('Jobs', () => {
  let app: TestApp;
  let asha: string;
  let ravi: string;
  const http = () => request(app.getHttpServer());
  const create = async (token: string, job: object) =>
    (await http().post('/jobs').set('Authorization', token).send(job).expect(201)).body;

  beforeAll(async () => {
    app = await createTestApp();
    asha = await signUp(app, 'asha@example.com');
    ravi = await signUp(app, 'ravi@example.com');
  });
  afterAll(() => app.close());

  it('needs a signed-in user', async () => {
    await http().get('/jobs').expect(401);
    await http().post('/jobs').send({ company: 'Acme Cloud', role: 'Developer' }).expect(401);
  });

  it('creates a job from a company and role, filling in the rest', async () => {
    const job = await create(asha, { company: ' Acme Cloud ', role: 'Angular Developer' });

    expect(job).toMatchObject({
      id: expect.any(String),
      company: 'Acme Cloud',
      status: 'applied',
      channel: null,
      followUps: 0,
      notes: '',
      timeline: [{ status: 'applied', at: expect.any(String) }],
    });
    expect(job).not.toHaveProperty('userId');
    expect(job).not.toHaveProperty('_id');
  });

  it.each([
    ['a missing role', { company: 'Acme Cloud' }],
    ['an unknown status', { company: 'Acme Cloud', role: 'Dev', status: 'hired' }],
    ['a link that is not http', { company: 'Acme Cloud', role: 'Dev', url: 'javascript:alert(1)' }],
    ['a date that does not exist', { company: 'Acme Cloud', role: 'Dev', appliedOn: '2027-02-30' }],
    [
      'a salary range the wrong way round',
      { company: 'Acme Cloud', role: 'Dev', salaryMinLpa: 20, salaryMaxLpa: 15 },
    ],
    [
      'a field the client may not set',
      { company: 'Acme Cloud', role: 'Dev', userId: 'someone-else' },
    ],
  ])('rejects %s', async (_name, job) => {
    await http().post('/jobs').set('Authorization', asha).send(job).expect(400);
  });

  it('saves a batch completely or not at all', async () => {
    const before = (await http().get('/jobs').set('Authorization', ravi)).body.length;
    const batch = (jobs: object[]) =>
      http().post('/jobs/batch').set('Authorization', ravi).send({ jobs });

    await batch([
      { company: 'Northwind Labs', role: 'Frontend Engineer' },
      { company: 'Bad Range', role: 'Dev', salaryMinLpa: 9, salaryMaxLpa: 1 },
    ]).expect(400);
    await batch([]).expect(400);
    expect((await http().get('/jobs').set('Authorization', ravi)).body).toHaveLength(before);

    const { body } = await batch([
      { company: 'Northwind Labs', role: 'Frontend Engineer', status: 'saved' },
      { company: 'Globex', role: 'UI Developer' },
    ]).expect(201);
    expect(body.map((job: { company: string }) => job.company)).toEqual([
      'Northwind Labs',
      'Globex',
    ]);
  });

  it("lists only the signed-in user's jobs, oldest first", async () => {
    await create(asha, { company: 'Initech', role: 'Angular Developer' });

    const mine = (await http().get('/jobs').set('Authorization', asha).expect(200)).body;
    const theirs = (await http().get('/jobs').set('Authorization', ravi).expect(200)).body;

    const names = (jobs: { company: string }[]) => jobs.map((job) => job.company);
    expect(names(mine)).toEqual(['Acme Cloud', 'Initech']);
    expect(names(theirs)).toEqual(['Northwind Labs', 'Globex']);
  });

  it('records status changes and keeps a close reason only while rejected', async () => {
    const job = await create(asha, { company: 'Umbrella', role: 'Developer' });
    const patch = async (changes: object) =>
      (await http().patch(`/jobs/${job.id}`).set('Authorization', asha).send(changes).expect(200))
        .body;

    expect((await patch({ notes: 'Recruiter called' })).timeline).toHaveLength(1);

    const rejected = await patch({ status: 'rejected', closeReason: 'no-reply' });
    expect(rejected).toMatchObject({ closeReason: 'no-reply', notes: 'Recruiter called' });
    expect(rejected.timeline.map((change: { status: string }) => change.status)).toEqual([
      'applied',
      'rejected',
    ]);

    expect((await patch({ status: 'interview' })).closeReason).toBeNull();
  });

  it('checks an edit against the stored job', async () => {
    const job = await create(asha, { company: 'Hooli', role: 'Developer', salaryMinLpa: 18 });
    const patch = (changes: object) =>
      http().patch(`/jobs/${job.id}`).set('Authorization', asha).send(changes);

    await patch({ salaryMaxLpa: 12 }).expect(400);
    await patch({ followUps: 3 }).expect(400);
    await patch({ company: '' }).expect(400);
    await patch({ salaryMaxLpa: 24 }).expect(200);
  });

  it("hides another user's job from reading, editing and deleting", async () => {
    const job = await create(asha, { company: 'Private Co', role: 'Developer' });

    await http()
      .patch(`/jobs/${job.id}`)
      .set('Authorization', ravi)
      .send({ notes: 'mine now' })
      .expect(404);
    await http().delete(`/jobs/${job.id}`).set('Authorization', ravi).expect(404);

    const stillThere = (await http().get('/jobs').set('Authorization', asha)).body;
    expect(stillThere.find((item: { id: string }) => item.id === job.id).notes).toBe('');
  });

  it('deletes a job, and reports a missing or malformed id as not found', async () => {
    const job = await create(asha, { company: 'Gone Soon', role: 'Developer' });

    await http().delete(`/jobs/${job.id}`).set('Authorization', asha).expect(204);
    await http().delete(`/jobs/${job.id}`).set('Authorization', asha).expect(404);
    await http().patch('/jobs/not-an-id').set('Authorization', asha).send({}).expect(404);
  });
});
