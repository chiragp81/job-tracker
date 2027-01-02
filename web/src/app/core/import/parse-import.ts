import { toIsoDay } from '../iso-day';
import {
  CLOSE_REASON_LABELS,
  CLOSE_REASONS,
  CloseReason,
  Job,
  JOB_CHANNELS,
  JobChannel,
  JobDraft,
  JobStatus,
  MAX_FOLLOW_UPS,
  WorkMode,
} from '../jobs/job.model';
import { parseCsv } from './parse-csv';

export interface ImportResult {
  /** Jobs ready to save. */
  drafts: JobDraft[];
  /** Rows left out, with the reason. */
  skipped: string[];
  /** Rows imported with a value left empty, with the reason. */
  warnings: string[];
  /** Rows left out because the same job is already saved or appears earlier in the file. */
  duplicates: number;
}

type Row = Record<string, unknown>;
type Field = keyof typeof COLUMN_NAMES;

/** The column names accepted for each field, compared without case, spaces or punctuation. */
const COLUMN_NAMES = {
  company: ['company', 'companyname', 'employer', 'organisation', 'organization'],
  role: ['role', 'title', 'jobtitle', 'position', 'designation'],
  status: ['status', 'stage'],
  channel: ['channel', 'source', 'appliedthrough', 'via'],
  city: ['city', 'location'],
  workMode: ['workmode', 'mode'],
  url: ['url', 'link', 'joblink', 'applicationlink'],
  appliedOn: ['appliedon', 'applieddate', 'dateapplied', 'date'],
  nextAction: ['nextaction', 'nextstep'],
  nextActionOn: ['nextactionon', 'due', 'duedate', 'dueon', 'followupdate', 'nextfollowup'],
  salaryMinLpa: ['salaryminlpa', 'salarymin', 'minsalary', 'salaryfrom'],
  salaryMaxLpa: ['salarymaxlpa', 'salarymax', 'maxsalary', 'salaryto'],
  followUps: ['followups', 'followupcount'],
  closeReason: ['closereason', 'reason'],
  notes: ['notes', 'note', 'comments'],
} as const;

const STATUS_WORDS: Record<string, JobStatus> = {
  saved: 'saved',
  wishlist: 'saved',
  bookmarked: 'saved',
  applied: 'applied',
  sent: 'applied',
  touch: 'applied',
  followup: 'applied',
  followedup: 'applied',
  interview: 'interview',
  interviewing: 'interview',
  screening: 'interview',
  offer: 'offer',
  negotiation: 'offer',
  hired: 'offer',
  rejected: 'rejected',
  closed: 'rejected',
  declined: 'rejected',
  noreply: 'rejected',
};

const CHANNEL_WORDS: Record<string, JobChannel> = {
  naukri: 'naukri',
  linkedin: 'linkedin',
  companysite: 'company-site',
  companyportal: 'company-site',
  portal: 'company-site',
  careers: 'company-site',
  website: 'company-site',
  email: 'email',
  recruiteremail: 'email',
  emailtorecruiter: 'email',
  referral: 'referral',
  reference: 'referral',
  agency: 'agency',
  consultancy: 'agency',
  consultant: 'agency',
};

const WORK_MODE_WORDS: Record<string, WorkMode> = {
  onsite: 'onsite',
  office: 'onsite',
  wfo: 'onsite',
  hybrid: 'hybrid',
  remote: 'remote',
  wfh: 'remote',
};

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

const simplify = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');
const clip = (value: string, max: number) => value.slice(0, max);

/**
 * Turns a CSV or JSON export into jobs. Column names and values are matched
 * loosely, so a spreadsheet kept by hand usually imports without editing.
 * `existing` is used to leave out jobs that are already saved.
 */
export function parseImport(
  text: string,
  existing: Pick<Job, 'company' | 'role' | 'appliedOn'>[] = [],
): ImportResult {
  const result: ImportResult = { drafts: [], skipped: [], warnings: [], duplicates: 0 };
  let rows: Row[];
  try {
    rows = readRows(text);
  } catch (error) {
    result.skipped.push((error as Error).message);
    return result;
  }

  const seen = new Set(existing.map(identity));
  rows.forEach((row, index) => {
    const label = `Row ${index + 1}`;
    const read = reader(row);
    const company = read('company');
    const role = read('role');
    if (!company || !role) {
      result.skipped.push(`${label}: ${company ? 'no role' : 'no company'}`);
      return;
    }

    const warn = (message: string) => result.warnings.push(`${label} (${company}): ${message}`);
    const draft = toDraft(company, role, read, warn);
    if (seen.has(identity(draft))) {
      result.duplicates++;
      return;
    }
    seen.add(identity(draft));
    result.drafts.push(draft);
  });
  return result;
}

function identity(job: Pick<Job, 'company' | 'role' | 'appliedOn'>): string {
  return [job.company, job.role, job.appliedOn ?? ''].join('|').toLowerCase();
}

/** JSON (an array of objects, or `{ "jobs": [...] }`) or CSV with a header row. */
function readRows(text: string): Row[] {
  const trimmed = text.trim();
  if (trimmed === '') {
    throw new Error('The file is empty.');
  }
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error('The file looks like JSON but could not be read.');
    }
    const list = Array.isArray(parsed) ? parsed : (parsed as { jobs?: unknown }).jobs;
    if (
      !Array.isArray(list) ||
      list.some((item) => typeof item !== 'object' || item === null || Array.isArray(item))
    ) {
      throw new Error('JSON must be a list of jobs, each with named fields.');
    }
    return list as Row[];
  }

  const [header, ...lines] = parseCsv(trimmed);
  if (lines.length === 0) {
    throw new Error('The file needs a header row and at least one job.');
  }
  return lines.map((cells) =>
    Object.fromEntries(header.map((name, index) => [name, cells[index] ?? ''])),
  );
}

/** Looks a field up in a row by any of its accepted column names. */
function reader(row: Row): (field: Field) => string {
  const values = new Map(Object.entries(row).map(([name, value]) => [simplify(name), value]));
  return (field) => {
    const name = COLUMN_NAMES[field].find((candidate) => values.has(candidate));
    const value = name === undefined ? undefined : values.get(name);
    return value === undefined || value === null ? '' : String(value).trim();
  };
}

function toDraft(
  company: string,
  role: string,
  read: (field: Field) => string,
  warn: (message: string) => void,
): JobDraft {
  const status = word(read('status'), STATUS_WORDS, 'status', warn) ?? 'applied';
  const channelText = read('channel');
  const salaryMin = amount(read('salaryMinLpa'), 'salary from', warn);
  const salaryMax = amount(read('salaryMaxLpa'), 'salary to', warn);
  const rangeOk = salaryMin === null || salaryMax === null || salaryMin <= salaryMax;
  if (!rangeOk) {
    warn('salary range is the wrong way round, left empty');
  }
  const url = read('url');
  const urlOk = /^https?:\/\/\S+$/i.test(url);
  if (url && !urlOk) {
    warn(`link "${clip(url, 40)}" is not a web address, left empty`);
  }
  const followUps = Number.parseInt(read('followUps'), 10);

  return {
    company: clip(company, 200),
    role: clip(role, 200),
    status,
    channel: channelText
      ? (CHANNEL_WORDS[simplify(channelText)] ?? matchKey(channelText, JOB_CHANNELS) ?? 'other')
      : null,
    workMode: WORK_MODE_WORDS[simplify(read('workMode'))] ?? null,
    city: clip(read('city'), 120) || null,
    location: null,
    url: urlOk ? clip(url, 2000) : null,
    salaryMinLpa: rangeOk ? salaryMin : null,
    salaryMaxLpa: rangeOk ? salaryMax : null,
    appliedOn: status === 'saved' ? null : day(read('appliedOn'), 'applied date', warn),
    nextAction: clip(read('nextAction'), 200) || null,
    nextActionOn: day(read('nextActionOn'), 'due date', warn),
    followUps: Number.isNaN(followUps) ? 0 : Math.min(Math.max(followUps, 0), MAX_FOLLOW_UPS),
    closeReason: status === 'rejected' ? closeReason(read('closeReason')) : null,
    notes: clip(read('notes'), 5000),
  };
}

function word<T>(
  text: string,
  words: Record<string, T>,
  name: string,
  warn: (message: string) => void,
): T | null {
  if (!text) {
    return null;
  }
  const found = words[simplify(text)];
  if (found === undefined) {
    warn(`${name} "${clip(text, 30)}" not recognised, set to Applied`);
    return null;
  }
  return found;
}

function matchKey<T extends string>(text: string, keys: readonly T[]): T | undefined {
  return keys.find((key) => simplify(key) === simplify(text));
}

function closeReason(text: string): CloseReason | null {
  return (
    matchKey(text, CLOSE_REASONS) ??
    CLOSE_REASONS.find((reason) => simplify(CLOSE_REASON_LABELS[reason]) === simplify(text)) ??
    null
  );
}

function amount(text: string, name: string, warn: (message: string) => void): number | null {
  if (!text) {
    return null;
  }
  const value = Number(text.replace(/lpa|lakhs?|,|\s/gi, ''));
  if (!Number.isFinite(value) || value < 0 || value > 10_000) {
    warn(`${name} "${clip(text, 20)}" is not a number, left empty`);
    return null;
  }
  return value;
}

/** Accepts 2026-12-31, 31-12-2026, 31/12/2026, 31 Dec 2026 and Dec 31, 2026. Day comes before month. */
function day(text: string, name: string, warn: (message: string) => void): string | null {
  if (!text) {
    return null;
  }
  const parts =
    match(text, /^(\d{4})-(\d{1,2})-(\d{1,2})/, (y, m, d) => [y, m, d]) ??
    match(text, /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/, (d, m, y) => [y, m, d]) ??
    match(text, /^(\d{1,2})[\s-]([a-z]{3})[a-z]*[\s-,]+(\d{4})$/i, (d, m, y) => [y, month(m), d]) ??
    match(text, /^([a-z]{3})[a-z]*\s+(\d{1,2}),?\s+(\d{4})$/i, (m, d, y) => [y, month(m), d]);
  if (parts) {
    const [year, monthNumber, dayNumber] = parts.map(Number);
    const date = new Date(year, monthNumber - 1, dayNumber);
    if (
      date.getFullYear() === year &&
      date.getMonth() === monthNumber - 1 &&
      date.getDate() === dayNumber
    ) {
      return toIsoDay(date);
    }
  }
  warn(`${name} "${clip(text, 20)}" not understood, left empty`);
  return null;
}

function match(
  text: string,
  pattern: RegExp,
  order: (...groups: string[]) => (string | number)[],
): (string | number)[] | null {
  const found = pattern.exec(text);
  return found ? order(...found.slice(1)) : null;
}

function month(name: string): number {
  return MONTHS.indexOf(name.toLowerCase()) + 1;
}
