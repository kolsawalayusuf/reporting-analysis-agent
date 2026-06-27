export const REPORT_TYPES = [
  "Auto Detect",
  "POS Sales Report",
  "Category Performance Report",
  "Item Sales Report",
  "Food Aggregator Report",
  "Other"
] as const;

export type ReportType = (typeof REPORT_TYPES)[number];

export type ProcessingStatus = "uploaded" | "preview_ready" | "preview_failed";

export type PreviewCell = string | number | boolean | null;
export type PreviewRow = PreviewCell[];

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_PREVIEW_ROWS = 20;
export const PRIVATE_REPORT_BUCKET = "private-report-uploads";

export const ACCEPTED_EXTENSIONS = [".xlsx", ".xls", ".csv", ".pdf"] as const;

export const ACCEPTED_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "application/csv",
  "text/plain"
]);
