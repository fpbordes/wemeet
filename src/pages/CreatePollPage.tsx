import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarDays, ArrowLeft } from 'lucide-react'
import { supabase } from '../lib/supabase'
import CalendarPicker from '../components/CalendarPicker'
import TimeSlotEditor from '../components/TimeSlotEditor'

interface DateSlot {
  date: string // YYYY-MM-DD
  times: { start: string; end: string }[] // HH:mm format
}

export default function CreatePollPage() {
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [location, setLocation] = useState('')
  const [description, setDescription] = useState('')
  const [specifyTimes, setSpecifyTimes] = useState(true)
  const [selectedSlots, setSelectedSlots] = useState<DateSlot[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDateToggle = (dateStr: string) => {
    setSelectedSlots(prev => {
      const exists = prev.find(s => s.date === dateStr)
      if (exists) {
        return prev.filter(s => s.date !== dateStr)
      }
      const newSlot: DateSlot = {
        date: dateStr,
        times: specifyTimes ? [{ start: '10:00', end: '11:00' }] : []
      }
      return [...prev, newSlot].sort((a, b) => a.date.localeCompare(b.date))
    })
  }

  const handleTimeChange = (dateStr: string, times: { start: string; end: string }[]) => {
    setSelectedSlots(prev =>
      prev.map(s => s.date === dateStr ? { ...s, times } : s)
    )
  }

  const handleAddTimeSlot = (dateStr: string) => {
    setSelectedSlots(prev =>
      prev.map(s => s.date === dateStr
        ? { ...s, times: [...s.times, { start: '14:00', end: '15:00' }] }
        : s
      )
    )
  }

  const handleRemoveDate = (dateStr: string) => {
    setSelectedSlots(prev => prev.filter(s => s.date !== dateStr))
  }

  const handleSubmit = async () => {
    if (!title.trim()) {
      setError('Please enter a title')
      return
    }
    if (selectedSlots.length === 0) {
      setError('Please select at least one date')
      return
    }

    setSaving(true)
    setError(null)

    try {
      // Create the poll
      const { data: poll, error: pollError } = await supabase
        .from('meeting_polls')
        .insert({
          title: title.trim(),
          description: description.trim() || null,
          location: location.trim() || null,
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        })
        .select()
        .single()

      if (pollError) throw pollError

      // Create options
      const options: { poll_id: string; start_at: string; end_at: string | null; duration_minutes: number | null; sort_order: number }[] = []
      selectedSlots.forEach((slot, slotIdx) => {
        if (specifyTimes && slot.times.length > 0) {
          slot.times.forEach((time, timeIdx) => {
            options.push({
              poll_id: poll.id,
              start_at: `${slot.date}T${time.start}:00`,
              end_at: `${slot.date}T${time.end}:00`,
              duration_minutes: calculateDuration(time.start, time.end),
              sort_order: slotIdx * 10 + timeIdx,
            })
          })
        } else {
          options.push({
            poll_id: poll.id,
            start_at: `${slot.date}T00:00:00`,
            end_at: null,
            duration_minutes: null,
            sort_order: slotIdx * 10,
          })
        }
      })

      const { error: optError } = await supabase
        .from('meeting_poll_options')
        .insert(options)

      if (optError) throw optError

      // Navigate to admin page
      navigate(`/p/${poll.token}/admin/${poll.admin_token}`)
    } catch (err: any) {
      setError(err.message || 'Failed to create poll')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-3">
          <button onClick={() => navigate('/')} className="text-gray-400 hover:text-gray-600 cursor-pointer">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <CalendarDays className="w-6 h-6 text-primary-600" />
          <span className="text-lg font-semibold text-gray-900">Create a Poll</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-6 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Details Form */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Event details</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Team meeting"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Location <span className="text-gray-400">(optional)</span>
              </label>
              <input
                type="text"
                value={location}
                onChange={e => setLocation(e.target.value)}
                placeholder="e.g. Online, Office, ..."
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description <span className="text-gray-400">(optional)</span>
              </label>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Add an agenda or notes..."
                rows={3}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-y"
              />
            </div>
          </div>
        </div>

        {/* Calendar + Time Slots */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-medium text-gray-900">Calendar</h2>
              <p className="text-sm text-gray-500">Select potential dates for your event</p>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <span className="text-sm text-gray-600">Specify times</span>
              <button
                type="button"
                onClick={() => setSpecifyTimes(!specifyTimes)}
                className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer ${specifyTimes ? 'bg-primary-600' : 'bg-gray-300'}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${specifyTimes ? 'translate-x-5' : ''}`} />
              </button>
            </label>
          </div>

          <div className="flex flex-col lg:flex-row gap-6">
            {/* Calendar */}
            <div className="lg:w-1/2">
              <CalendarPicker
                selectedDates={selectedSlots.map(s => s.date)}
                onDateToggle={handleDateToggle}
              />
            </div>

            {/* Time Slots */}
            <div className="lg:w-1/2">
              {selectedSlots.length === 0 ? (
                <div className="text-center text-gray-400 py-12 text-sm">
                  Click on dates in the calendar to add options
                </div>
              ) : (
                <TimeSlotEditor
                  slots={selectedSlots}
                  specifyTimes={specifyTimes}
                  onTimeChange={handleTimeChange}
                  onAddTimeSlot={handleAddTimeSlot}
                  onRemoveDate={handleRemoveDate}
                />
              )}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-between">
          <button
            onClick={() => navigate('/')}
            className="text-gray-500 hover:text-gray-700 text-sm cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="bg-primary-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {saving ? 'Creating...' : 'Create Poll'}
          </button>
        </div>
      </main>
    </div>
  )
}

function calculateDuration(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number)
  const [eh, em] = end.split(':').map(Number)
  return (eh * 60 + em) - (sh * 60 + sm)
}
