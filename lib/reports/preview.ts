import Papa from "papaparse";
import { readSheet } from "read-excel-file/node";
import { MAX_PREVIEW_ROWS, type PreviewRow } from "@/lib/reports/types";

type PreviewResult =
  | {
      status: "preview_ready";
      rows: PreviewRow[];
      error: null;
    }
  | {
      status: "preview_failed";
      rows: null;
      error: string;
    }
  | {
      status: "uploaded";
      rows: null;
      error: null;
    };

function normalizeCell(value: unknown) {
  if (value === undefined || value === null) {
    return null;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }

  return String(value);
}

function normalizeRows(rows: unknown[][]): PreviewRow[] {
  return rows
    .slice(0, MAX_PREVIEW_ROWS)
    .map((row) => row.map((cell) => normalizeCell(cell)));
}

export async function extractPreview(
  file: File,
  extension: string
): Promise<PreviewResult> {
  if (extension === ".pdf") {
    return {
      status: "uploaded",
      rows: null,
      error: null
    };
  }

  if (extension === ".xls") {
    return {
      status: "preview_failed",
      rows: null,
      error:
        "Legacy .xls preview needs a hardened parser. The file was uploaded securely, but preview generation was skipped."
    };
  }

  if (extension === ".csv") {
    const text = await file.text();
    const parsed = Papa.parse<string[]>(text, {
      skipEmptyLines: true
    });

    if (parsed.errors.length > 0) {
      return {
        status: "preview_failed",
        rows: null,
        error: parsed.errors[0]?.message ?? "CSV preview could not be generated."
      };
    }

    return {
      status: "preview_ready",
      rows: normalizeRows(parsed.data),
      error: null
    };
  }

  if (extension === ".xlsx") {
    const buffer = Buffer.from(await file.arrayBuffer());
    const rows = await readSheet(buffer);

    return {
      status: "preview_ready",
      rows: normalizeRows(rows),
      error: null
    };
  }

  return {
    status: "preview_failed",
    rows: null,
    error: "Preview is not available for this file type."
  };
}
