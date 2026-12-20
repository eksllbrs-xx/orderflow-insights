import { z } from 'zod'

/** Money arrives as a JSON number with two decimals, in PHP. */
const money = z.number()

export const rangeSchema = z.object({
  from: z.iso.date(),
  to: z.iso.date(),
  days: z.number().int().positive(),
  timeZone: z.string(),
  currency: z.string(),
})

export const salesTotalsSchema = z.object({
  grossSales: money,
  refunds: money,
  netSales: money,
  paidOrders: z.number().int(),
  refundedOrders: z.number().int(),
  averageOrderValue: money.nullable(),
})

export const summarySchema = z.object({
  range: rangeSchema,
  previousRange: rangeSchema,
  current: salesTotalsSchema,
  previous: salesTotalsSchema,
})

export type ReportRange = z.infer<typeof rangeSchema>
export type SalesTotals = z.infer<typeof salesTotalsSchema>
export type Summary = z.infer<typeof summarySchema>
