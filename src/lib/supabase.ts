import { createClient } from '@supabase/supabase-js';
import type { Lead, Contact, AppUser, GeneralTask, TimesheetEntry, PaymentRun, WorkerPayment } from '../types';

export const supabase = createClient(
  'https://qzvdzzvkocmulcfujyea.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF6dmR6enZrb2NtdWxjZnVqeWVhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg4NzIxNjUsImV4cCI6MjA5NDQ0ODE2NX0.g42AvuElukfbpgbg9Y6XImnuHQ2Po5GEaVVGMz3Siu0'
);

// Coerce a JSONB column into an array. Supabase normally returns parsed JSON,
// but a column that was written as a JSON *string* (or is null) would otherwise
// arrive as a string and blow up the first `.map()` — white-screening the tab.
function asArray<T>(v: unknown): T[] {
  if (Array.isArray(v)) return v as T[];
  if (typeof v === 'string' && v.trim()) {
    try {
      const parsed = JSON.parse(v);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

// ── Lead ──────────────────────────────────────────────────────────────────────

export function dbToLead(r: Record<string, unknown>): Lead {
  return {
    id: r.id as string,
    jobRef: r.job_ref as string,
    name: r.name as string,
    phone: r.phone as string,
    email: r.email as string,
    address: r.address as string,
    jobType: r.job_type as Lead['jobType'],
    stage: r.stage as Lead['stage'],
    value: r.value as number,
    deposit: r.deposit as number,
    depositPaid: r.deposit_paid as boolean,
    balance: r.balance as number,
    source: r.source as string,
    assignedTo: r.assigned_to as string,
    surveyDate: (r.survey_date as string) ?? undefined,
    surveyTime: (r.survey_time as string) ?? undefined,
    startDate: (r.start_date as string) ?? undefined,
    endDate: (r.end_date as string) ?? undefined,
    completedDate: (r.completed_date as string) ?? undefined,
    paidDate: (r.paid_date as string) ?? undefined,
    wonDate: (r.won_date as string) ?? undefined,
    progress: r.progress as number,
    lat: (r.lat as number) ?? undefined,
    lng: (r.lng as number) ?? undefined,
    myBuilderUrl: (r.mybuilder_url as string) ?? undefined,
    reviewRequestSent: (r.review_request_sent as boolean) ?? false,
    tasks: asArray<Lead['tasks'][number]>(r.tasks),
    photos: asArray<Lead['photos'][number]>(r.photos),
    notes: asArray<Lead['notes'][number]>(r.notes),
    files: asArray<Lead['files'][number]>(r.files),
    materials: asArray<Lead['materials'][number]>(r.materials),
    createdAt: r.created_at as string,
    updatedAt: r.updated_at as string,
  };
}

export function leadToDb(l: Lead): Record<string, unknown> {
  return {
    id: l.id,
    job_ref: l.jobRef,
    name: l.name,
    phone: l.phone,
    email: l.email,
    address: l.address,
    job_type: l.jobType,
    stage: l.stage,
    value: l.value,
    deposit: l.deposit,
    deposit_paid: l.depositPaid,
    balance: l.balance,
    source: l.source,
    assigned_to: l.assignedTo,
    survey_date: l.surveyDate ?? null,
    survey_time: l.surveyTime ?? null,
    start_date: l.startDate ?? null,
    end_date: l.endDate ?? null,
    completed_date: l.completedDate ?? null,
    paid_date: l.paidDate ?? null,
    won_date: l.wonDate ?? null,
    progress: l.progress,
    lat: l.lat ?? null,
    lng: l.lng ?? null,
    ...(l.myBuilderUrl !== undefined ? { mybuilder_url: l.myBuilderUrl } : {}),
    ...(l.reviewRequestSent !== undefined ? { review_request_sent: l.reviewRequestSent } : {}),
    tasks: l.tasks,
    photos: l.photos,
    notes: l.notes,
    files: l.files,
    materials: l.materials,
    created_at: l.createdAt,
    updated_at: l.updatedAt,
  };
}

// ── AppUser ───────────────────────────────────────────────────────────────────

export function dbToUser(r: Record<string, unknown>): AppUser {
  return {
    id: r.id as string,
    name: r.name as string,
    username: r.username as string,
    passwordHash: r.password_hash as string,
    role: r.role as AppUser['role'],
    createdAt: r.created_at as string,
    dayRate: (r.day_rate as number) ?? undefined,
    cisRate: (r.cis_rate as 20 | 30) ?? undefined,
    utrNumber: (r.utr_number as string) ?? undefined,
    bankName: (r.bank_name as string) ?? undefined,
    bankAccountNumber: (r.bank_account_number as string) ?? undefined,
    bankSortCode: (r.bank_sort_code as string) ?? undefined,
  };
}

export function userToDb(u: AppUser): Record<string, unknown> {
  return {
    id: u.id,
    name: u.name,
    username: u.username,
    password_hash: u.passwordHash,
    role: u.role,
    created_at: u.createdAt,
    // Only include payment fields when they exist — omitting keeps inserts
    // compatible with databases that haven't run the timesheet migration yet.
    ...(u.dayRate !== undefined && { day_rate: u.dayRate }),
    ...(u.cisRate !== undefined && { cis_rate: u.cisRate }),
    ...(u.utrNumber !== undefined && { utr_number: u.utrNumber }),
    ...(u.bankName !== undefined && { bank_name: u.bankName }),
    ...(u.bankAccountNumber !== undefined && { bank_account_number: u.bankAccountNumber }),
    ...(u.bankSortCode !== undefined && { bank_sort_code: u.bankSortCode }),
  };
}

// ── TimesheetEntry ─────────────────────────────────────────────────────────────

export function dbToTimesheetEntry(r: Record<string, unknown>): TimesheetEntry {
  return {
    id: r.id as string,
    userId: r.user_id as string,
    leadId: r.lead_id as string,
    date: r.date as string,
    type: r.type as TimesheetEntry['type'],
    notes: (r.notes as string) ?? undefined,
    amount: r.amount as number,
    createdAt: r.created_at as string,
  };
}

export function timesheetEntryToDb(e: TimesheetEntry): Record<string, unknown> {
  return {
    id: e.id,
    user_id: e.userId,
    lead_id: e.leadId,
    notes: e.notes ?? null,
    date: e.date,
    type: e.type,
    amount: e.amount,
    created_at: e.createdAt,
  };
}

// ── Contact ───────────────────────────────────────────────────────────────────

export function dbToContact(r: Record<string, unknown>): Contact {
  return {
    id: r.id as string,
    name: r.name as string,
    phone: r.phone as string,
    email: r.email as string,
    address: r.address as string,
    createdAt: r.created_at as string,
  };
}

export function contactToDb(c: Contact): Record<string, unknown> {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    email: c.email,
    address: c.address,
    created_at: c.createdAt,
  };
}

// ── PaymentRun ────────────────────────────────────────────────────────────────

export function dbToPaymentRun(r: Record<string, unknown>): PaymentRun {
  return {
    id: r.id as string,
    userId: r.user_id as string,
    weekStart: r.week_start as string,
    status: r.status as PaymentRun['status'],
    paidDate: (r.paid_date as string) ?? undefined,
    notes: (r.notes as string) ?? undefined,
    createdAt: r.created_at as string,
  };
}

export function paymentRunToDb(p: PaymentRun): Record<string, unknown> {
  return {
    id: p.id,
    user_id: p.userId,
    week_start: p.weekStart,
    status: p.status,
    paid_date: p.paidDate ?? null,
    notes: p.notes ?? null,
    created_at: p.createdAt,
  };
}

// ── WorkerPayment ─────────────────────────────────────────────────────────────

export function dbToWorkerPayment(r: Record<string, unknown>): WorkerPayment {
  return {
    id: r.id as string,
    userId: r.user_id as string,
    amount: r.amount as number,
    date: r.date as string,
    notes: (r.notes as string) ?? undefined,
    createdAt: r.created_at as string,
    period: r.period_start && r.period_end ? { start: String(r.period_start), end: String(r.period_end) } : undefined,
    monzoTransactionId: (r.monzo_transaction_id as string) ?? undefined,
  };
}

export function workerPaymentToDb(p: WorkerPayment): Record<string, unknown> {
  return {
    id: p.id,
    user_id: p.userId,
    amount: p.amount,
    date: p.date,
    notes: p.notes ?? null,
    created_at: p.createdAt,
    period_start: p.period?.start ?? null,
    period_end: p.period?.end ?? null,
    monzo_transaction_id: p.monzoTransactionId ?? null,
  };
}

// ── GeneralTask ───────────────────────────────────────────────────────────────

export function dbToGeneralTask(r: Record<string, unknown>): GeneralTask {
  return {
    id: r.id as string,
    title: r.title as string,
    completed: r.completed as boolean,
    completedDate: (r.completed_date as string) ?? undefined,
    dueDate: (r.due_date as string) ?? undefined,
    priority: r.priority as GeneralTask['priority'],
    category: r.category as string,
    notes: (r.notes as string) ?? undefined,
    createdAt: r.created_at as string,
    assignedTo: asArray<string>(r.assigned_to),
  };
}

export function generalTaskToDb(t: GeneralTask): Record<string, unknown> {
  return {
    id: t.id,
    title: t.title,
    completed: t.completed,
    completed_date: t.completedDate ?? null,
    due_date: t.dueDate ?? null,
    priority: t.priority,
    category: t.category,
    notes: t.notes ?? null,
    created_at: t.createdAt,
    assigned_to: t.assignedTo,
  };
}
