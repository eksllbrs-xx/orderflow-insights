import { describe, expect, it } from 'vitest'
import { toCsv, type CsvColumn } from './csv'

type Row = { name: string; units: number; share: number | null }
const columns: CsvColumn<Row>[] = [
  { header: 'Product', value: (r) => r.name },
  { header: 'Units', value: (r) => r.units },
  { header: 'Share', value: (r) => r.share },
]

describe('toCsv', () => {
  it('writes a header and one CRLF-terminated line per row, numbers unformatted', () => {
    expect(toCsv([{ name: 'Laptop backpack', units: 31, share: 0.1765 }], columns)).toBe('Product,Units,Share\r\nLaptop backpack,31,0.1765\r\n')
  })

  it('quotes commas, quotes and line breaks, and leaves empty cells for null', () => {
    expect(toCsv([{ name: 'Gel pen set, 5 "colours"\nblue', units: 0, share: null }], columns)).toBe(
      'Product,Units,Share\r\n"Gel pen set, 5 ""colours""\nblue",0,\r\n',
    )
  })

  it('stops spreadsheet formulas in text cells from running', () => {
    expect(toCsv([{ name: '=HYPERLINK("http://evil.example")', units: 1, share: null }], columns)).toBe(
      'Product,Units,Share\r\n"\'=HYPERLINK(""http://evil.example"")",1,\r\n',
    )
    expect(toCsv([{ name: '-10% sale', units: 1, share: null }], columns).split('\r\n')[1]).toBe("'-10% sale,1,")
  })
})
