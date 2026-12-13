export type JobType =
  | 'Roof Repair'
  | 'Solar Installation'
  | 'New Roof'
  | 'Flat Roof'
  | 'Solar + Battery'
  | 'Guttering'
  | 'Fascias & Soffits'
  | 'Chimney Repair';

export type Stage =
  | 'New Lead'
  | 'Survey Booked'
  | 'Quote Preparing'
  | 'Quote Sent'
  | 'Won'
  | 'Scheduled'
  | 'In Progress'
  | 'Completed'
  | 'Waiting for Payment'
  | 'Paid'
  | 'Lost';

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  completedDate?: string;
  dueDate?: string;
  isTemplate?: boolean;
}

export interface Photo {
  id: string;
  url: string;
  category: 'Before' | 'During' | 'After';
  date: string;
  caption?: string;
}

export interface Note {
  id: string;
  content: string;
  date: string;
  author: string;
}

export interface FileItem {
  id: string;
  name: string;
  type: 'pdf' | 'image' | 'document' | 'spreadsheet' | 'archive';
  size?: string;
  date: string;
  url?: string;
}

export interface Material {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  cost?: number;
  supplier?: string;
  ordered: boolean;
  delivered: boolean;
}

export interface AppUser {
  legacyId?: string;
  id: string;
  name: string;
  username: string;
  passwordHash: string;
  role: 'admin' | 'user' | 'worker' | 'labourer' | 'casual';
  createdAt: string;
  dayRate?: number;
  cisRate?: 20 | 30;
  utrNumber?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankSortCode?: string;
  organisationId?: string;
}

export interface TimesheetEntry {
  id: string;
  userId: string;
  leadId: string;
  date: string; // YYYY-MM-DD
  type: 'full' | 'half' | 'off';
  notes?: string;
  amount: number;
  createdAt: string;
}

export interface PaymentRun {
  id: string;
  userId: string;
  weekStart: string; // YYYY-MM-DD Monday
  status: 'due' | 'submitted' | 'scheduled' | 'paid';
  paidDate?: string;
  notes?: string;
  createdAt: string;
}

export interface WorkerPayment {
  period?: { start: string; end: string };
  id: string;
  userId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  notes?: string;
  createdAt: string;
  monzoTransactionId?: string;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  createdAt: string;
}

export interface GeneralTask {
  id: string;
  title: string;
  completed: boolean;
  completedDate?: string;
  dueDate?: string;
  priority: 'low' | 'medium' | 'high';
  category: string;
  notes?: string;
  createdAt: string;
  assignedTo: string[]; // empty = visible to everyone
}

export interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  jobType: JobType;
  stage: Stage;
  jobRef: string;
  createdAt: string;
  updatedAt: string;
  surveyDate?: string;
  surveyTime?: string;
  startDate?: string;
  endDate?: string;
  completedDate?: string;
  paidDate?: string;
  value: number;
  deposit: number;
  depositPaid: boolean;
  balance: number;
  progress: number;
  source: string;
  assignedTo: string;
  wonDate?: string;
  myBuilderUrl?: string;
  reviewRequestSent?: boolean;
  lat?: number;
  lng?: number;
  tasks: Task[];
  photos: Photo[];
  notes: Note[];
  files: FileItem[];
  materials: Material[];
}
