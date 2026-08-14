// Canonical, timezone-aware slot formatting for the WeMeet SPA — the single
// source of truth for how a stored poll option is rendered for readers.
//
// WeMeet stores `meeting_poll_options.start_at`/`end_at` as `timestamptz` (a UTC
// instant). Rendering them with the viewer's local zone made the *same* slot read
// as a different hour — and, near midnight, a different *day* — depending on where
// the reader happened to be. Incident 2026-04-07: a slot labelled "Thu 16/04" was
// really "Fri 17/04", and an invite went out on the wrong day to 12 external
// partners.
//
// The fix: always render an option in the POLL's stored timezone
// (`meeting_polls.timezone`), so every participant sees one slot, one hour. This
// mirrors the canonical backend brick
// `shared/supabase/functions/_shared/tools/meeting-polls.ts`, which already
// formats with an explicit `timeZone`. We use the platform-native
// `Intl.DateTimeFormat` (no extra dependency) rather than the viewer-local
// `date-fns` path the grid used before.

// Intl.DateTimeFormat instances are relatively costly to build, so memoize them
// per (timeZone, options) key. The set of shapes used here is tiny and bounded.
const formatters = new Map<string, Intl.DateTimeFormat>()

function getFormatter(timeZone: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${timeZone}|${JSON.stringify(options)}`
  let f = formatters.get(key)
  if (!f) {
    try {
      f = new Intl.DateTimeFormat('en-US', { timeZone, ...options })
    } catch {
      // An unknown/invalid IANA zone would otherwise throw and blank the page.
      // Fall back to the viewer's local zone so the poll still renders.
      f = new Intl.DateTimeFormat('en-US', options)
    }
    formatters.set(key, f)
  }
  return f
}

export interface ZonedSlotParts {
  /** Month-group header, e.g. "Aug 2026". */
  monthYear: string
  /** Short weekday, e.g. "Mon". */
  weekday: string
  /** Day of month, e.g. "10". */
  day: string
  /** Start time, e.g. "2:00 PM". */
  time: string
}

/**
 * Break a stored UTC instant (`option.start_at`) into the display parts the
 * voting grid needs, all rendered in `timeZone` (the poll's timezone).
 */
export function zonedSlotParts(startAtIso: string, timeZone: string): ZonedSlotParts {
  const d = new Date(startAtIso)
  return {
    monthYear: getFormatter(timeZone, { month: 'short', year: 'numeric' }).format(d),
    weekday: getFormatter(timeZone, { weekday: 'short' }).format(d),
    day: getFormatter(timeZone, { day: 'numeric' }).format(d),
    time: getFormatter(timeZone, { hour: 'numeric', minute: '2-digit', hour12: true }).format(d),
  }
}

/**
 * Full single-line label for one option, rendered in the poll's `timeZone`,
 * e.g. "Mon, Aug 10 · 2:00 PM" — or "Mon, Aug 10" for an all-day option.
 *
 * Built on {@link zonedSlotParts} so the admin "confirm the final time" selector
 * and the public "confirmed" banner read a slot exactly the way the voting grid
 * does: one timezone-aware source of truth, no viewer-local drift.
 */
export function formatOptionLabel(
  option: { start_at: string; end_at: string | null },
  timeZone: string,
): string {
  const parts = zonedSlotParts(option.start_at, timeZone)
  const month = parts.monthYear.split(' ')[0] // "Aug 2026" -> "Aug"
  const datePart = `${parts.weekday}, ${month} ${parts.day}`
  return option.end_at ? `${datePart} · ${parts.time}` : datePart
}
