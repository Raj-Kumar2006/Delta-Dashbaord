import ExcelJS from 'exceljs';

export interface ExportColumn {
  key: string;
  header: string;
}

const FORMULA_PREFIX_RE = /^[=+\-@|%\t\r\n]/;

/**
 * Neutralizes CSV/Spreadsheet formula injection on string cells (including leading-whitespace variants).
 */
export function sanitizeExportCell(val: unknown): string | number {
  if (val === null || val === undefined) return '';
  if (typeof val === 'number') return Number.isFinite(val) ? val : '';
  // eslint-disable-next-line no-control-regex
  const str = String(val).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  if (FORMULA_PREFIX_RE.test(str) || FORMULA_PREFIX_RE.test(str.trimStart())) {
    return `'${str}`;
  }
  return str;
}

function escapeCsvField(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatExportDate(val: unknown): unknown {
  if (typeof val !== 'string') return val;
  const match = val.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[3]}/${match[2]}/${match[1]}` : val;
}

export function generateSafeCsv(
  rows: ReadonlyArray<object>,
  columns: ExportColumn[]
): string {
  const headerLine = columns.map(c => escapeCsvField(c.header)).join(',');
  const dataLines = rows.map(row => {
    const record = row as Record<string, unknown>;
    return columns
      .map(c => {
        const raw = c.key === 'date' ? formatExportDate(record[c.key]) : record[c.key];
        return escapeCsvField(sanitizeExportCell(raw));
      })
      .join(',');
  });
  // Prefix UTF-8 BOM for proper INR symbol rendering in Excel
  return `\uFEFF${[headerLine, ...dataLines].join('\r\n')}`;
}

export async function generateSafeExcelBuffer(
  sheetName: string,
  rows: ReadonlyArray<object>,
  columns: ExportColumn[]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'DELTA Business Performance Dashboard';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName.slice(0, 31));
  sheet.columns = columns.map(c => ({
    header: c.header,
    key: c.key,
    width: Math.max(14, c.header.length + 4),
  }));

  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };

  for (const row of rows) {
    const record = row as Record<string, unknown>;
    const safeRow: Record<string, string | number> = {};
    for (const col of columns) {
      const raw = col.key === 'date' ? formatExportDate(record[col.key]) : record[col.key];
      safeRow[col.key] = sanitizeExportCell(raw);
    }
    sheet.addRow(safeRow);
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
