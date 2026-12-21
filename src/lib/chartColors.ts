import { useSyncExternalStore } from 'react'

/**
 * Chart colours. SVG attributes cannot read CSS variables, so the chart gets plain hex values for the
 * current colour scheme. Series 1 and 2 are the first two slots of a categorical palette validated for
 * colour-vision deficiency on both surfaces (blue/orange: ΔE ≥ 26 under protan, deutan and tritan
 * simulation). Orange is under 3:1 on white, so the chart always has a legend and a table view.
 */
const LIGHT = { series1: '#257de0', series2: '#f47230', grid: '#e7e9ed', axis: '#b9bfc9', ink: '#5b6270', surface: '#ffffff' }
const DARK = { series1: '#338ced', series2: '#e76624', grid: '#2b303a', axis: '#4a5160', ink: '#a3a9b5', surface: '#1a1d24' }

export type ChartColors = typeof LIGHT

const query = '(prefers-color-scheme: dark)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia?.(query)
  media?.addEventListener('change', onChange)
  return () => media?.removeEventListener('change', onChange)
}

export function useChartColors(): ChartColors {
  const dark = useSyncExternalStore(subscribe, () => window.matchMedia?.(query).matches ?? false)
  return dark ? DARK : LIGHT
}
