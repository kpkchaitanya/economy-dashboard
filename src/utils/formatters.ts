export function formatLargeNumber(value: number, prefix = ''): string {
  const abs = Math.abs(value)
  if (abs >= 1_000_000_000_000) {
    return `${prefix}${(value / 1_000_000_000_000).toFixed(1)}T`
  }
  if (abs >= 1_000_000_000) {
    return `${prefix}${(value / 1_000_000_000).toFixed(1)}B`
  }
  if (abs >= 1_000_000) {
    return `${prefix}${(value / 1_000_000).toFixed(1)}M`
  }
  if (abs >= 1_000) {
    return `${prefix}${(value / 1_000).toFixed(1)}K`
  }
  return `${prefix}${value.toFixed(1)}`
}

export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`
}

export function formatCurrency(value: number): string {
  return formatLargeNumber(value, '$')
}

export function formatGDP(billions: number): string {
  // GDP is in billions of dollars
  return formatLargeNumber(billions * 1_000_000_000, '$')
}

export function formatDebt(millions: number): string {
  // National debt is in millions of dollars
  return formatLargeNumber(millions * 1_000_000, '$')
}

export function formatAxisValue(value: number, unit: string): string {
  if (unit === '%') return `${value.toFixed(1)}%`
  if (unit === '$B') return formatLargeNumber(value * 1_000_000_000, '$')
  if (unit === '$M') return formatLargeNumber(value * 1_000_000, '$')
  if (unit === '$') return formatLargeNumber(value, '$')
  return value.toFixed(1)
}

export function formatYear(date: Date): string {
  return date.getFullYear().toString()
}

export function formatMonthYear(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
}
