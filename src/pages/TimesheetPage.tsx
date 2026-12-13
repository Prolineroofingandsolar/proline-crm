import { useState, useMemo, useEffect, useRef, type ReactNode } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Check, Clock, X, Trash2, UserPlus, Banknote, Users, Sun, Sunset, Minus, Pencil, History, LockKeyhole } from 'lucide-react';
import { useStore } from '../store/useStore';
import { supabase } from '../lib/supabase';
import { belongsTo, dayAmount, inside, ledger, locked, paymentPennies, pennies, rangeFor, shift, summary, today, weekOf, type Ledger, type Period, type View } from '../lib/timesheet';
import type { AppUser, PaymentRun } from '../types';
import './TimesheetPage.css';

interface ProfileModalProps {
  user: AppUser;
  onClose: () => void;
}

function ProfileModal({ user, onClose }: ProfileModalProps) {
  const { updateUserProfile, showToast } = useStore();
  const [dayRate, setDayRate] = useState(String(user.dayRate ?? ''));
  const [cisRate, setCisRate] = useState<20 | 30>(user.cisRate ?? 20);
  const [utr, setUtr] = useState(user.utrNumber ?? '');
  const [bank, setBank] = useState(user.bankName ?? '');
  const [account, setAccount] = useState(user.bankAccountNumber ?? '');
  const [sortCode, setSortCode] = useState(user.bankSortCode ?? '');

  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    const ok = await updateUserProfile(user.id, {
      dayRate: dayRate ? parseFloat(dayRate) : undefined,
      cisRate,
      utrNumber: utr || undefined,
      bankName: bank || undefined,
      bankAccountNumber: account || undefined,
      bankSortCode: sortCode || undefined,
    });
    setSaving(false);
    if (ok) {
      showToast('Profile updated');
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center text-gray-900 p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <h2 className="text-base font-semibold text-gray-900">Edit Payment Details</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Day Rate (£ gross)</label>
              <input
                type="number" min="0" step="0.01" value={dayRate}
                onChange={e => setDayRate(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                placeholder="e.g. 250"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">CIS Deduction Rate</label>
              <div className="flex rounded-lg overflow-hidden border border-gray-200 h-[38px]">
                <button
                  type="button"
                  onClick={() => setCisRate(20)}
                  className={`flex-1 text-sm font-medium transition-colors ${cisRate === 20 ? 'bg-orange-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                >
                  20%
                </button>
                <button
                  type="button"
                  onClick={() => setCisRate(30)}
                  className={`flex-1 text-sm font-medium transition-colors ${cisRate === 30 ? 'bg-orange-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
                >
                  30%
                </button>
              </div>
            </div>
          </div>

          {dayRate && (
            <div className="bg-gray-50 rounded-xl px-4 py-3 flex justify-between text-sm">
              <div className="space-y-0.5">
                <div className="text-gray-500">Gross (full day)</div>
                <div className="text-gray-500">CIS ({cisRate}%)</div>
                <div className="font-semibold text-gray-800">Net take-home</div>
              </div>
              <div className="space-y-0.5 text-right">
                <div className="text-gray-700">£{parseFloat(dayRate).toFixed(2)}</div>
                <div className="text-red-500">−£{(parseFloat(dayRate) * cisRate / 100).toFixed(2)}</div>
                <div className="font-semibold text-green-700">£{(parseFloat(dayRate) * (1 - cisRate / 100)).toFixed(2)}</div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">UTR Number</label>
            <input
              type="text" value={utr}
              onChange={e => setUtr(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              placeholder="e.g. 1234567890"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1">Bank Name</label>
            <input
              type="text" value={bank}
              onChange={e => setBank(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
              placeholder="e.g. Barclays"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Account Number</label>
              <input
                type="text" value={account}
                onChange={e => setAccount(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                placeholder="12345678"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 mb-1">Sort Code</label>
              <input
                type="text" value={sortCode}
                onChange={e => setSortCode(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                placeholder="12-34-56"
              />
            </div>
          </div>
        </div>
        <div className="flex gap-3 px-5 py-4 border-t border-gray-100">
          <button onClick={onClose} className="flex-1 border border-gray-200 text-gray-600 text-sm font-medium py-2 rounded-xl hover:bg-gray-50 transition-colors">
            Cancel
          </button>
          <button onClick={save} disabled={saving || !Number(dayRate) || Number(dayRate) < 0} className="flex-1 bg-orange-600 text-white text-sm font-medium py-2 rounded-xl hover:bg-orange-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed">
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

type Job = { id: string; name: string; jobRef: string };
type Panel = { personId: string } & (
  | { kind: 'day'; date: string }
  | { kind: 'pay'; period: Period }
  | { kind: 'history' }
);
type Close = { close: () => void };
const money = (pence: number) => (pence / 100).toLocaleString('en-GB', {
  style: 'currency', currency: 'GBP', minimumFractionDigits: pence % 100 ? 2 : 0,
});
const dateLabel = (key: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
  new Date(key).toLocaleDateString('en-GB', { ...options, timeZone: 'UTC' });
const longDate = (key: string) => dateLabel(key, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const rangeLabel = (p: Period) => dateLabel(p.start) + ' – ' + dateLabel(p.end, { day: 'numeric', month: 'short', year: 'numeric' });
const kinds = [
  { type: 'full', label: 'Full day', icon: Sun, mark: '1' },
  { type: 'half', label: 'Half day', icon: Sunset, mark: '½' },
  { type: 'off', label: 'Day off', icon: Minus, mark: 'Off' },
] as const;
const runLabels = { scheduled: 'Scheduled', submitted: 'Submitted', due: 'Open', paid: 'Paid' };
const failed = 'Could not confirm this change. Refresh to check the latest records before retrying.';

function Sheet({ title, subtitle, children, busy, close }: Close & { title: string; subtitle: string; children: ReactNode; busy: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog className="ts-sheet" aria-labelledby="ts-heading" ref={dialog}
    onCancel={e => { e.preventDefault(); if (!busy) close(); }}>
    <div className="ts-line"><h2 id="ts-heading">{title}</h2>
      <button disabled={busy} onClick={close} aria-label="Close"><X size={20} /></button></div>
    <p>{subtitle}</p>
    <fieldset disabled={busy}>{children}</fieldset>
  </dialog>;
}

function DayEditor({ book, date, jobs, admin, close }: Close & {
  book: Ledger; date: string; jobs: Job[]; admin: boolean;
}) {
  const { saveDay } = useStore();
  const { person } = book;
  const matches = book.days.filter(d => d.entry.date === date);
  const original = matches[0]?.entry;
  const run = book.weeks.get(weekOf(date));
  const readOnly = locked(run, admin) || person.archived || matches.length > 1;
  const [type, setType] = useState(original?.type ?? 'full');
  const [job, setJob] = useState(original?.leadId ?? '');
  const [notes, setNotes] = useState(original?.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const gross = pennies(dayAmount(person, type, original));
  const cis = Math.round(gross * (person.cisRate ?? 20) / 100);
  const missingRate = type !== 'off' && !gross;
  async function save(remove: boolean) {
    if (readOnly || busy || (remove && !window.confirm('Remove this timesheet entry?'))) return;
    setBusy(true);
    const ok = await saveDay(person.id, date, original, remove ? null : { type, leadId: job, notes: notes.trim() || undefined });
    if (ok) close();
    else { setBusy(false); setError(failed); }
  }
  return <Sheet title={person.name} subtitle={longDate(date)} close={close} busy={busy}>
    {readOnly && <p className="ts-note">{matches.length > 1 ? 'Multiple entries for this date. Review before editing.' :
      person.archived ? 'Archived worker' : 'Week locked · ' + runLabels[run!.status]}</p>}
    <fieldset disabled={readOnly}>
      <legend>Time worked</legend>
      <div className="ts-kinds">{kinds.map(({ type: value, label, icon: Icon }) =>
        <button key={value} className={value} aria-pressed={value === type} onClick={() => setType(value)}>
          <Icon size={22} />{label}
        </button>)}</div>
      {type !== 'off' && <label>Assign job <span>(optional)</span>
        <select value={job} onChange={e => setJob(e.target.value)}>
          <option value="">No job assigned</option>
          {job && !jobs.some(j => j.id === job) && <option value={job}>Existing job (unavailable)</option>}
          {jobs.map(j => <option key={j.id} value={j.id}>{[j.jobRef, j.name].filter(Boolean).join(' · ')}</option>)}
        </select></label>}
      <label>Notes <span>(optional)</span>
        <textarea rows={2} placeholder="e.g. Small repair in Taunton" value={notes} onChange={e => setNotes(e.target.value)} /></label>
    </fieldset>
    {missingRate ? <p className="ts-note">{admin ? 'Set a day rate using the pencil by this name.' : 'Ask an admin to set your day rate.'}</p> :
      <div className="ts-preview"><div>Gross <b>{money(gross)}</b></div><div>CIS {person.cisRate ?? 20}% <b>{money(cis)}</b></div><div>Net <b>{money(gross - cis)}</b></div></div>}
    {error && <p role="alert">{error}</p>}
    {!readOnly && <>
      <button className="primary" disabled={missingRate} onClick={() => save(false)}><Check size={17}/>{busy ? 'Saving…' : 'Save entry'}</button>
      {original && <button className="remove" onClick={() => save(true)}><Trash2 size={15}/>Remove entry</button>}
    </>}
  </Sheet>;
}

function RecordPayment({ book, period, close }: Close & { book: Ledger; period: Period }) {
  const { addWorkerPayment } = useStore();
  const { due, paid, net } = summary(book, period);
  const [amount, setAmount] = useState((due / 100).toFixed(2));
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState('');
  const [id] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const value = paymentPennies(amount, due);
  async function record() {
    if (busy || !value || !date || date > today()) return;
    setBusy(true);
    if (await addWorkerPayment(book.person.id, value, date, period, notes.trim(), id)) close();
    else { setError(failed); setBusy(false); }
  }
  return <Sheet title={'Pay ' + book.person.name} subtitle={rangeLabel(period)} close={close} busy={busy}>
    <div className="ts-preview"><div>Net <b>{money(net)}</b></div><div>Paid <b>{money(paid)}</b></div><div>Due <b>{money(due)}</b></div></div>
    <label>Payment amount (£)<input inputMode="decimal" value={amount} onFocus={e => e.target.select()} onChange={e => setAmount(e.target.value)}/></label>
    <label>Payment date<input type="date" value={date} max={today()} onChange={e => setDate(e.target.value)}/></label>
    <label>Notes <span>(optional)</span><input placeholder="e.g. Bank transfer" value={notes} onChange={e => setNotes(e.target.value)}/></label>
    <p>{value ? money(due - value) + ' remaining for this period' : 'Enter an amount up to ' + money(due)}. This records a payment you’ve made. No money is sent.</p>
    {error && <p role="alert">{error}</p>}
    <button className="primary" disabled={!value || !date || date > today()} onClick={record}><Banknote size={18}/> {busy ? 'Saving…' : 'Record payment'}</button>
  </Sheet>;
}

function WorkerHistory({ book, close, openWeek }: Close & { book: Ledger; openWeek: (date: string) => void }) {
  const { deleteWorkerPayment, updatePaymentStatus } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function change(action: () => Promise<boolean>) {
    setBusy(true);
    setError(await action() ? '' : failed);
    setBusy(false);
  }
  const weeks = [...new Set([...book.days.map(d => d.week), ...book.weeks.keys()])].sort().reverse();
  return <Sheet title={book.person.name} subtitle="Payment history & weekly status" busy={busy} close={close}>
    {error && <p role="alert">{error}</p>}
    {book.credit > 0 && <p className="ts-note">{money(book.credit)} unallocated. Check previous payments before recording more.</p>}
    <h3>Payments</h3>
    {!book.history.length && <p>No individual payments recorded.</p>}
    {book.history.map(p => <div className="ts-line ts-item" key={p.id}>
      <div><strong>{money(pennies(p.amount))}</strong> · {longDate(p.date)}
        <p>{p.period ? rangeLabel(p.period) : 'Earlier payment · no period specified'}</p>
        {p.notes && <p>{p.notes}</p>}</div>
      {p.monzoTransactionId ? <span>Monzo</span> :
        <button aria-label="Delete payment" onClick={() => {
          if (window.confirm('Delete the ' + money(pennies(p.amount)) + ' payment from ' + longDate(p.date) + '?')) void change(() => deleteWorkerPayment(p.id));
        }}><Trash2 size={15}/></button>}
    </div>)}
    <h3>Weekly status</h3>
    <p>Paid weeks count as settled. Reopening keeps all recorded payments.</p>
    {weeks.map(start => {
      const run = book.weeks.get(start);
      const period = rangeFor(start, 'Weekly');
      const totals = summary(book, period);
      return <div className="ts-item" key={start}>
        <button className="ts-link" onClick={() => openWeek(start)}>{rangeLabel(period)} <ChevronRight size={15}/></button>
        <p>{money(totals.net)} net · {money(totals.due)} due{run?.paidDate && ' · Paid ' + dateLabel(run.paidDate)}</p>
        <select aria-label={'Week status ' + start} value={run?.status ?? 'due'} disabled={book.person.archived}
          onChange={e => {
            const status = e.target.value as PaymentRun['status'];
            if ((status === 'paid' || run?.status === 'paid') && !window.confirm(status === 'paid'
              ? 'Mark the entire week as settled without adding a separate payment?' : 'Reopen this paid week? The balance may change.')) return;
            void change(() => updatePaymentStatus(book.person.id, start, status));
          }}>
          {Object.entries(runLabels).map(([k, v]) => <option value={k} key={k}>{v}</option>)}
        </select>
      </div>;
    })}
  </Sheet>;
}

export default function TimesheetPage() {
  const { users, currentUserId, searchQuery, leads, timesheetEntries, paymentRuns, workerPayments, archivedStaff, payrollError, loadData, addCasualWorker } = useStore();
  const currentUser = users.find(u => u.id === currentUserId);
  const isAdmin = currentUser?.role === 'admin';
  const [view, setView] = useState<View>('Weekly');
  const [anchor, setAnchor] = useState(today);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [profile, setProfile] = useState<AppUser>();
  const [showAddCasual, setShowAddCasual] = useState(false);
  const [casualName, setCasualName] = useState('');
  const [casualDayRate, setCasualDayRate] = useState('');
  const [casualCisRate, setCasualCisRate] = useState<20 | 30>(20);
  const [jobs, setJobs] = useState<Job[]>([]);
  useEffect(() => {
    if (!currentUserId) return;
    let cancelled = false;
    void supabase.rpc('timesheet_job_options').then(({ data, error }) => {
      if (cancelled || error || !Array.isArray(data)) return;
      setJobs(data.map(r => ({ id: r.id, name: r.name ?? '', jobRef: r.job_ref ?? '' })));
    });
    return () => { cancelled = true; };
  }, [currentUserId]);
  const options = useMemo(() => {
    const map = new Map(jobs.map(j => [j.id, j]));
    for (const l of leads) map.set(l.id, { id: l.id, name: l.name, jobRef: l.jobRef });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [jobs, leads]);
  const books = useMemo(() => {
    const people = isAdmin ? [...users, ...archivedStaff.filter(p => !users.some(u => u.id === p.id))] : users.filter(u => u.id === currentUserId);
    return people.map(p => ledger(p, timesheetEntries, paymentRuns, workerPayments));
  }, [isAdmin, users, archivedStaff, currentUserId, timesheetEntries, paymentRuns, workerPayments]);
  if (!currentUser) return null;
  if (payrollError) return <div className="ts"><p role="alert">Couldn’t load all payroll records. Totals are unavailable.</p><button onClick={() => void loadData()}>Retry</button></div>;

  const now = today();
  const monthly = view === 'Monthly';
  const outstanding = view === 'Outstanding';
  const period = rangeFor(anchor, view);
  const dates = Array.from({ length: 7 }, (_, i) => shift(period.start, i));
  const weeks: string[] = [];
  for (let d = weekOf(period.start); d <= period.end; d = shift(d, 7)) weeks.push(d);
  const active = books.find(b => b.person.id === panel?.personId);
  const close = () => setPanel(null);
  const openWeek = (date: string) => { setAnchor(date); setView('Weekly'); close(); };
  const move = (step: number) => setAnchor(monthly ? shift(period.start, 0, step) : shift(anchor, step * 7));
  const query = isAdmin ? searchQuery.trim().toLowerCase() : '';
  const rows = books.filter(b => b.person.name.toLowerCase().includes(query)).map(book => ({ book, ...summary(book, outstanding ? undefined : period) }))
    .filter(r => !r.book.person.archived || r.days.length || (outstanding && r.book.history.length));
  const totals = rows.reduce((s, r) => ({
    gross: s.gross + r.gross, net: s.net + r.net, paid: s.paid + r.paid,
    due: s.due + r.due, entries: s.entries + r.days.length, worked: s.worked + r.worked,
  }), { gross: 0, net: 0, paid: 0, due: 0, entries: 0, worked: 0 });
  const unmatched = isAdmin ? timesheetEntries.filter(e => !books.some(b => belongsTo(b.person, e)) && (outstanding || inside(e.date, period))) : [];
  const cards = [
    { label: 'Net wages', value: money(totals.net), icon: Users, tone: 'orange' },
    ...(isAdmin ? [
      { label: 'Paid', value: money(totals.paid), icon: Check, tone: 'green' },
      { label: 'Outstanding', value: money(totals.due), icon: Clock, tone: 'red' },
    ] : [
      { label: 'Gross wages', value: money(totals.gross), icon: Banknote, tone: 'green' },
      { label: 'CIS deduction', value: money(totals.gross - totals.net), icon: Minus, tone: 'red' },
    ]),
    { label: 'Days worked', value: totals.worked, icon: CalendarDays, tone: 'blue' },
  ];
  function saveCasualWorker() {
    if (!isAdmin || !casualName.trim() || !(Number(casualDayRate) > 0)) return;
    addCasualWorker(casualName.trim(), Number(casualDayRate), casualCisRate);
    setCasualName('');
    setCasualDayRate('');
    setCasualCisRate(20);
    setShowAddCasual(false);
  }
  function paymentButton(book: Ledger, target: Period) {
    const { due, paid } = summary(book, target);
    if (!due) return paid ? <span className="ts-paid"><Check size={14}/> Paid</span> : <span>—</span>;
    return <button className="ts-pay" aria-label={'Record payment for ' + book.person.name + ' ' + target.start}
      onClick={() => setPanel({ kind: 'pay', personId: book.person.id, period: target })}>
      {paid ? money(due) + ' due' : 'Pay'}</button>;
  }
  return (<div className="ts">
    <div className="ts-wrap">
      <header className="ts-line">
        <h1><CalendarDays size={27}/> Timesheets</h1>
        {!outstanding && <div className="ts-dates">
          <button aria-label={monthly ? 'Previous month' : 'Previous week'} onClick={() => move(-1)}><ChevronLeft size={18}/></button>
          <label>{monthly ? dateLabel(period.start, { month: 'long', year: 'numeric' }) : rangeLabel(period)}
            <input aria-label="Jump to date" type="date" value={anchor} onChange={e => { if (e.target.value) setAnchor(e.target.value); }}/></label>
          <button aria-label={monthly ? 'Next month' : 'Next week'} onClick={() => move(1)}><ChevronRight size={18}/></button>
          {!inside(now, period) && <button onClick={() => setAnchor(now)}>Today</button>}
        </div>}
      </header>
      <div className="ts-line ts-controls">
        <nav aria-label="Timesheet views">{(['Weekly', 'Monthly', 'Outstanding'] as const).map(tab =>
          (isAdmin || tab !== 'Outstanding') && <button key={tab} aria-pressed={view === tab} onClick={() => setView(tab)}>{tab}</button>)}</nav>
        <span>{outstanding ? 'All weeks' : totals.entries + (totals.entries === 1 ? ' entry' : ' entries')}</span>
      </div>
      {isAdmin && rows.some(r => r.book.credit > 0) && <p className="ts-note">Some payments exceed the wages in their period. Review payment history before paying again.</p>}
      <div className="ts-cards">{cards.map(({ label, value, icon: Icon, tone }) =>
        <div key={label}><i className={tone}><Icon size={20}/></i><div><span>{label}</span><b>{value}</b></div></div>)}</div>
      <section className="ts-table">
        {query && <div className="ts-empty">Totals filtered by “{searchQuery}” · {rows.length} matching</div>}
        {outstanding && rows.length > 0 && !totals.due && <div className="ts-empty"><Check size={20}/> No outstanding wages for matched staff</div>}
        {!outstanding && <div className={'ts-row ts-head ' + (monthly ? 'month' : '')}>
          <div>Team member</div>
          <div className="ts-days">{(monthly ? weeks : dates).map(d =>
            <div key={d} className={d === now ? 'today' : ''}>
              {monthly ? 'Week of' : dateLabel(d, { weekday: 'short' })}<span>{dateLabel(d)}</span>
            </div>)}</div>
          <div>Net pay</div>{isAdmin && <div>Payment</div>}
        </div>}
        {rows.filter(r => !outstanding || r.due > 0).sort((a,b) => outstanding ? b.due - a.due : 0).map(({ book, days, net, gross, cis, due, paid, worked }) => {
          const { person, weeks: runs } = book;
          const personId = person.id;
          const user = users.find(u => u.id === personId);
          const run = runs.get(period.start);
          const owedWeeks = [...new Set(days.filter(d => d.net > d.paid).map(d => d.week))];
          return <article key={personId} className={'ts-row ' + (monthly ? 'month' : outstanding ? 'owed' : '')}>
            <div className="ts-person">
              <i>{person.name.charAt(0)}</i>
              <div><strong>{person.name}</strong><span>{person.archived ? 'Archived' : person.dayRate ? money(pennies(person.dayRate)) + '/day' : 'No rate'} · {person.cisRate ?? 20}% CIS</span></div>
              {isAdmin && user && <button aria-label={'Edit ' + user.name + ' details'} onClick={() => setProfile(user)}><Pencil size={14}/></button>}
            </div>
            {!outstanding && <div className="ts-days">{(monthly ? weeks : dates).map(date => {
              if (monthly) {
                const part = days.filter(d => d.week === date);
                const wages = part.reduce((n, d) => n + d.net, 0);
                return <button key={date} className={part.length ? 'week' : ''} aria-label={'Open week of ' + date} onClick={() => openWeek(date < period.start ? period.start : date)}>
                  <small>{dateLabel(date)}</small>{part.length ? money(wages) : '–'}
                </button>;
              }
              const entry = days.find(d => d.entry.date === date)?.entry;
              const kind = kinds.find(k => k.type === entry?.type);
              const desc = [person.name, longDate(date), kind?.label ?? 'No entry', options.find(o => o.id === entry?.leadId)?.name, entry?.notes].filter(Boolean).join(' · ');
              return <button key={date} className={(kind?.type ?? '') + (date === now ? ' today' : '')}
                title={desc} aria-label={desc} disabled={date > now || (!entry && (person.archived || locked(run, isAdmin)))}
                onClick={() => setPanel({ kind: 'day', date, personId })}>
                <small>{dateLabel(date, { weekday: 'short', day: 'numeric' })}</small>
                {kind?.mark ?? '–'}{(entry?.notes || entry?.leadId) && <em/>}
              </button>;
            })}</div>}
            <div className="ts-amount">
              <strong>{outstanding ? money(due) + ' due' : money(net)}</strong>
              <span>{outstanding ? money(paid) + ' paid' : worked + (worked === 1 ? ' day' : ' days')}</span>
            </div>
            {isAdmin && <div className="ts-payment">
              {!outstanding && paymentButton(book, period)}
              <button aria-label={'Payment history for ' + person.name} onClick={() => setPanel({ kind: 'history', personId })}><History size={17}/></button>
            </div>}
            <div className="ts-breakdown">
              <span>{money(gross)} gross · {money(cis)} CIS · {money(net)} net</span>
              {!monthly && !outstanding && run && <span>{locked(run, isAdmin) && <LockKeyhole size={12}/>} {runLabels[run.status]}</span>}
              {isAdmin && !outstanding && paid > 0 && <span>{money(paid)} paid</span>}
              {isAdmin && book.credit > 0 && <span>Check {money(book.credit)} unallocated</span>}
            </div>
            {outstanding && <div className="ts-arrears">{owedWeeks.map(start => {
              const target = rangeFor(start, 'Weekly');
              const part = summary(book, target);
              return <div key={start}>
                <button className="ts-link" onClick={() => openWeek(start)}>{rangeLabel(target)} <ChevronRight size={14}/></button>
                <span>{money(part.net)} net · {money(part.paid)} paid</span>
                <b>{money(part.due)} due</b>{paymentButton(book, target)}
              </div>;
            })}</div>}
          </article>;
        })}
        <footer className="ts-line">
          {isAdmin && !outstanding && <button onClick={() => setShowAddCasual(true)}><UserPlus size={16}/> Add worker</button>}
          <span>{money(totals.gross)} gross · {money(totals.gross - totals.net)} CIS</span>
          <strong>{outstanding ? 'Still due ' + money(totals.due) : 'Net total ' + money(totals.net)}</strong>
        </footer>
      </section>
      {monthly && <p>Choose a week to edit days. Only dates within this month count towards these totals.</p>}
      {!monthly && !outstanding && <div className="ts-key"><span>1 &nbsp; Full day</span><span>½ &nbsp; Half day</span><span>Off &nbsp; Day off</span><span>– &nbsp; No entry</span></div>}
      {isAdmin && outstanding && <>
        <p>Balances include all weeks after CIS. Payments without a period match paid dates first, then the oldest open work.</p>
        <details><summary>Payment history for all workers</summary>
          {rows.map(({book}) => <button className="ts-link" key={book.person.id} onClick={() => setPanel({kind:'history', personId:book.person.id})}>
            {book.person.name}{book.credit ? ' · ' + money(book.credit) + ' unallocated' : ''}<ChevronRight size={15}/></button>)}</details>
      </>}
      {unmatched.length > 0 && <details className="ts-note"><summary>{unmatched.length} entries without a staff profile · {money(unmatched.reduce((sum, e) => sum + pennies(e.amount), 0))} gross excluded from totals</summary>
        {unmatched.map(e => <p key={e.id}>{longDate(e.date)} · {money(pennies(e.amount))} gross · {e.userId}</p>)}</details>}
    </div>
    {panel?.kind === 'day' && active && <DayEditor book={active} date={panel.date} jobs={options} admin={isAdmin} close={close}/>}
    {isAdmin && active && panel?.kind === 'pay' && <RecordPayment book={active} period={panel.period} close={close}/>}
    {isAdmin && active && panel?.kind === 'history' && <WorkerHistory book={active} close={close} openWeek={openWeek}/>}
    {isAdmin && profile && <ProfileModal user={profile} onClose={() => setProfile(undefined)}/>}
      {isAdmin && showAddCasual && (
        <div className="fixed inset-0 z-50 flex items-center justify-center text-gray-900 p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90dvh] overflow-y-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-900">Add payroll worker</h2>
              <button onClick={() => setShowAddCasual(false)} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">Name</label>
                <input
                  type="text" value={casualName}
                  onChange={e => setCasualName(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                  placeholder="e.g. Dave Smith"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Day Rate (£ gross)</label>
                  <input
                    type="number" min="0" step="1" value={casualDayRate}
                    onChange={e => setCasualDayRate(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
                    placeholder="e.g. 150"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">CIS Deduction Rate</label>
                  <div className="flex rounded-lg overflow-hidden border border-gray-200 h-[38px]">
                    <button type="button" onClick={() => setCasualCisRate(20)} className={`flex-1 text-sm font-medium transition-colors ${casualCisRate === 20 ? 'bg-orange-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>20%</button>
                    <button type="button" onClick={() => setCasualCisRate(30)} className={`flex-1 text-sm font-medium transition-colors ${casualCisRate === 30 ? 'bg-orange-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>30%</button>
                  </div>
                </div>
              </div>
              {casualName && casualDayRate && (
                <div className="bg-gray-50 rounded-xl px-4 py-3 flex justify-between text-sm">
                  <div className="space-y-0.5">
                    <div className="text-gray-500">Gross (full day)</div>
                    <div className="text-gray-500">CIS ({casualCisRate}%)</div>
                    <div className="font-semibold text-gray-800">Net take-home</div>
                  </div>
                  <div className="space-y-0.5 text-right">
                    <div className="text-gray-700">£{parseFloat(casualDayRate || '0').toFixed(2)}</div>
                    <div className="text-red-500">−£{(parseFloat(casualDayRate || '0') * casualCisRate / 100).toFixed(2)}</div>
                    <div className="font-semibold text-green-700">£{(parseFloat(casualDayRate || '0') * (1 - casualCisRate / 100)).toFixed(2)}</div>
                  </div>
                </div>
              )}
            </div>
            <div className="flex gap-3 px-5 py-4 border-t border-gray-100">
              <button onClick={() => setShowAddCasual(false)} className="flex-1 border border-gray-200 text-gray-600 text-sm font-medium py-2 rounded-xl hover:bg-gray-50 transition-colors">
                Cancel
              </button>
              <button
                onClick={saveCasualWorker}
                disabled={!casualName.trim() || !(Number(casualDayRate) > 0)}
                className="flex-1 bg-orange-600 text-white text-sm font-medium py-2 rounded-xl hover:bg-orange-700 disabled:opacity-40 transition-colors"
              >
                Add Worker
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
