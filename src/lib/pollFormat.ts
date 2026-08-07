import { format, parseISO } from 'date-fns'
import type { PollOption } from '../types/poll'

// Canonical slot formatting for the WeMeet SPA — single source of truth so the
// voting grid, the admin "confirm the final time" selector and the public
// "confirmed" banner always read a poll option the same way. Before this helper,
// each surface re-implemented its own date-fns format string.
//
// NB (scope): timezone-correct rendering (rendering in the poll's stored
// `timezone` instead of the viewer's local zone, mirroring the canonical backend
// brick `shared/supabase/functions/_shared/tools/meeting-polls.ts`) is tracked in
// the epic "Fiabilité des fuseaux horaires WeMeet". This helper deliberately
// preserves the app's current display semantics (viewer-local) to stay
// iso-visual with the existing grid.

/** Full single-line label, e.g. "Mon, Aug 10 · 2:00 PM" or "Mon, Aug 10" (all-day). */
export function formatOptionLabel(option: Pick<PollOption, 'start_at' | 'end_at'>): string {
  const d = parseISO(option.start_at)
  const datePart = format(d, 'EEE, MMM d')
  if (option.end_at) {
    return `${datePart} · ${format(d, 'h:mm a')}`
  }
  return datePart
}

/** Time range for an option, e.g. "2:00 PM – 3:00 PM", or "" for all-day options. */
export function formatOptionTimeRange(option: Pick<PollOption, 'start_at' | 'end_at'>): string {
  if (!option.end_at) return ''
  return `${format(parseISO(option.start_at), 'h:mm a')} – ${format(parseISO(option.end_at), 'h:mm a')}`
}
