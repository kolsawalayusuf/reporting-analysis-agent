import type { PreviewCell, PreviewRow } from "@/lib/reports/types";

export type FieldProfile = {
  name: string;
  index: number;
  nonEmptyCount: number;
  numericCount: number;
  dateCount: number;
  textCount: number;
  uniqueCount: number;
  sampleValues: string[];
  kind: "numeric" | "date" | "dimension" | "mixed" | "empty";
  sum?: number;
  average?: number;
  min?: number;
  max?: number;
};

export type DatasetProfile = {
  columns: string[];
  rowCount: number;
  fields: FieldProfile[];
  numericFields: FieldProfile[];
  dimensions: FieldProfile[];
  dateFields: FieldProfile[];
  dataRows: PreviewRow[];
};

export type ExecutiveSummary = {
  availableColumns: string[];
  rowCount: number;
  topNumericFields: Array<{
    name: string;
    sum: number;
    average: number;
    min: number;
    max: number;
    observedValues: number;
  }>;
  detectedDimensions: string[];
  possibleAnalysis: string[];
  unsupportedAnalysis: string[];
  dataNote: string;
};

export type DashboardSpec = {
  numericSummaries: Array<{
    field: string;
    sum: number;
    average: number;
    min: number;
    max: number;
  }>;
  supportedCharts: Array<
    | {
        type: "bar";
        title: string;
        dimension: string;
        measure: string;
        rows: Array<{
          label: string;
          value: number;
        }>;
      }
    | {
        type: "trend";
        title: string;
        dateField: string;
        measure: string;
        rows: Array<{
          label: string;
          value: number;
        }>;
      }
  >;
  unsupportedCharts: string[];
};

const ADDITION_WORDS = ["total", "sum", "revenue", "sales", "amount", "quantity", "qty"];
const AVERAGE_WORDS = ["average", "avg", "mean"];
const TOP_WORDS = ["top", "highest", "best", "largest"];
const COUNT_WORDS = ["count", "rows", "records", "how many"];

function cellToString(cell: PreviewCell) {
  if (cell === null || cell === undefined) {
    return "";
  }

  return String(cell).trim();
}

function toNumber(cell: PreviewCell) {
  if (typeof cell === "number" && Number.isFinite(cell)) {
    return cell;
  }

  if (typeof cell !== "string") {
    return null;
  }

  const normalized = cell.replace(/[$,%\s,]/g, "");
  if (!normalized) {
    return null;
  }

  const value = Number(normalized);
  return Number.isFinite(value) ? value : null;
}

function looksLikeDate(cell: PreviewCell) {
  const value = cellToString(cell);
  if (!value || toNumber(value) !== null) {
    return false;
  }

  const parsed = Date.parse(value);
  return Number.isFinite(parsed);
}

function makeColumnName(cell: PreviewCell, index: number) {
  const value = cellToString(cell);
  return value || `Column ${index + 1}`;
}

function uniqueColumnNames(columns: string[]) {
  const seen = new Map<string, number>();

  return columns.map((column, index) => {
    const base = column || `Column ${index + 1}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base} ${count + 1}`;
  });
}

export function buildDatasetProfile(previewRows: PreviewRow[] | null): DatasetProfile | null {
  if (!previewRows || previewRows.length < 2) {
    return null;
  }

  const columns = uniqueColumnNames(previewRows[0].map(makeColumnName));
  const dataRows = previewRows.slice(1);
  const fields = columns.map((name, index) => {
    const values = dataRows.map((row) => row[index] ?? null);
    const nonEmptyValues = values.filter((value) => cellToString(value) !== "");
    const numericValues = nonEmptyValues
      .map((value) => toNumber(value))
      .filter((value): value is number => value !== null);
    const dateValues = nonEmptyValues.filter(looksLikeDate);
    const textValues = nonEmptyValues.filter((value) => {
      return toNumber(value) === null && !looksLikeDate(value);
    });
    const uniqueValues = new Set(nonEmptyValues.map(cellToString));
    const sampleValues = Array.from(uniqueValues).slice(0, 5);

    let kind: FieldProfile["kind"] = "empty";

    if (nonEmptyValues.length > 0 && numericValues.length / nonEmptyValues.length >= 0.75) {
      kind = "numeric";
    } else if (nonEmptyValues.length > 0 && dateValues.length / nonEmptyValues.length >= 0.75) {
      kind = "date";
    } else if (nonEmptyValues.length > 0 && textValues.length / nonEmptyValues.length >= 0.5) {
      kind = "dimension";
    } else if (nonEmptyValues.length > 0) {
      kind = "mixed";
    }

    const sum = numericValues.reduce((total, value) => total + value, 0);

    return {
      name,
      index,
      nonEmptyCount: nonEmptyValues.length,
      numericCount: numericValues.length,
      dateCount: dateValues.length,
      textCount: textValues.length,
      uniqueCount: uniqueValues.size,
      sampleValues,
      kind,
      sum: numericValues.length ? sum : undefined,
      average: numericValues.length ? sum / numericValues.length : undefined,
      min: numericValues.length ? Math.min(...numericValues) : undefined,
      max: numericValues.length ? Math.max(...numericValues) : undefined
    };
  });

  return {
    columns,
    rowCount: dataRows.length,
    fields,
    numericFields: fields.filter((field) => field.kind === "numeric"),
    dimensions: fields.filter((field) => field.kind === "dimension"),
    dateFields: fields.filter((field) => field.kind === "date"),
    dataRows
  };
}

export function buildExecutiveSummary(profile: DatasetProfile): ExecutiveSummary {
  const possibleAnalysis = [
    profile.numericFields.length > 0 ? "Numeric summaries such as totals, averages, minimums, and maximums." : null,
    profile.dimensions.length > 0 ? "Segmentation by detected categorical dimensions." : null,
    profile.numericFields.length > 0 && profile.dimensions.length > 0
      ? "Top category or product-style comparisons when a dimension is paired with a numeric field."
      : null,
    profile.numericFields.length > 0 && profile.dateFields.length > 0
      ? "Basic time-based trend views using detected date fields."
      : null
  ].filter((item): item is string => Boolean(item));

  const unsupportedAnalysis = [
    profile.dateFields.length === 0 ? "Trend analysis requires a date or time field." : null,
    profile.numericFields.length === 0 ? "Numeric KPI analysis requires at least one numeric field." : null,
    profile.dimensions.length === 0 ? "Category, product, branch, or channel ranking requires a categorical field." : null,
    "Full-file analysis requires processing more than the stored preview rows."
  ].filter((item): item is string => Boolean(item));

  return {
    availableColumns: profile.columns,
    rowCount: profile.rowCount,
    topNumericFields: profile.numericFields.slice(0, 6).map((field) => ({
      name: field.name,
      sum: field.sum ?? 0,
      average: field.average ?? 0,
      min: field.min ?? 0,
      max: field.max ?? 0,
      observedValues: field.numericCount
    })),
    detectedDimensions: profile.dimensions.map((field) => field.name),
    possibleAnalysis,
    unsupportedAnalysis,
    dataNote: "Analysis is based only on stored preview rows from the uploaded report."
  };
}

function findFieldByQuestion(fields: FieldProfile[], question: string) {
  const normalized = question.toLowerCase();
  return fields.find((field) => normalized.includes(field.name.toLowerCase()));
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 2
  }).format(value);
}

export function answerReportQuestion(profile: DatasetProfile, question: string) {
  const normalized = question.trim().toLowerCase();

  if (!normalized) {
    return "Ask a specific question about the columns or preview rows.";
  }

  if (COUNT_WORDS.some((word) => normalized.includes(word))) {
    return `The preview dataset contains ${profile.rowCount} data rows.`;
  }

  if (normalized.includes("column") || normalized.includes("field")) {
    return `Available columns: ${profile.columns.join(", ")}.`;
  }

  const numericField = findFieldByQuestion(profile.numericFields, normalized);

  if (numericField && ADDITION_WORDS.some((word) => normalized.includes(word))) {
    return `${numericField.name} total across preview rows is ${formatNumber(numericField.sum ?? 0)}.`;
  }

  if (numericField && AVERAGE_WORDS.some((word) => normalized.includes(word))) {
    return `${numericField.name} average across preview rows is ${formatNumber(numericField.average ?? 0)}.`;
  }

  const dimension = findFieldByQuestion(profile.dimensions, normalized) ?? profile.dimensions[0];
  const measure = numericField ?? profile.numericFields[0];

  if (dimension && measure && TOP_WORDS.some((word) => normalized.includes(word))) {
    const topRows = groupByDimension(profile, dimension, measure).slice(0, 5);

    if (topRows.length === 0) {
      return "Requires additional data";
    }

    return `Top ${dimension.name} by ${measure.name}: ${topRows
      .map((row) => `${row.label} (${formatNumber(row.value)})`)
      .join(", ")}.`;
  }

  return "Requires additional data";
}

export function groupByDimension(profile: DatasetProfile, dimension: FieldProfile, measure: FieldProfile) {
  const grouped = new Map<string, number>();

  for (const row of profile.dataRows) {
    const label = cellToString(row[dimension.index]) || "Unspecified";
    const value = toNumber(row[measure.index]);

    if (value !== null) {
      grouped.set(label, (grouped.get(label) ?? 0) + value);
    }
  }

  return Array.from(grouped.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);
}

export function groupByDate(profile: DatasetProfile, dateField: FieldProfile, measure: FieldProfile) {
  const grouped = new Map<string, number>();

  for (const row of profile.dataRows) {
    const rawDate = cellToString(row[dateField.index]);
    const value = toNumber(row[measure.index]);

    if (!rawDate || value === null) {
      continue;
    }

    const parsed = new Date(rawDate);
    const label = Number.isFinite(parsed.getTime()) ? parsed.toISOString().slice(0, 10) : rawDate;
    grouped.set(label, (grouped.get(label) ?? 0) + value);
  }

  return Array.from(grouped.entries())
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export function buildDashboardSpec(profile: DatasetProfile): DashboardSpec {
  const numericSummaries = profile.numericFields.slice(0, 6).map((field) => ({
    field: field.name,
    sum: field.sum ?? 0,
    average: field.average ?? 0,
    min: field.min ?? 0,
    max: field.max ?? 0
  }));

  const supportedCharts: DashboardSpec["supportedCharts"] = [];
  const firstMeasure = profile.numericFields[0];
  const firstDimension = profile.dimensions[0];
  const firstDate = profile.dateFields[0];

  if (firstDimension && firstMeasure) {
    supportedCharts.push({
      type: "bar",
      title: `Top ${firstDimension.name} by ${firstMeasure.name}`,
      dimension: firstDimension.name,
      measure: firstMeasure.name,
      rows: groupByDimension(profile, firstDimension, firstMeasure)
    });
  }

  if (firstDate && firstMeasure) {
    supportedCharts.push({
      type: "trend",
      title: `${firstMeasure.name} by ${firstDate.name}`,
      dateField: firstDate.name,
      measure: firstMeasure.name,
      rows: groupByDate(profile, firstDate, firstMeasure)
    });
  }

  const unsupportedCharts = [
    !firstMeasure ? "Numeric summary charts require a numeric field." : null,
    !firstDimension ? "Top category/product charts require a categorical field." : null,
    !firstDate ? "Trend charts require a date or time field." : null
  ].filter((item): item is string => Boolean(item));

  return {
    numericSummaries,
    supportedCharts,
    unsupportedCharts
  };
}
