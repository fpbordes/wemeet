import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  isSameMonth,
  isSameDay,
  isBefore,
  startOfDay,
} from 'date-fns'

interface CalendarPickerProps {
  selectedDates: string[] // YYYY-MM-DD
  onDateToggle: (date: string) => void
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

export default function CalendarPicker({ selectedDates, onDateToggle }: CalendarPickerProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const today = startOfDay(new Date())

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const calStart = startOfWeek(monthStart, { weekStartsOn: 1 })
  const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 })

  const days: Date[] = []
  let day = calStart
  while (day <= calEnd) {
    days.push(day)
    day = addDays(day, 1)
  }

  const isSelected = (d: Date) => selectedDates.includes(format(d, 'yyyy-MM-dd'))
  const isPast = (d: Date) => isBefore(d, today) && !isSameDay(d, today)

  return (
    <div>
      {/* Month navigation */}
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
          className="p-1 hover:bg-gray-100 rounded cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5 text-gray-600" />
        </button>
        <h3 className="font-medium text-gray-900">
          {format(currentMonth, 'MMMM yyyy')}
        </h3>
        <button
          onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
          className="p-1 hover:bg-gray-100 rounded cursor-pointer"
        >
          <ChevronRight className="w-5 h-5 text-gray-600" />
        </button>
      </div>

      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map(wd => (
          <div key={wd} className="text-center text-xs font-medium text-gray-500 py-1">
            {wd}
          </div>
        ))}
      </div>

      {/* Days grid */}
      <div className="grid grid-cols-7 gap-1">
        {days.map(d => {
          const dateStr = format(d, 'yyyy-MM-dd')
          const inMonth = isSameMonth(d, currentMonth)
          const selected = isSelected(d)
          const past = isPast(d)
          const isToday = isSameDay(d, today)

          return (
            <button
              key={dateStr}
              onClick={() => !past && onDateToggle(dateStr)}
              disabled={past}
              className={`
                aspect-square flex items-center justify-center text-sm rounded-lg transition-colors cursor-pointer
                ${!inMonth ? 'text-gray-300' : ''}
                ${past ? 'text-gray-300 cursor-not-allowed' : ''}
                ${selected ? 'bg-primary-600 text-white font-medium' : ''}
                ${!selected && inMonth && !past ? 'hover:bg-primary-50 text-gray-700' : ''}
                ${isToday && !selected ? 'ring-1 ring-primary-300' : ''}
              `}
            >
              {format(d, 'd')}
            </button>
          )
        })}
      </div>

      {/* Today button */}
      <button
        onClick={() => setCurrentMonth(new Date())}
        className="w-full mt-3 py-1.5 text-sm text-gray-500 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
      >
        Today
      </button>
    </div>
  )
}
