import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from '../../app.config';
import { toIsoDay } from '../../core/iso-day';
import { JobsStore } from '../../core/jobs/jobs.store';

describe('Adding a job and updating its status', () => {
  let harness: RouterTestingHarness;
  let page: HTMLElement;
  let store: JobsStore;

  const fill = (id: string, value: string, event = 'input') => {
    const control = page.querySelector<HTMLInputElement | HTMLSelectElement>(`#${id}`)!;
    control.value = value;
    control.dispatchEvent(new Event(event));
  };
  const submit = async () => {
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
  };
  const added = () => store.jobs().find((job) => job.company === 'Acme')!;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: appConfig.providers });
    harness = await RouterTestingHarness.create('/add');
    await harness.fixture.whenStable();
    page = harness.fixture.nativeElement;
    store = TestBed.inject(JobsStore);
  });

  it('needs only a company and role, and defaults to applied today', async () => {
    fill('company', ' Acme ');
    fill('role', 'Angular Developer');
    await submit();

    expect(added()).toMatchObject({
      status: 'applied',
      appliedOn: toIsoDay(new Date()),
      url: null,
    });
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/board'));
  });

  it('explains what is missing and saves nothing', async () => {
    const before = store.jobs().length;
    fill('company', '   ');
    fill('url', 'not a link');
    await submit();

    expect(page.querySelectorAll('.error')).toHaveLength(3);
    expect(store.jobs()).toHaveLength(before);
  });

  it('dates a saved job when its status changes to applied', async () => {
    fill('company', 'Acme');
    fill('role', 'Angular Developer');
    fill('status', 'saved', 'change');
    await submit();
    expect(added().appliedOn).toBeNull();

    await harness.navigateByUrl('/list');
    await harness.fixture.whenStable();
    const select = page.querySelector<HTMLSelectElement>('[aria-label="Status of Acme"]')!;
    select.value = 'applied';
    select.dispatchEvent(new Event('change'));
    await harness.fixture.whenStable();

    expect(added()).toMatchObject({ status: 'applied', appliedOn: toIsoDay(new Date()) });
    expect(added().timeline.map((change) => change.status)).toEqual(['saved', 'applied']);
  });
});
