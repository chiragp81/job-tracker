import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { toIsoDay } from '../../core/iso-day';
import { firstFollowUp } from '../../core/jobs/follow-up';
import {
  CLOSE_REASON_LABELS,
  CLOSE_REASONS,
  CloseReason,
  JOB_CHANNEL_LABELS,
  JOB_CHANNELS,
  JOB_STATUS_LABELS,
  JOB_STATUSES,
  JobChannel,
  JobDraft,
  JobStatus,
  MAX_FOLLOW_UPS,
  WORK_MODE_LABELS,
  WORK_MODES,
  WorkMode,
} from '../../core/jobs/job.model';
import { JobsStore } from '../../core/jobs/jobs.store';
import { ConfirmDialog, ConfirmDialogData } from '../../ui/confirm-dialog';

const HAS_TEXT = /\S/;
const WEB_ADDRESS = /^\s*https?:\/\/\S+\s*$/i;

function salaryRange(group: AbstractControl): ValidationErrors | null {
  const min = group.get('salaryMinLpa')?.value as number | null;
  const max = group.get('salaryMaxLpa')?.value as number | null;
  return min !== null && max !== null && min > max ? { salaryRange: true } : null;
}

/** Adds a job, or edits the job named in the route. */
@Component({
  selector: 'app-job-form-page',
  imports: [
    DatePipe,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './job-form-page.html',
  styleUrl: './job-form-page.scss',
})
export class JobFormPage implements OnInit {
  /** Route parameter; absent when adding. */
  readonly id = input<string>();

  private readonly store = inject(JobsStore);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);

  protected readonly job = computed(
    () => this.store.jobs().find((job) => job.id === this.id()) ?? null,
  );
  protected readonly failed = signal(false);
  protected readonly maxFollowUps = MAX_FOLLOW_UPS;
  protected readonly statuses = JOB_STATUSES;
  protected readonly statusLabels = JOB_STATUS_LABELS;
  protected readonly channels = JOB_CHANNELS;
  protected readonly channelLabels = JOB_CHANNEL_LABELS;
  protected readonly workModes = WORK_MODES;
  protected readonly workModeLabels = WORK_MODE_LABELS;
  protected readonly closeReasons = CLOSE_REASONS;
  protected readonly closeReasonLabels = CLOSE_REASON_LABELS;

  protected readonly form = inject(FormBuilder).nonNullable.group(
    {
      company: ['', [Validators.required, Validators.pattern(HAS_TEXT)]],
      role: ['', [Validators.required, Validators.pattern(HAS_TEXT)]],
      url: ['', Validators.pattern(WEB_ADDRESS)],
      channel: [null as JobChannel | null],
      city: [''],
      workMode: [null as WorkMode | null],
      status: ['applied' as JobStatus],
      appliedOn: [toIsoDay(new Date())],
      closeReason: [null as CloseReason | null],
      nextAction: [''],
      nextActionOn: [''],
      salaryMinLpa: [null as number | null, Validators.min(0)],
      salaryMaxLpa: [null as number | null, Validators.min(0)],
      notes: [''],
    },
    { validators: salaryRange },
  );
  protected readonly status = toSignal(this.form.controls.status.valueChanges, {
    initialValue: this.form.controls.status.value,
  });

  ngOnInit(): void {
    if (this.id() === undefined) {
      return;
    }
    const job = this.job();
    if (!job) {
      void this.router.navigateByUrl('/board');
      return;
    }
    this.form.patchValue({
      ...job,
      url: job.url ?? '',
      city: job.city ?? '',
      appliedOn: job.appliedOn ?? toIsoDay(new Date()),
      nextAction: job.nextAction ?? '',
      nextActionOn: job.nextActionOn ?? '',
    });
  }

  protected async save(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const id = this.id();
    try {
      if (id === undefined) {
        await this.store.add([this.newJob()]);
      } else {
        await this.store.update(id, this.fields());
      }
    } catch {
      this.failed.set(true);
      return;
    }
    await this.router.navigateByUrl('/board');
  }

  protected async logFollowUp(): Promise<void> {
    const id = this.id();
    if (id === undefined) {
      return;
    }
    try {
      await this.store.logFollowUp(id);
    } catch {
      this.failed.set(true);
      return;
    }
    // Keep the form in step, so a later save does not undo the new next step.
    const job = this.job();
    this.form.patchValue({
      nextAction: job?.nextAction ?? '',
      nextActionOn: job?.nextActionOn ?? '',
    });
  }

  protected remove(): void {
    const job = this.job();
    if (!job) {
      return;
    }
    const data: ConfirmDialogData = {
      title: 'Delete this job?',
      message: `${job.role} at ${job.company} will be removed for good.`,
      confirmLabel: 'Delete',
    };
    this.dialog
      .open(ConfirmDialog, { data })
      .afterClosed()
      .subscribe(async (confirmed) => {
        if (confirmed !== true) {
          return;
        }
        try {
          await this.store.remove(job.id);
        } catch {
          this.failed.set(true);
          return;
        }
        await this.router.navigateByUrl('/board');
      });
  }

  /** The values the form controls, ready to store. */
  private fields(): Omit<JobDraft, 'location' | 'followUps'> {
    const value = this.form.getRawValue();
    return {
      company: value.company.trim(),
      role: value.role.trim(),
      url: value.url.trim() || null,
      channel: value.channel,
      city: value.city.trim() || null,
      workMode: value.workMode,
      status: value.status,
      appliedOn: value.status === 'saved' ? null : value.appliedOn || null,
      closeReason: value.status === 'rejected' ? value.closeReason : null,
      nextAction: value.nextAction.trim() || null,
      nextActionOn: value.nextActionOn || null,
      salaryMinLpa: value.salaryMinLpa,
      salaryMaxLpa: value.salaryMaxLpa,
      notes: value.notes.trim(),
    };
  }

  /** A new applied job gets its first follow-up planned unless a next step was entered. */
  private newJob(): JobDraft {
    const fields = this.fields();
    const plan =
      fields.status === 'applied' && fields.appliedOn && !fields.nextAction && !fields.nextActionOn
        ? firstFollowUp(fields.appliedOn)
        : {};
    return { ...fields, ...plan, location: null, followUps: 0 };
  }
}
