import { RecessionPeriod } from '../types'

export const RECESSIONS: RecessionPeriod[] = [
  { start: new Date('1973-11-01'), end: new Date('1975-03-01'), label: '1973–75' },
  { start: new Date('1980-01-01'), end: new Date('1980-07-01'), label: '1980' },
  { start: new Date('1981-07-01'), end: new Date('1982-11-01'), label: '1981–82' },
  { start: new Date('1990-07-01'), end: new Date('1991-03-01'), label: '1990–91' },
  { start: new Date('2001-03-01'), end: new Date('2001-11-01'), label: '2001' },
  { start: new Date('2007-12-01'), end: new Date('2009-06-01'), label: '2008–09' },
  { start: new Date('2020-02-01'), end: new Date('2020-04-01'), label: '2020' },
]
