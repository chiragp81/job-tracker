import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { toIsoDay } from '../../core/iso-day';
import { JOB_STATUS_LABELS, JOB_STATUSES, JobStatus } from '../../core/jobs/job.model';
import { JobsStore } from '../../core/jobs/jobs.store';

const HAS_TEXT = /\S/;
const WEB_ADDRESS = /^\s*https?:\/\/\S+\s*$/i;

@Component({
  selector: 'app-add-job-page',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './add-job-page.html',
  styleUrl: './add-job-page.scss',
})
export class AddJobPage {
  private readonly store = inject(JobsStore);
  private readonly router = inject(Router);
  protected readonly statuses = JOB_STATUSES;
  protected readonly labels = JOB_STATUS_LABELS;
  protected readonly failed = signal(false);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    company: ['', [Validators.required, Validators.pattern(HAS_TEXT)]],
    role: ['', [Validators.required, Validators.pattern(HAS_TEXT)]],
    url: ['', Validators.pattern(WEB_ADDRESS)],
    city: [''],
    status: ['applied' as JobStatus],
    appliedOn: [toIsoDay(new Date())],
  });

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    try {
      await this.store.add([
        {
          company: value.company.trim(),
          role: value.role.trim(),
          url: value.url.trim() || null,
          city: value.city.trim() || null,
          status: value.status,
          appliedOn: value.status === 'saved' ? null : value.appliedOn || null,
          channel: null,
          workMode: null,
          salaryMinLpa: null,
          salaryMaxLpa: null,
          followUps: 0,
          closeReason: null,
          location: null,
          nextAction: null,
          nextActionOn: null,
          notes: '',
        },
      ]);
    } catch {
      this.failed.set(true);
      return;
    }
    await this.router.navigateByUrl('/board');
  }
}
