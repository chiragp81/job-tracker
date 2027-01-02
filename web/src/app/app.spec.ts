import { CdkDropList } from '@angular/cdk/drag-drop';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { JobsStore } from './core/jobs/jobs.store';

describe('App routes', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: appConfig.providers });
  });

  it.each([
    ['/', 'Board'],
    ['/list', 'List'],
    ['/map', 'Map'],
    ['/unknown', 'Board'],
  ])('opens %s on the %s page with seeded jobs', async (url, heading) => {
    const harness = await RouterTestingHarness.create(url);
    await harness.fixture.whenStable();

    const page = harness.fixture.nativeElement as HTMLElement;
    expect(page.querySelector('h1')?.textContent).toContain(heading);
    expect(page.textContent).toContain('Kaveri Systems');
  });

  it('moves a job to the column its card is dropped in', async () => {
    const harness = await RouterTestingHarness.create('/board');
    await harness.fixture.whenStable();
    const store = TestBed.inject(JobsStore);
    const job = store.jobs().find((item) => item.status === 'applied')!;
    const lists = harness.fixture.debugElement.queryAll(By.directive(CdkDropList));
    const list = (status: string) =>
      lists.find((item) => item.injector.get(CdkDropList).data === status)!;

    list('interview').triggerEventHandler('cdkDropListDropped', {
      previousContainer: list('applied').injector.get(CdkDropList),
      container: list('interview').injector.get(CdkDropList),
      item: { data: job },
    });
    await harness.fixture.whenStable();

    expect(store.jobs().find((item) => item.id === job.id)?.status).toBe('interview');
  });

  it('shows only matching jobs while searching', async () => {
    const harness = await RouterTestingHarness.create('/list');
    await harness.fixture.whenStable();
    const page = harness.fixture.nativeElement as HTMLElement;
    const search = page.querySelector<HTMLInputElement>('input[type="search"]')!;

    search.value = 'kaveri';
    search.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();

    expect(page.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(page.textContent).toContain('1 of 8 jobs');
  });
});
