import ExcelJS from "exceljs";
import type { ColumnTypeValue } from "@/lib/definitions";

export type InferredColumn = { name: string; type: ColumnTypeValue };
export type ImportPreview = {
  sheetNames: string[];
  chosenSheet: string;
  headerRowIndex: number;
  columns: InferredColumn[];
  sampleRows: string[][];
};

const SAMPLE_ROWS = 50;
const CURRENCY_FORMAT_RE = /[$€]|#,##0/;
const BOOLEAN_RE = /^(true|false|si|sí|no)$/i;

function cellDisplayValue(cell: ExcelJS.Cell): string {
  const v = cell.value;
  if (v === null || v === undefined) return "";
  if (v instanceof Date) return v.toISOString().slice(0, 10);
  if (typeof v === "object" && "result" in v) return String((v as { result: unknown }).result ?? "");
  if (typeof v === "object" && "text" in v) return String((v as { text: unknown }).text ?? "");
  return String(v);
}

function inferCellType(cell: ExcelJS.Cell): ColumnTypeValue {
  const v = cell.value;
  if (v === null || v === undefined || v === "") return "TEXT";
  if (v instanceof Date) return "DATE";
  if (typeof v === "number") {
    return CURRENCY_FORMAT_RE.test(cell.numFmt ?? "") ? "CURRENCY" : "NUMBER";
  }
  if (typeof v === "boolean") return "BOOLEAN";
  if (typeof v === "string" && BOOLEAN_RE.test(v.trim())) return "BOOLEAN";
  return "TEXT";
}

function majorityType(votes: ColumnTypeValue[]): ColumnTypeValue {
  if (votes.length === 0) return "TEXT";
  const counts = new Map<ColumnTypeValue, number>();
  for (const v of votes) counts.set(v, (counts.get(v) ?? 0) + 1);
  let best: ColumnTypeValue = "TEXT";
  let bestCount = 0;
  for (const [type, count] of counts) {
    if (count > bestCount) {
      best = type;
      bestCount = count;
    }
  }
  return bestCount / votes.length > 0.8 ? best : "TEXT";
}

export async function parseWorkbookPreview(
  buffer: Buffer,
  sheetName?: string,
  headerRowIndex = 1
): Promise<ImportPreview> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);

  const sheetNames = workbook.worksheets.map((ws) => ws.name);
  const chosenSheet = sheetName && sheetNames.includes(sheetName) ? sheetName : sheetNames[0];
  const worksheet = workbook.getWorksheet(chosenSheet);
  if (!worksheet) throw new Error(`No se encontró la hoja "${chosenSheet}".`);

  const headerRow = worksheet.getRow(headerRowIndex);
  const columnCount = worksheet.columnCount;

  const headers: string[] = [];
  for (let c = 1; c <= columnCount; c++) {
    const value = headerRow.getCell(c).value;
    headers.push(value ? String(value).trim() : `Columna ${c}`);
  }

  const votesPerColumn: ColumnTypeValue[][] = headers.map(() => []);
  const sampleRows: string[][] = [];
  const lastDataRow = Math.min(worksheet.rowCount, headerRowIndex + SAMPLE_ROWS);

  for (let r = headerRowIndex + 1; r <= lastDataRow; r++) {
    const row = worksheet.getRow(r);
    const rowValues: string[] = [];
    for (let c = 1; c <= columnCount; c++) {
      const cell = row.getCell(c);
      votesPerColumn[c - 1].push(inferCellType(cell));
      rowValues.push(cellDisplayValue(cell));
    }
    if (sampleRows.length < 5) sampleRows.push(rowValues);
  }

  const columns: InferredColumn[] = headers.map((name, i) => ({
    name,
    type: majorityType(votesPerColumn[i]),
  }));

  return { sheetNames, chosenSheet, headerRowIndex, columns, sampleRows };
}

export async function buildRowsFromSheet(
  buffer: Buffer,
  sheetName: string,
  headerRowIndex: number,
  columns: InferredColumn[]
): Promise<Record<string, unknown>[]> {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer as unknown as Parameters<typeof workbook.xlsx.load>[0]);

  const worksheet = workbook.getWorksheet(sheetName);
  if (!worksheet) throw new Error(`No se encontró la hoja "${sheetName}".`);

  const rows: Record<string, unknown>[] = [];
  for (let r = headerRowIndex + 1; r <= worksheet.rowCount; r++) {
    const row = worksheet.getRow(r);
    const record: Record<string, unknown> = {};
    let isEmpty = true;
    for (let c = 0; c < columns.length; c++) {
      const cell = row.getCell(c + 1);
      const value = cell.value;
      if (value !== null && value !== undefined && value !== "") isEmpty = false;
      record[columns[c].name] = cellDisplayValue(cell);
    }
    if (!isEmpty) rows.push(record);
  }

  return rows;
}
