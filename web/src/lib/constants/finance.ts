export const FINANCE_STATUSES = ["SUBMITTED", "APPROVED", "REJECTED"] as const;
export type FinanceStatus = (typeof FINANCE_STATUSES)[number];

export const REQUEST_PRIORITIES = ["LOW", "NORMAL", "HIGH"] as const;
export type RequestPriority = (typeof REQUEST_PRIORITIES)[number];
