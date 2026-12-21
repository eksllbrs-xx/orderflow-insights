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

export const salesDaySchema = z.object({
  date: z.iso.date(),
  paidOrders: z.number().int(),
  grossSales: money,
  refunds: money,
  netSales: money,
})

export const salesByDaySchema = z.object({ range: rangeSchema, days: z.array(salesDaySchema) })

export const TOP_PRODUCTS_ORDERS = ['NetSales', 'Units'] as const
export type TopProductsOrder = (typeof TOP_PRODUCTS_ORDERS)[number]

export const topProductsSchema = z.object({
  range: rangeSchema,
  by: z.enum(TOP_PRODUCTS_ORDERS),
  items: z.array(
    z.object({
      productId: z.uuid(),
      sku: z.string(),
      name: z.string(),
      units: z.number().int(),
      netSales: money,
      share: z.number().min(0).max(1).nullable(),
    }),
  ),
})

/** OrderFlow's order statuses, in the order an order moves through them. */
export const ORDER_STATUSES = ['PendingPayment', 'Paid', 'Shipped', 'Delivered', 'Cancelled', 'Expired', 'PaymentFailed', 'Refunded'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const ordersByStatusSchema = z.object({
  range: rangeSchema,
  totalOrders: z.number().int(),
  counts: z.array(z.object({ status: z.enum(ORDER_STATUSES), orders: z.number().int() })),
})

export const lowStockSchema = z.object({
  threshold: z.number().int(),
  timeZone: z.string(),
  items: z.array(
    z.object({
      productId: z.uuid(),
      sku: z.string(),
      name: z.string(),
      category: z.string(),
      stockOnHand: z.number().int(),
      unitsSoldLast30Days: z.number().int(),
    }),
  ),
})

export type SalesDay = z.infer<typeof salesDaySchema>
export type SalesByDay = z.infer<typeof salesByDaySchema>
export type TopProducts = z.infer<typeof topProductsSchema>
export type OrdersByStatus = z.infer<typeof ordersByStatusSchema>
export type LowStock = z.infer<typeof lowStockSchema>

export const DEFAULT_LOW_STOCK_THRESHOLD = 5
export const MAX_LOW_STOCK_THRESHOLD = 10_000
