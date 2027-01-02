import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../api-url';
import { Job, JobDraft } from './job.model';
import { JobsRepository } from './jobs.repository';

/** The most jobs the API accepts in one request. */
const BATCH_SIZE = 500;

/** Keeps the signed-in user's jobs on the server. */
@Injectable({ providedIn: 'root' })
export class HttpJobsRepository extends JobsRepository {
  private readonly http = inject(HttpClient);
  private readonly url = `${inject(API_URL)}/jobs`;

  list(): Promise<Job[]> {
    return firstValueFrom(this.http.get<Job[]>(this.url));
  }

  async create(drafts: JobDraft[]): Promise<Job[]> {
    const created: Job[] = [];
    for (let start = 0; start < drafts.length; start += BATCH_SIZE) {
      const jobs = drafts.slice(start, start + BATCH_SIZE);
      created.push(...(await firstValueFrom(this.http.post<Job[]>(`${this.url}/batch`, { jobs }))));
    }
    return created;
  }

  update(id: string, changes: Partial<JobDraft>): Promise<Job> {
    return firstValueFrom(this.http.patch<Job>(`${this.url}/${id}`, changes));
  }

  async remove(id: string): Promise<void> {
    await firstValueFrom(this.http.delete(`${this.url}/${id}`));
  }
}
