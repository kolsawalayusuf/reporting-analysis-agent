import { strFromU8, unzipSync } from "fflate";
import Papa from "papaparse";
import readXlsxFile from "read-excel-file/node";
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

function normalizeHeaderCell(value: unknown) {
  return String(value ?? "").trim();
}

function isBlankCell(value: unknown) {
  return String(value ?? "").trim() === "";
}

function normalizeRows(rows: unknown[][]): PreviewRow[] {
  return rows
    .slice(0, MAX_PREVIEW_ROWS)
    .map((row) => row.map((cell) => normalizeCell(cell)));
}

function decodeXmlValue(value: string) {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", "\"")
    .replaceAll("&apos;", "'");
}

function getXmlAttribute(xml: string, name: string) {
  const escapedName = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = xml.match(new RegExp(`${escapedName}=(["'])(.*?)\\1`));
  return match ? decodeXmlValue(match[2] ?? "") : null;
}

function normalizeZipPath(path: string) {
  const parts: string[] = [];

  for (const part of path.split("/")) {
    if (!part || part === ".") {
      continue;
    }

    if (part === "..") {
      parts.pop();
      continue;
    }

    parts.push(part);
  }

  return parts.join("/");
}

function resolveWorkbookTarget(target: string) {
  if (target.startsWith("/")) {
    return normalizeZipPath(target.slice(1));
  }

  return normalizeZipPath(`xl/${target}`);
}

function parseSharedStrings(xml: string | null) {
  if (!xml) {
    return [];
  }

  return Array.from(xml.matchAll(/<(?:\w+:)?si\b[\s\S]*?<\/(?:\w+:)?si>/g)).map(
    ([item]) => {
      const textValues = Array.from(
        item.matchAll(/<(?:\w+:)?t\b[^>]*>([\s\S]*?)<\/(?:\w+:)?t>/g)
      ).map(([, text]) => decodeXmlValue(text ?? ""));

      return textValues.join("");
    }
  );
}

function columnNameToIndex(columnName: string) {
  return columnName.split("").reduce((index, letter) => {
    return index * 26 + letter.charCodeAt(0) - 64;
  }, 0) - 1;
}

function parseCellValue(cellXml: string, sharedStrings: string[]) {
  const type = getXmlAttribute(cellXml, "t");
  const inlineText = cellXml.match(
    /<(?:\w+:)?is\b[\s\S]*?<(?:\w+:)?t\b[^>]*>([\s\S]*?)<\/(?:\w+:)?t>[\s\S]*?<\/(?:\w+:)?is>/
  );
  const rawValue = cellXml.match(/<(?:\w+:)?v\b[^>]*>([\s\S]*?)<\/(?:\w+:)?v>/)?.[1];

  if (type === "inlineStr") {
    return decodeXmlValue(inlineText?.[1] ?? "");
  }

  if (rawValue === undefined) {
    return null;
  }

  const value = decodeXmlValue(rawValue);

  if (type === "s") {
    return sharedStrings[Number(value)] ?? "";
  }

  if (type === "b") {
    return value === "1";
  }

  if (type === "str" || type === "e") {
    return value;
  }

  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : value;
}

function parseSheetXml(xml: string, sharedStrings: string[]) {
  return Array.from(
    xml.matchAll(/<(?:\w+:)?row\b[^>]*>[\s\S]*?<\/(?:\w+:)?row>/g)
  ).map(([rowXml]) => {
    const row: unknown[] = [];
    let nextColumnIndex = 0;

    for (const [cellXml] of Array.from(
      rowXml.matchAll(/<(?:\w+:)?c\b[^>]*>[\s\S]*?<\/(?:\w+:)?c>/g)
    )) {
      const cellReference = getXmlAttribute(cellXml, "r");
      const columnName = cellReference?.match(/^[A-Z]+/)?.[0];
      const columnIndex = columnName ? columnNameToIndex(columnName) : nextColumnIndex;

      row[columnIndex] = parseCellValue(cellXml, sharedStrings);
      nextColumnIndex = columnIndex + 1;
    }

    return row;
  });
}

function getWorkbookSheetPaths(files: Record<string, Uint8Array>) {
  const workbookXml = files["xl/workbook.xml"]
    ? strFromU8(files["xl/workbook.xml"])
    : null;
  const workbookRelsXml = files["xl/_rels/workbook.xml.rels"]
    ? strFromU8(files["xl/_rels/workbook.xml.rels"])
    : null;

  if (!workbookXml || !workbookRelsXml) {
    return Object.keys(files)
      .filter((path) => /^xl\/worksheets\/sheet\d+\.xml$/.test(path))
      .sort((left, right) => left.localeCompare(right, undefined, { numeric: true }));
  }

  const relationships = new Map<string, string>();

  for (const [relationshipXml] of Array.from(
    workbookRelsXml.matchAll(/<(?:\w+:)?Relationship\b[^>]*\/>/g)
  )) {
    const id = getXmlAttribute(relationshipXml, "Id");
    const target = getXmlAttribute(relationshipXml, "Target");

    if (id && target) {
      relationships.set(id, resolveWorkbookTarget(target));
    }
  }

  return Array.from(workbookXml.matchAll(/<(?:\w+:)?sheet\b[^>]*\/>/g))
    .map(([sheetXml]) => {
      const relationshipId = getXmlAttribute(sheetXml, "r:id");
      return relationshipId ? relationships.get(relationshipId) : null;
    })
    .filter((path): path is string => Boolean(path && files[path]));
}

function extractXlsxPreviewFromZip(buffer: Buffer): PreviewRow[] | null {
  const files = unzipSync(new Uint8Array(buffer));
  const sharedStringsXml = files["xl/sharedStrings.xml"]
    ? strFromU8(files["xl/sharedStrings.xml"])
    : null;
  const sharedStrings = parseSharedStrings(sharedStringsXml);

  for (const sheetPath of getWorkbookSheetPaths(files)) {
    const sheetXml = strFromU8(files[sheetPath]);
    const previewRows = buildTabularPreview(parseSheetXml(sheetXml, sharedStrings));

    if (previewRows) {
      return previewRows;
    }
  }

  return null;
}

function findHeaderRowIndex(rows: unknown[][]) {
  return rows.slice(0, 20).findIndex((row) => {
    return row.filter((cell) => !isBlankCell(cell)).length >= 2;
  });
}

function getColumnIndexesToKeep(headerRow: unknown[], dataRows: unknown[][]) {
  const maxColumnCount = Math.max(headerRow.length, ...dataRows.map((row) => row.length));
  const indexes: number[] = [];

  for (let index = 0; index < maxColumnCount; index += 1) {
    const header = normalizeHeaderCell(headerRow[index]);
    const hasData = dataRows.some((row) => !isBlankCell(row[index]));

    if (header !== "" || hasData) {
      indexes.push(index);
    }
  }

  return indexes;
}

function buildTabularPreview(rows: unknown[][]): PreviewRow[] | null {
  const headerRowIndex = findHeaderRowIndex(rows);

  if (headerRowIndex === -1) {
    return null;
  }

  const headerRow = rows[headerRowIndex] ?? [];
  const dataRows = rows.slice(headerRowIndex + 1).filter((row) => {
    return row.some((cell) => !isBlankCell(cell));
  });

  if (dataRows.length === 0) {
    return null;
  }

  const columnIndexes = getColumnIndexesToKeep(headerRow, dataRows);

  if (columnIndexes.length < 2) {
    return null;
  }

  const normalizedHeader = columnIndexes.map((index) => normalizeHeaderCell(headerRow[index]));
  const normalizedRows = dataRows.slice(0, Math.max(MAX_PREVIEW_ROWS - 1, 0)).map((row) => {
    return columnIndexes.map((index) => normalizeCell(row[index]));
  });

  return [normalizedHeader, ...normalizedRows];
}

async function extractXlsxPreview(buffer: Buffer): Promise<PreviewResult> {
  let previewRows: PreviewRow[] | null = null;

  try {
    const sheets = await readXlsxFile(buffer);

    for (const sheet of sheets) {
      previewRows = buildTabularPreview(sheet.data as unknown[][]);

      if (previewRows) {
        return {
          status: "preview_ready",
          rows: previewRows,
          error: null
        };
      }
    }
  } catch {
    previewRows = null;
  }

  try {
    previewRows = extractXlsxPreviewFromZip(buffer);
  } catch {
    previewRows = null;
  }

  if (previewRows) {
    return {
      status: "preview_ready",
      rows: previewRows,
      error: null
    };
  }

  return {
    status: "preview_failed",
    rows: null,
    error: "No usable tabular data was found in this Excel file."
  };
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
    return extractXlsxPreview(buffer);
  }

  return {
    status: "preview_failed",
    rows: null,
    error: "Preview is not available for this file type."
  };
}
