import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';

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
});
