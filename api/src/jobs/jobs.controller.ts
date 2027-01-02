import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '../auth/auth.decorators.js';
import { type AuthUser } from '../auth/auth.schemas.js';
import {
  type CreateJobs,
  createJobSchema,
  createJobsSchema,
  type JobFields,
  type JobResponse,
  type UpdateJob,
  updateJobSchema,
} from './jobs.schemas.js';
import { JobsService } from './jobs.service.js';

@Controller('jobs')
export class JobsController {
  constructor(private readonly jobs: JobsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser): Promise<JobResponse[]> {
    return this.jobs.list(user.id);
  }

  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createJobSchema }) job: JobFields,
  ): Promise<JobResponse> {
    const [created] = await this.jobs.create(user.id, [job]);
    return created;
  }

  /** For imports and the first sync: up to 500 jobs in one request. */
  @Post('batch')
  createMany(
    @CurrentUser() user: AuthUser,
    @Body({ schema: createJobsSchema }) body: CreateJobs,
  ): Promise<JobResponse[]> {
    return this.jobs.create(user.id, body.jobs);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body({ schema: updateJobSchema }) changes: UpdateJob,
  ): Promise<JobResponse> {
    return this.jobs.update(user.id, id, changes);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string): Promise<void> {
    return this.jobs.remove(user.id, id);
  }
}
