import { format, parseISO } from 'date-fns'
import { X, Plus } from 'lucide-react'

interface DateSlot {
  date: string
  times: { start: string; end: string }[]
}

interface TimeSlotEditorProps {
  slots: DateSlot[]
  specifyTimes: boolean
  onTimeChange: (date: string, times: { start: string; end: string }[]) => void
  onAddTimeSlot: (date: string) => void
  onRemoveDate: (date: string) => void
}

export default function TimeSlotEditor({
  slots,
  specifyTimes,
  onTimeChange,
  onAddTimeSlot,
  onRemoveDate,
}: TimeSlotEditorProps) {
  const updateTime = (date: string, index: number, field: 'start' | 'end', value: string) => {
    const slot = slots.find(s => s.date === date)
    if (!slot) return
    const newTimes = slot.times.map((t, i) =>
      i === index ? { ...t, [field]: value } : t
    )
    onTimeChange(date, newTimes)
  }

  const removeTimeSlot = (date: string, index: number) => {
    const slot = slots.find(s => s.date === date)
    if (!slot) return
    if (slot.times.length <= 1) {
      onRemoveDate(date)
    } else {
      onTimeChange(date, slot.times.filter((_, i) => i !== index))
    }
  }

  return (
    <div className="space-y-4">
      {slots.map(slot => {
        const d = parseISO(slot.date)
        return (
          <div key={slot.date} className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <span className="text-xs text-gray-500 uppercase">
                  {format(d, 'MMM')}
                </span>
                <div className="text-2xl font-semibold text-gray-900">
                  {format(d, 'd')}
                </div>
                <span className="text-xs text-gray-500">
                  {format(d, 'EEEE')}
                </span>
              </div>
              <button
                onClick={() => onRemoveDate(slot.date)}
                className="text-gray-400 hover:text-red-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {specifyTimes && (
              <div className="space-y-2">
                {slot.times.map((time, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="time"
                      value={time.start}
                      onChange={e => updateTime(slot.date, idx, 'start', e.target.value)}
                      className="border border-gray-300 rounded px-2 py-1 text-sm"
                    />
                    <span className="text-gray-400 text-sm">to</span>
                    <input
                      type="time"
                      value={time.end}
                      onChange={e => updateTime(slot.date, idx, 'end', e.target.value)}
                      className="border border-gray-300 rounded px-2 py-1 text-sm"
                    />
                    <button
                      onClick={() => removeTimeSlot(slot.date, idx)}
                      className="text-gray-400 hover:text-red-500 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  onClick={() => onAddTimeSlot(slot.date)}
                  className="flex items-center gap-1 text-xs text-primary-600 hover:text-primary-800 cursor-pointer mt-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add time option
                </button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
