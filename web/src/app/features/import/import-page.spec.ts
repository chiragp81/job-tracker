import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from '../../app.config';
import { JobsRepository } from '../../core/jobs/jobs.repository';
import { JobsStore } from '../../core/jobs/jobs.store';

describe('Import page', () => {
  let harness: RouterTestingHarness;
  let page: HTMLElement;
  let store: JobsStore;

  const choose = async (content: string) => {
    const input = page.querySelector<HTMLInputElement>('input[type="file"]')!;
    const file = new File([content], 'jobs.csv', { type: 'text/csv' });
    Object.defineProperty(input, 'files', { value: [file], configurable: true });
    input.dispatchEvent(new Event('change'));
    await vi.waitFor(() => expect(page.querySelector('section')).not.toBeNull());
  };
  const importButton = () =>
    [...page.querySelectorAll('button')].find((button) => button.textContent?.includes('Import'))!;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: appConfig.providers });
    harness = await RouterTestingHarness.create('/import');
    await harness.fixture.whenStable();
    page = harness.fixture.nativeElement;
    store = TestBed.inject(JobsStore);
  });

  it('shows what a file contains, then saves the jobs', async () => {
    const before = store.jobs().length;

    await choose(
      'Company,Role,Stage\nAcme Cloud,Developer,interview\n,Nobody,applied\nGlobex,Designer,unknown',
    );
    expect(page.textContent).toContain('2 jobs ready to import');
    expect(page.textContent).toContain('Row 2: no company');
    expect(page.textContent).toContain('status "unknown" not recognised');

    importButton().click();
    await vi.waitFor(() => expect(page.textContent).toContain('2 jobs imported'));

    expect(store.jobs()).toHaveLength(before + 2);
    expect(store.jobs().find((job) => job.company === 'Acme Cloud')?.status).toBe('interview');
  });

  it('leaves out jobs that are already on the board', async () => {
    const [existing] = store.jobs();

    await choose(`company,role,date\n${existing.company},${existing.role},${existing.appliedOn}`);

    expect(page.textContent).toContain('0 jobs ready to import');
    expect(page.textContent).toContain('1 left out');
    expect(importButton().disabled).toBe(true);
  });

  it('keeps the list so the import can be retried when saving fails', async () => {
    vi.spyOn(TestBed.inject(JobsRepository), 'create').mockRejectedValue(new Error('offline'));
    await choose('company,role\nAcme Cloud,Developer');

    importButton().click();

    await vi.waitFor(() => expect(page.querySelector('[role="alert"]')).not.toBeNull());
    expect(page.textContent).toContain('1 jobs ready to import');
  });
});
