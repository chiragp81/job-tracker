import { parseCsv } from './parse-csv';
import { parseImport } from './parse-import';

describe('parseCsv', () => {
  it('handles quotes, doubled quotes and line breaks inside a cell', () => {
    expect(parseCsv('a,b\r\n"Acme, Inc","said ""hi""\nthere"\n\n')).toEqual([
      ['a', 'b'],
      ['Acme, Inc', 'said "hi"\nthere'],
    ]);
  });

  it('detects semicolons and tabs, and ignores a byte-order mark', () => {
    expect(parseCsv('\uFEFFa;b\n1;2')).toEqual([
      ['a', 'b'],
      ['1', '2'],
    ]);
    expect(parseCsv('a\tb\n1\t2')[1]).toEqual(['1', '2']);
  });
});

describe('parseImport', () => {
  it('reads a hand-kept spreadsheet with its own column names and words', () => {
    const csv = [
      'Company,Role,Stage,Channel,Location,Date,Next step,Due,Link,Notes',
      'Acme Cloud,Angular Developer,touch,Company portal,Pune,12-12-2026,Follow up,19/12/2026,https://acme.example/jobs/1,"Called, no answer"',
      'Northwind Labs,UI Engineer,closed,Naukri,Mumbai,3 Dec 2026,,,,',
      'Globex,Frontend Developer,saved,LinkedIn,,,,,,',
    ].join('\n');

    const { drafts, skipped, warnings, duplicates } = parseImport(csv);

    expect([skipped, warnings, duplicates]).toEqual([[], [], 0]);
    expect(drafts[0]).toMatchObject({
      company: 'Acme Cloud',
      status: 'applied',
      channel: 'company-site',
      city: 'Pune',
      appliedOn: '2026-12-12',
      nextAction: 'Follow up',
      nextActionOn: '2026-12-19',
      url: 'https://acme.example/jobs/1',
      notes: 'Called, no answer',
      followUps: 0,
    });
    expect(drafts[1]).toMatchObject({
      status: 'rejected',
      channel: 'naukri',
      appliedOn: '2026-12-03',
    });
    expect(drafts[2]).toMatchObject({ status: 'saved', channel: 'linkedin', appliedOn: null });
  });

  it('reads JSON, as a list or wrapped in "jobs"', () => {
    const jobs = [
      { company: 'Acme Cloud', title: 'Developer', salaryMin: '18 LPA', salaryMax: 24 },
    ];

    for (const text of [JSON.stringify(jobs), JSON.stringify({ jobs })]) {
      expect(parseImport(text).drafts[0]).toMatchObject({
        role: 'Developer',
        salaryMinLpa: 18,
        salaryMaxLpa: 24,
        status: 'applied',
      });
    }
  });

  it('skips rows without a company or role and says which', () => {
    const { drafts, skipped } = parseImport(
      'company,role\nAcme Cloud,\n,Developer\nGlobex,Developer',
    );

    expect(drafts.map((draft) => draft.company)).toEqual(['Globex']);
    expect(skipped).toEqual(['Row 1: no role', 'Row 2: no company']);
  });

  it('keeps a row but leaves out a value it cannot understand', () => {
    const csv = [
      'company,role,status,date,link,salary from,salary to',
      'Acme Cloud,Developer,pending,31-02-2026,acme.example,30,20',
    ].join('\n');

    const { drafts, warnings } = parseImport(csv);

    expect(drafts[0]).toMatchObject({
      status: 'applied',
      appliedOn: null,
      url: null,
      salaryMinLpa: null,
      salaryMaxLpa: null,
    });
    expect(warnings).toHaveLength(4);
    expect(warnings[0]).toContain('Row 1 (Acme Cloud): status "pending"');
  });

  it('leaves out jobs already saved and repeats within the file', () => {
    const csv =
      'company,role,date\nAcme Cloud,Developer,2026-12-01\nacme cloud,developer,01/12/2026\nGlobex,Developer,';
    const existing = [{ company: 'Globex', role: 'Developer', appliedOn: null }];

    const { drafts, duplicates } = parseImport(csv, existing);

    expect(drafts).toHaveLength(1);
    expect(duplicates).toBe(2);
  });

  it('keeps long text within the limits the API accepts', () => {
    const [draft] = parseImport(
      JSON.stringify([
        { company: 'A'.repeat(300), role: 'Dev', notes: 'n'.repeat(6000), followUps: 9 },
      ]),
    ).drafts;

    expect([draft.company.length, draft.notes.length, draft.followUps]).toEqual([200, 5000, 2]);
  });

  it.each([
    ['', 'empty'],
    ['{not json', 'could not be read'],
    ['[1, 2]', 'list of jobs'],
    ['company,role', 'header row and at least one job'],
  ])('explains a file it cannot use: %j', (text, message) => {
    const { drafts, skipped } = parseImport(text);

    expect(drafts).toEqual([]);
    expect(skipped[0]).toContain(message);
  });
});
