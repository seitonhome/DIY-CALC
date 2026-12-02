/**
 * One CSV cell, safe to open in Excel/Sheets: quotes when needed and neutralizes
 * formula injection (a name like =HYPERLINK(...) would run in the admin's
 * spreadsheet, audit M-06). Plain numbers such as -12.5 are left alone.
 */
export function csvCell(value: unknown): string {
  let v = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(v) && !/^[-+]?\d+(\.\d+)?%?$/.test(v)) v = "'" + v;
  return /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export function toCsv(rows: unknown[][]): string {
  return rows.map((r) => r.map(csvCell).join(",")).join("\n");
}
