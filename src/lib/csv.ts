// Quote every cell and stop spreadsheet apps treating text as a formula.
export const csvCell = (v: unknown) => `"${String(v ?? "").replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
export const toCsv = (rows: unknown[][]) => rows.map(r => r.map(csvCell).join(",")).join("\r\n");
export function downloadCsv(name: string, rows: unknown[][]) {
  const url = URL.createObjectURL(new Blob([toCsv(rows)], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
