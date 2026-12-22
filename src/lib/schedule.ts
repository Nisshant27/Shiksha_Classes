import { addDays, weekday } from './format'

export type Session = { weekday: number; starts_at: string; ends_at: string; subject: string }
export type Holiday = { starts_on: string | null; ends_on: string | null }

export const isHoliday = (date: string, holidays: Holiday[]) =>
  holidays.some((h) => h.starts_on && h.starts_on <= date && date <= (h.ends_on ?? h.starts_on))

/** The next class that has not finished yet, skipping holidays. Looks 60 days ahead. */
export function nextClass<S extends Session>(sessions: S[], holidays: Holiday[], date: string, time: string) {
  for (let i = 0; i < 60; i++) {
    const day = addDays(date, i)
    if (isHoliday(day, holidays)) continue
    const found = sessions
      .filter((s) => s.weekday === weekday(day) && (i > 0 || s.ends_at.slice(0, 5) > time))
      .sort((a, b) => a.starts_at.localeCompare(b.starts_at))[0]
    if (found) return { date: day, daysAway: i, session: found }
  }
  return null
}
