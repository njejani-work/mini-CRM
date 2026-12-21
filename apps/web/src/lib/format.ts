// Money is stored as whole paise (₹1 = 100 paise) so sums are exact.
// Dates are shown in India time whatever the computer's own time zone is.

const TIME_ZONE = 'Asia/Kolkata';

const wholeRupees = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});
const withPaise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
});

// 25000000 → '₹2,50,000' · 25000050 → '₹2,50,000.50'
export function formatPaise(paise: number) {
  return paise % 100 === 0
    ? wholeRupees.format(paise / 100)
    : withPaise.format(paise / 100);
}

// '2,50,000.5' → 25000050. Works on the text, never on a float, so nothing is lost.
export function rupeesToPaise(text: string): number | null {
  const clean = text.replace(/[,\s₹]/g, '');
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(clean);
  if (!match) return null;
  const paise = (match[2] ?? '').padEnd(2, '0');
  return Number(match[1]) * 100 + Number(paise);
}

// 25000050 → '250000.50' for an input box (no grouping commas)
export function paiseToRupeesInput(paise: number) {
  const rupees = Math.floor(paise / 100);
  const rest = paise % 100;
  return rest === 0
    ? String(rupees)
    : `${rupees}.${String(rest).padStart(2, '0')}`;
}

const dateFormat = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const dateTimeFormat = new Intl.DateTimeFormat('en-IN', {
  timeZone: TIME_ZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
export const formatDateTime = (iso: string) =>
  dateTimeFormat.format(new Date(iso));

// A date-only value (deal close date) is stored as midnight UTC: show that calendar day as-is
export function formatDay(iso: string) {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

// ISO timestamp → '2026-12-21T15:30' in India time, for <input type="datetime-local">
export function isoToIstInput(iso: string) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}T${get('hour')}:${get('minute')}`;
}

// '2026-12-21T15:30' typed as India time → '2026-12-21T15:30:00+05:30' for the API
export const istInputToIso = (value: string) => `${value}:00+05:30`;

export function contactName(c: { firstName: string; lastName: string | null }) {
  return c.lastName ? `${c.firstName} ${c.lastName}` : c.firstName;
}

export const STAGE_LABELS = {
  lead: 'Lead',
  qualified: 'Qualified',
  proposal: 'Proposal',
  won: 'Won',
  lost: 'Lost',
} as const;
