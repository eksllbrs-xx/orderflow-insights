import type { ReactNode } from 'react'
import table from './Table.module.css'

/**
 * A box that scrolls when its table is wider (or taller) than the screen. It takes keyboard focus and has a
 * name, so someone without a mouse can reach it and scroll it with the arrow keys (WCAG 2.1.1).
 */
export function ScrollArea({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={`${table.wrap} ${className ?? ''}`} tabIndex={0} role="region" aria-label={label}>
      {children}
    </div>
  )
}
