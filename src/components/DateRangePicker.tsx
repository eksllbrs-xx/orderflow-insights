import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { PRESETS, presetOf, rangeError, rangeFromPreset, type DateRange } from '../lib/dateRange'
import { formatRange } from '../lib/format'
import styles from './DateRangePicker.module.css'

type Props = { range: DateRange; today: string; onChange: (range: DateRange) => void }

/** Presets as rows, the custom range below them (FR-8). The chosen range goes into the URL. */
export function DateRangePicker({ range, today, onChange }: Props) {
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState(range.from)
  const [to, setTo] = useState(range.to)
  const [error, setError] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()
  const errorId = useId()
  const selected = presetOf(range, today)

  // Close on Escape (focus back on the button) or on a click outside.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  function toggle() {
    if (!open) {
      // Start the custom fields from the range on screen each time the picker opens.
      setFrom(range.from)
      setTo(range.to)
      setError(null)
    }
    setOpen(!open)
  }

  function choose(next: DateRange) {
    setOpen(false)
    buttonRef.current?.focus()
    if (next.from !== range.from || next.to !== range.to) onChange(next)
  }

  function applyCustom(event: FormEvent) {
    event.preventDefault()
    const problem = rangeError({ from, to }) ?? (to > today ? 'The end date cannot be after today.' : null)
    if (problem) setError(problem)
    else choose({ from, to })
  }

  const label = PRESETS.find((p) => p.id === selected)?.label

  return (
    <div className={styles.root} ref={rootRef}>
      <button ref={buttonRef} type="button" className={styles.button} aria-expanded={open} aria-controls={panelId} onClick={toggle}>
        <span className="visually-hidden">Date range: </span>
        {label && <span className={styles.preset}>{label} · </span>}
        {formatRange(range.from, range.to)}
        <span aria-hidden="true" className={styles.chevron}>
          ▾
        </span>
      </button>

      {open && (
        <div id={panelId} className={styles.panel}>
          <ul className={styles.presets}>
            {PRESETS.map((preset) => (
              <li key={preset.id}>
                <button type="button" aria-pressed={selected === preset.id} onClick={() => choose(rangeFromPreset(preset.id, today))}>
                  <span className={styles.check} aria-hidden="true">
                    {selected === preset.id ? '✓' : ''}
                  </span>
                  {preset.label}
                </button>
              </li>
            ))}
          </ul>
          <form className={styles.custom} onSubmit={applyCustom} noValidate>
            <p className={styles.customTitle}>Custom range</p>
            <div className={styles.fields}>
              <label>
                From
                <input type="date" value={from} max={today} onChange={(e) => setFrom(e.target.value)} aria-describedby={error ? errorId : undefined} />
              </label>
              <label>
                To
                <input type="date" value={to} max={today} onChange={(e) => setTo(e.target.value)} aria-describedby={error ? errorId : undefined} />
              </label>
            </div>
            {error && (
              <p id={errorId} className={styles.error} role="alert">
                {error}
              </p>
            )}
            <button type="submit" className={styles.apply}>
              Apply
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
