import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatButtonHarness } from '@angular/material/button/testing';
import { MatDialogHarness } from '@angular/material/dialog/testing';
import { MatMenuHarness } from '@angular/material/menu/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from '../../app.config';
import { addDays, toIsoDay } from '../../core/iso-day';
import { JobsStore } from '../../core/jobs/jobs.store';

describe('Job form', () => {
  let harness: RouterTestingHarness;
  let loader: HarnessLoader;
  let page: HTMLElement;
  let store: JobsStore;
  const today = toIsoDay(new Date());

  const open = async (url: string) => {
    await harness.navigateByUrl(url);
    await harness.fixture.whenStable();
  };
  const fill = (id: string, value: string) => {
    const control = page.querySelector<HTMLInputElement | HTMLTextAreaElement>(`#${id}`)!;
    control.value = value;
    control.dispatchEvent(new Event('input'));
  };
  const choose = async (id: string, text: string) => {
    const select = await loader.getHarness(MatSelectHarness.with({ selector: `#${id}` }));
    await select.clickOptions({ text });
  };
  const submit = async () => {
    page.querySelector('form')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
  };
  const onBoard = () => vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/board'));
  const find = (company: string) => store.jobs().find((job) => job.company === company)!;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: appConfig.providers });
    harness = await RouterTestingHarness.create('/add');
    await harness.fixture.whenStable();
    loader = TestbedHarnessEnvironment.loader(harness.fixture);
    page = harness.fixture.nativeElement;
    store = TestBed.inject(JobsStore);
  });

  describe('adding', () => {
    it('needs only a company and role, and plans a follow-up a week later', async () => {
      fill('company', ' Acme ');
      fill('role', 'Angular Developer');
      await submit();

      expect(find('Acme')).toMatchObject({
        status: 'applied',
        appliedOn: today,
        url: null,
        nextAction: 'Follow up',
        nextActionOn: addDays(today, 7),
        followUps: 0,
      });
      await onBoard();
    });

    it('explains what is missing and saves nothing', async () => {
      const before = store.jobs().length;
      fill('company', '   ');
      fill('url', 'not a link');
      await submit();

      expect(page.querySelectorAll('mat-error')).toHaveLength(3);
      expect(store.jobs()).toHaveLength(before);
    });

    it('rejects a salary range that is the wrong way round', async () => {
      fill('company', 'Acme');
      fill('role', 'Angular Developer');
      fill('salary-min', '20');
      fill('salary-max', '15');
      await submit();

      expect(page.querySelector('[role="alert"]')?.textContent).toContain('Salary to');
      expect(find('Acme')).toBeUndefined();
    });

    it('dates a saved job when its status changes to applied', async () => {
      fill('company', 'Acme');
      fill('role', 'Angular Developer');
      await choose('status', 'Saved');
      await submit();
      expect(find('Acme')).toMatchObject({ appliedOn: null, nextActionOn: null });

      await open('/list');
      const menu = await loader.getHarness(
        MatMenuHarness.with({ selector: '[aria-label="Status of Acme: Saved"]' }),
      );
      await menu.clickItem({ text: 'Applied' });

      expect(find('Acme')).toMatchObject({ status: 'applied', appliedOn: today });
      expect(find('Acme').timeline.map((change) => change.status)).toEqual(['saved', 'applied']);
    });
  });

  describe('editing', () => {
    const openJob = (company: string) => open(`/jobs/${find(company).id}`);

    it('shows the saved values and stores the changes', async () => {
      await openJob('Brightlane');
      expect(page.querySelector('h1')?.textContent).toContain('Edit job');
      expect(page.querySelector<HTMLInputElement>('#company')?.value).toBe('Brightlane');

      fill('role', 'Lead Angular Developer');
      fill('notes', 'Spoke to the recruiter.');
      await choose('channel', 'Referral');
      await submit();

      expect(find('Brightlane')).toMatchObject({
        role: 'Lead Angular Developer',
        notes: 'Spoke to the recruiter.',
        channel: 'referral',
        city: 'Pune',
      });
      await onBoard();
    });

    it('keeps a close reason only for rejected jobs', async () => {
      await openJob('Brightlane');
      await choose('status', 'Rejected');
      await choose('close-reason', 'No reply');
      await submit();
      expect(find('Brightlane')).toMatchObject({ status: 'rejected', closeReason: 'no-reply' });

      await openJob('Brightlane');
      await choose('status', 'Interview');
      await submit();
      expect(find('Brightlane').closeReason).toBeNull();
    });

    it('counts follow-ups up to the limit and keeps the new next step on save', async () => {
      await openJob('Brightlane');
      const button = await loader.getHarness(
        MatButtonHarness.with({ text: 'I sent a follow-up today' }),
      );

      await button.click();
      await button.click();
      expect(await button.isDisabled()).toBe(true);
      expect(page.querySelector<HTMLInputElement>('#next-action')?.value).toBe('Close if no reply');

      await submit();
      expect(find('Brightlane')).toMatchObject({
        followUps: 2,
        nextAction: 'Close if no reply',
        nextActionOn: addDays(today, 7),
      });
    });

    it('deletes only after confirming', async () => {
      await openJob('Brightlane');
      const documentLoader = TestbedHarnessEnvironment.documentRootLoader(harness.fixture);
      const remove = await loader.getHarness(MatButtonHarness.with({ text: 'Delete job' }));

      await remove.click();
      let dialog = await documentLoader.getHarness(MatDialogHarness);
      await (await dialog.getHarness(MatButtonHarness.with({ text: 'Cancel' }))).click();
      expect(find('Brightlane')).toBeDefined();

      await remove.click();
      dialog = await documentLoader.getHarness(MatDialogHarness);
      await (await dialog.getHarness(MatButtonHarness.with({ text: 'Delete' }))).click();

      await vi.waitFor(() => expect(find('Brightlane')).toBeUndefined());
      await onBoard();
    });

    it('returns to the board for a job that does not exist', async () => {
      await open('/jobs/missing');

      await onBoard();
    });
  });
});
