import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { applyChanges, jobProblem } from './job-rules.js';
import { fieldsOf, Job, JobDocument, toResponse } from './job.schema.js';
import { JobFields, JobResponse, UpdateJob } from './jobs.schemas.js';

/** Every query is limited to the signed-in user's jobs. */
@Injectable()
export class JobsService {
  constructor(@InjectModel(Job.name) private readonly jobs: Model<Job>) {}

  async list(userId: string): Promise<JobResponse[]> {
    const jobs = await this.jobs.find({ userId }).sort({ createdAt: 1, _id: 1 }).exec();
    return jobs.map(toResponse);
  }

  /** Saves all the jobs or none of them. */
  async create(userId: string, drafts: JobFields[]): Promise<JobResponse[]> {
    drafts.forEach((draft, index) => check(draft, drafts.length > 1 ? `jobs.${index}.` : ''));
    const owner = new Types.ObjectId(userId);
    const now = new Date();
    const created = await this.jobs.insertMany(
      drafts.map((draft) => ({
        ...draft,
        userId: owner,
        timeline: [{ status: draft.status, at: now }],
      })),
    );
    return created.map(toResponse);
  }

  async update(userId: string, id: string, changes: UpdateJob): Promise<JobResponse> {
    const stored = await this.find(userId, id);
    const { job, statusChanged } = applyChanges(fieldsOf(stored), changes);
    check(job);

    stored.set(job);
    if (statusChanged) {
      stored.timeline.push({ status: job.status, at: new Date() });
    }
    return toResponse(await stored.save());
  }

  async remove(userId: string, id: string): Promise<void> {
    await (await this.find(userId, id)).deleteOne();
  }

  /** Another user's job is reported as missing, the same as one that does not exist. */
  private async find(userId: string, id: string): Promise<JobDocument> {
    const job = isValidObjectId(id) ? await this.jobs.findOne({ _id: id, userId }).exec() : null;
    if (!job) {
      throw new NotFoundException('Job not found.');
    }
    return job;
  }
}

function check(job: JobFields, path = ''): void {
  const problem = jobProblem(job);
  if (problem) {
    throw new BadRequestException([path + problem]);
  }
}
