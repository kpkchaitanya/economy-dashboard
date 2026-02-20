export interface HistoricalEvent {
  id: string
  date: Date
  dateLabel: string
  label: string
  shortLabel: string
  description: string
}

export const HISTORICAL_EVENTS: HistoricalEvent[] = [
  {
    id: 'nixon-gold',
    date: new Date('1971-08-15'),
    dateLabel: 'Aug 15, 1971',
    label: 'Nixon Ends Gold Standard',
    shortLabel: 'Gold',
    description:
      "Nixon's decoupling of the dollar from gold ended the Bretton Woods system and launched the era of floating exchange rates.",
  },
  {
    id: 'volcker-shock',
    date: new Date('1980-06-01'),
    dateLabel: 'Jun 1980',
    label: 'Volcker Shock',
    shortLabel: 'Volcker',
    description:
      'Fed Chair Volcker raised the federal funds rate above 20% to crush double-digit inflation, deliberately triggering a deep recession.',
  },
  {
    id: 'black-monday',
    date: new Date('1987-10-19'),
    dateLabel: 'Oct 19, 1987',
    label: 'Black Monday',
    shortLabel: 'Black Mon',
    description:
      "The Dow Jones fell 22% in a single day — the largest one-day percentage drop in stock market history.",
  },
  {
    id: 'dotcom-peak',
    date: new Date('2000-03-10'),
    dateLabel: 'Mar 10, 2000',
    label: 'Dot-com Bubble Peak',
    shortLabel: 'Dot-com',
    description:
      'The NASDAQ peaked and began a 78% collapse over two years, wiping out trillions in tech-sector valuations.',
  },
  {
    id: 'sept-11',
    date: new Date('2001-09-11'),
    dateLabel: 'Sep 11, 2001',
    label: 'September 11 Attacks',
    shortLabel: '9/11',
    description:
      'Markets closed for four days; the Dow fell 7.1% on reopening and triggered a surge in defense spending that reshaped fiscal policy.',
  },
  {
    id: 'lehman',
    date: new Date('2008-09-15'),
    dateLabel: 'Sep 15, 2008',
    label: 'Lehman Brothers Collapse',
    shortLabel: 'Lehman',
    description:
      "Lehman's $600B bankruptcy triggered a global credit freeze and sparked the worst financial crisis since the Great Depression.",
  },
  {
    id: 'covid-pandemic',
    date: new Date('2020-03-11'),
    dateLabel: 'Mar 11, 2020',
    label: 'WHO Declares COVID Pandemic',
    shortLabel: 'COVID',
    description:
      'Markets fell 34% in 33 days before unprecedented fiscal stimulus — over $5T — stabilized the economy.',
  },
  {
    id: 'rate-hikes-2022',
    date: new Date('2022-03-17'),
    dateLabel: 'Mar 17, 2022',
    label: 'Post-COVID Rate Hike Cycle',
    shortLabel: 'Hikes',
    description:
      "The Fed began its fastest rate-hiking cycle in 40 years to combat 9.1% inflation, raising rates 11 times from 0.25% to 5.5%.",
  },
]

/** Find the closest key in a chart's data array for a given event. */
export function findEventChartKey(
  event: HistoricalEvent,
  chartKeys: string[],
  keyFormat: 'year' | 'month',
): string | undefined {
  const target =
    keyFormat === 'year'
      ? event.date.getFullYear().toString()
      : event.date.toISOString().slice(0, 7)

  if (chartKeys.includes(target)) return target

  // Fallback: find nearest alphabetically (works for ISO-like date strings)
  return chartKeys.reduce<string | undefined>((best, k) => {
    if (!best) return k
    return Math.abs(k.localeCompare(target)) < Math.abs(best.localeCompare(target)) ? k : best
  }, undefined)
}
