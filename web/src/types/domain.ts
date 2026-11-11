import type { HerdKind, ScheduleBucket } from "@/lib/constants/worker";

/** Shapes returned by the Cloudflare Worker JSON API (mirrors src/server/*). */

export type WorkerTask = {
  id: string;
  templateId: string;
  name: string;
  instructions: string | null;
  categoryName: string;
  status: string;
  dueStartAt: string;
  dueEndAt: string;
  graceUntilAt: string;
  proofType: string;
  proofMinSeconds: number;
  proofMaxSeconds: number;
  quantityRequired: boolean;
  quantityUnit: string | null;
  locationName: string | null;
  scheduleType: string;
  intervalDays: number | null;
  bucket: ScheduleBucket;
  beforeProofId: string | null;
  afterProofId: string | null;
  primaryProofId: string | null;
  note: string | null;
};

export type WorkerCatalogItem = {
  templateId: string;
  taskId: string | null;
  name: string;
  categoryName: string;
  locationName: string | null;
  timeLabel: string | null;
  bucket: ScheduleBucket;
  done: boolean;
};

export type HerdCow = {
  id: string;
  name: string;
  tag: string | null;
  internalCode: string;
  breed: string | null;
  shed: string | null;
  kind: HerdKind;
  gender: string;
  status: string;
};

export type CowProfile = {
  cow: HerdCow & { dateOfBirth: string | null; notes: string | null };
  todayLitres: number;
  averageLitres: number;
  series: { dateKey: string; day: number; litres: number }[];
  lastCheckup: string | null;
  records: {
    id: string;
    kind: string;
    status: string;
    note: string | null;
    recordedAt: string;
    photoKey: string | null;
  }[];
};

export type ProblemRow = {
  id: string;
  type: string;
  status: string;
  locationText: string | null;
  note: string | null;
  cowId: string | null;
  cowName: string | null;
  photoKey: string | null;
  createdAt: string;
  reporterId: string;
  reporterName: string;
};

export type OwnerStory = {
  proofId: string;
  taskId: string;
  taskName: string;
  categoryName: string;
  workerName: string;
  phase: string;
  at: string;
  durationSeconds: number | null;
};

export type OwnerActivity = {
  id: string;
  at: string;
  title: string;
  subtitle: string;
  href: string;
  kind: "task" | "problem" | "milk";
};

export type OwnerDashboard = {
  greetingKey: string;
  dateLabel: string;
  farmName: string;
  displayName: string;
  milkRate: number;
  litres: number;
  income: number;
  expenses: number;
  balance: number;
  done: number;
  total: number;
  pending: number;
  overdue: number;
  workersAssigned: number;
  photosToday: number;
  openProblems: number;
  medicalCare: number;
  herd: { total: number; milking: number; calves: number };
  fodder: { id: string; name: string; quantity: number; unit: string; daysLeft: number }[];
  ledgerOutstanding: number;
  stories: OwnerStory[];
  activity: OwnerActivity[];
  attention: { id: string; title: string; subtitle: string; href: string }[];
  milkByCow: { cowId: string; name: string; litres: number }[];
};

export type LedgerBuyer = {
  id: string;
  name: string;
  sold: number;
  received: number;
  balance: number;
};

export type FarmOpsTask = {
  id: string;
  name: string;
  instructions: string | null;
  categoryName: string;
  status: string;
  dueStartAt: string;
  dueEndAt: string;
  graceUntilAt: string;
  proofType: string;
  assignees: { userId: string; displayName: string; employeeCode: string | null }[];
  proofId: string | null;
};
