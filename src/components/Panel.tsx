import type { UseQueryResult } from '@tanstack/react-query'
import { useId, type ReactNode } from 'react'
import { errorText } from './errorText'
import styles from './Panel.module.css'

type PanelProps<T> = {
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
  query: UseQueryResult<T>
  /** Shown instead of `children` when the data has nothing to show. */
  isEmpty?: (data: T) => boolean
  empty?: ReactNode
  skeleton?: ReactNode
  className?: string
  children: (data: T) => ReactNode
}

/**
 * A dashboard card that handles its own loading, empty and error states (FR-12), so one failing
 * report never blanks the page. While a new range loads, the previous figures stay, dimmed.
 */
export function Panel<T>({ title, subtitle, actions, query, isEmpty, empty, skeleton, className, children }: PanelProps<T>) {
  const headingId = useId()
  const refreshing = query.isFetching && query.isPlaceholderData

  return (
    <section className={`${styles.panel} ${className ?? ''}`} aria-labelledby={headingId} aria-busy={query.isFetching}>
      <header className={styles.header}>
        <div>
          <h2 id={headingId} className={styles.title}>
            {title}
          </h2>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </header>

      {query.isPending && (skeleton ?? <Skeleton lines={4} />)}

      {query.isError && (
        <div className={styles.error} role="alert">
          <p>{errorText(query.error)}</p>
          <button type="button" onClick={() => void query.refetch()}>
            Try again
          </button>
        </div>
      )}

      {query.isSuccess && (
        <div className={refreshing ? styles.refreshing : undefined}>
          {isEmpty?.(query.data) ? <p className={styles.empty}>{empty}</p> : children(query.data)}
        </div>
      )}
    </section>
  )
}

export function Skeleton({ lines = 3, height }: { lines?: number; height?: string }) {
  return (
    <div className={styles.skeleton} aria-hidden="true">
      {height ? <div className={styles.skeletonBlock} style={{ height }} /> : Array.from({ length: lines }, (_, i) => <div key={i} className={styles.skeletonLine} />)}
      <span className="visually-hidden">Loading…</span>
    </div>
  )
}
