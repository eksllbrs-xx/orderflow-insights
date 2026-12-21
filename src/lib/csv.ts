/** CSV for spreadsheet users (RFC 4180), safe to open in Excel. Pure; the download itself is in downloadCsv. */

export type CsvColumn<T> = { header: string; value: (row: T) => string | number | null }

export function toCsv<T>(rows: readonly T[], columns: readonly CsvColumn<T>[]): string {
  const lines = [columns.map((c) => cell(c.header)), ...rows.map((row) => columns.map((c) => cell(c.value(row))))]
  // CRLF line ends, as RFC 4180 and Excel expect.
  return lines.map((line) => line.join(',')).join('\r\n') + '\r\n'
}

function cell(value: string | number | null): string {
  if (value === null) return ''
  if (typeof value === 'number') return String(value)
  // A text cell starting with = + - @ (or a tab/CR) is run as a formula by spreadsheets ("CSV injection").
  // Product names come from the shop's data, so neutralise them with a leading apostrophe.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}

export function downloadCsv(filename: string, csv: string): void {
  // The byte-order mark makes Excel read the file as UTF-8 (₱, accented names).
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
