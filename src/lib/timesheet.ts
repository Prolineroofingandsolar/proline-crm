import type { AppUser, PaymentRun, TimesheetEntry, WorkerPayment } from '../types';

export type Period = { start: string; end: string };
export type View = 'Weekly' | 'Monthly' | 'Outstanding';
export type Person = Pick<AppUser, 'id' | 'name' | 'dayRate' | 'cisRate' | 'legacyId'> & { archived?: boolean };

export function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/London' }).format(new Date());
}

// Treat a payroll date as a calendar key. Local DST must never move a Monday to Sunday.
export function shift(key: string, days: number, months = 0) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + months, d + days)).toISOString().slice(0, 10);
}
export function weekOf(key: string) {
  return shift(key, -((new Date(key).getUTCDay() + 6) % 7));
}
export function rangeFor(key: string, view: View): Period {
  if (view === 'Monthly') {
    const start = key.slice(0, 7) + '-01';
    return { start, end: shift(start, -1, 1) };
  }
  const start = weekOf(key);
  return { start, end: shift(start, 6) };
}
export function inside(date: string, period?: Period) {
  return !period || (date >= period.start && date <= period.end);
}
export function belongsTo(person: Person, row: { userId: string }) {
  return row.userId === person.id || (!!person.legacyId && row.userId === person.legacyId);
}
export function locked(run: PaymentRun | undefined, admin: boolean) {
  return !!run && (run.status === 'paid' || (!admin && run.status !== 'due'));
}
export function units(kind: TimesheetEntry['type']) {
  return kind === 'off' ? 0 : kind === 'half' ? 0.5 : 1;
}
export function pennies(n: number) {
  return Math.round((n + Number.EPSILON) * 100);
}
export function dayAmount(person: Person, type: TimesheetEntry['type'], original?: TimesheetEntry) {
  if (type === 'off') return 0;
  if (original?.type === type) return original.amount;
  return pennies((person.dayRate ?? 0) * units(type)) / 100;
}
export function paymentPennies(value: string, due: number) {
  const amount = /^\d+(\.\d{1,2})?$/.test(value.trim()) ? pennies(Number(value)) : 0;
  return amount > 0 && amount <= due ? amount : 0;
}

export function ledger(person: Person, entries: TimesheetEntry[], runs: PaymentRun[], payments: WorkerPayment[]) {
  const rate = person.cisRate ?? 20;
  const weeks = new Map(runs.filter(r => belongsTo(person, r)).map(r => [r.weekStart, r]));
  const history = payments.filter(p => belongsTo(person, p)).sort((a, b) => b.date.localeCompare(a.date));
  // Round CIS cumulatively within each statement month, so half-pennies don't
  // accumulate across days or cause a penny to be left over after settlement.
  let month = '', grossToDate = 0, cisToDate = 0;
  const days = entries.filter(e => belongsTo(person, e)).sort((a, b) => a.date.localeCompare(b.date)).map(entry => {
    if (entry.date.slice(0, 7) !== month) {
      month = entry.date.slice(0, 7);
      grossToDate = cisToDate = 0;
    }
    const gross = entry.type === 'off' ? 0 : pennies(entry.amount);
    grossToDate += gross;
    const next = Math.round(grossToDate * rate / 100);
    const net = gross - (next - cisToDate);
    cisToDate = next;
    const week = weekOf(entry.date);
    return { entry, week, gross, net, paid: 0, run: weeks.get(week) };
  });

  // Allocate explicit payments to their chosen period first. Older records
  // have no period. Match a dated paid run first, then oldest earnings.
  let credit = 0;
  function allocate(amount: number, accepts: (day: typeof days[number]) => boolean) {
    for (const day of days) {
      if (amount <= 0) break;
      if (!accepts(day)) continue;
      const applied = Math.min(amount, day.net - day.paid);
      day.paid += applied;
      amount -= applied;
    }
    return amount;
  }
  const chronological = [...history].reverse();
  // Specific weeks take priority over overlapping month payments. A month
  // payment must not disappear into a week already settled by a paid run.
  const targeted = chronological.filter(p => p.period).sort((a, b) =>
    (Date.parse(a.period!.end) - Date.parse(a.period!.start)) - (Date.parse(b.period!.end) - Date.parse(b.period!.start)));
  for (const p of targeted) {
    const remaining = allocate(pennies(p.amount), day => inside(day.entry.date, p.period) && day.run?.status !== 'paid');
    credit += allocate(remaining, day => inside(day.entry.date, p.period));
  }
  for (const p of chronological) {
    if (p.period) continue;
    let remaining = allocate(pennies(p.amount), day => day.run?.status === 'paid' && day.run.paidDate === p.date);
    remaining = allocate(remaining, day => day.run?.status !== 'paid');
    credit += allocate(remaining, () => true);
  }
  // A legacy "paid" flag covers only the remainder, never a second full payment.
  for (const day of days) if (day.run?.status === 'paid') day.paid = day.net;
  return { person, history, days, weeks, credit };
}
export type Ledger = ReturnType<typeof ledger>;

export function summary(book: Ledger, period?: Period) {
  const days = book.days.filter(d => inside(d.entry.date, period));
  const totals = days.reduce((sum, d) => ({
    gross: sum.gross + d.gross, net: sum.net + d.net, paid: sum.paid + d.paid,
    worked: sum.worked + units(d.entry.type),
  }), { gross: 0, net: 0, paid: 0, worked: 0 });
  return { ...totals, days, due: totals.net - totals.paid, cis: totals.gross - totals.net };
}
