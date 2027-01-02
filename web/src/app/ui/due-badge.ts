import { DatePipe } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { toIsoDay } from '../core/iso-day';
import { dueState } from '../core/jobs/follow-up';
import { Job } from '../core/jobs/job.model';

/** The job's next step and when it is due, highlighted when due today or overdue. */
@Component({
  selector: 'app-due-badge',
  imports: [DatePipe],
  template: `
    @if (state() !== 'none') {
      <span class="badge" [class]="state()">
        @switch (state()) {
          @case ('overdue') {
            Overdue:
          }
          @case ('today') {
            Today:
          }
        }
        {{ job().nextAction ?? 'Next step' }}
        @if (state() !== 'today') {
          · {{ job().nextActionOn | date: 'd MMM' }}
        }
      </span>
    }
  `,
  styles: `
    .badge {
      display: inline-block;
      padding: 1px 6px;
      border-radius: var(--radius);
      color: var(--color-muted);
      font-size: 12px;
    }

    .today {
      background: var(--color-today-soft);
      color: var(--color-today);
      font-weight: 600;
    }

    .overdue {
      background: var(--color-error-soft);
      color: var(--color-error);
      font-weight: 600;
    }
  `,
})
export class DueBadge {
  readonly job = input.required<Job>();
  protected readonly state = computed(() => dueState(this.job(), toIsoDay(new Date())));
}
