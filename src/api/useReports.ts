import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { z } from 'zod'
import { useAuth } from '../auth/useAuth'
import type { DateRange } from '../lib/dateRange'
import { apiRequest } from './client'
import {
  lowStockSchema,
  ordersByStatusSchema,
  salesByDaySchema,
  summarySchema,
  topProductsSchema,
  type TopProductsOrder,
} from './reports'

/**
 * One hook per report. Each panel owns its query, so it loads, fails and retries on its own (FR-12).
 * `keepPreviousData` keeps the last figures on screen (dimmed) while a new range loads, instead of
 * flashing skeletons on every change.
 */
function useReport<S extends z.ZodType>(key: readonly unknown[], path: `/api/${string}`, schema: S) {
  const { withToken } = useAuth()
  return useQuery({
    queryKey: ['report', ...key],
    queryFn: ({ signal }) => withToken((token) => apiRequest(path, schema, { token, signal })),
    placeholderData: keepPreviousData,
  })
}

const rangeQuery = ({ from, to }: DateRange) => `from=${from}&to=${to}`

export const useSummary = (range: DateRange) =>
  useReport(['summary', range.from, range.to], `/api/admin/reports/summary?${rangeQuery(range)}`, summarySchema)

export const useSalesByDay = (range: DateRange) =>
  useReport(['sales-by-day', range.from, range.to], `/api/admin/reports/sales-by-day?${rangeQuery(range)}`, salesByDaySchema)

export const useTopProducts = (range: DateRange, by: TopProductsOrder) =>
  useReport(['top-products', range.from, range.to, by], `/api/admin/reports/top-products?${rangeQuery(range)}&by=${by}&limit=10`, topProductsSchema)

export const useOrdersByStatus = (range: DateRange) =>
  useReport(['orders-by-status', range.from, range.to], `/api/admin/reports/orders-by-status?${rangeQuery(range)}`, ordersByStatusSchema)

export const useLowStock = (threshold: number) =>
  useReport(['low-stock', threshold], `/api/admin/reports/low-stock?threshold=${threshold}`, lowStockSchema)
