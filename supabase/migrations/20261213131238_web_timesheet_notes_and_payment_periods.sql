-- Optional web timesheet fields. Existing rows and writes from older clients stay valid.
alter table public.timesheet_entries add column if not exists notes text;
alter table public.worker_payments
  add column if not exists period_start date,
  add column if not exists period_end date;
