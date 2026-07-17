import { useNavigate } from 'react-router-dom'
import { CalendarDays, Users, Clock, Zap } from 'lucide-react'

export default function HomePage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-7 h-7 text-primary-600" />
            <span className="text-xl font-semibold text-gray-900">WeMeet</span>
          </div>
          <button
            onClick={() => navigate('/new')}
            className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors cursor-pointer"
          >
            + New Poll
          </button>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex items-center justify-center px-4">
        <div className="max-w-2xl text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Find the best time to meet
          </h1>
          <p className="text-lg text-gray-500 mb-8">
            Create a poll, share the link, and let participants vote on the best date.
            No account needed.
          </p>
          <button
            onClick={() => navigate('/new')}
            className="bg-primary-600 text-white px-8 py-3 rounded-lg text-lg font-medium hover:bg-primary-700 transition-colors cursor-pointer"
          >
            Create a Poll
          </button>

          {/* Features */}
          <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-8 text-left">
            <div className="flex gap-3">
              <Users className="w-5 h-5 text-primary-600 mt-0.5 shrink-0" />
              <div>
                <h3 className="font-medium text-gray-900">No sign-up</h3>
                <p className="text-sm text-gray-500">Participants vote with just their name</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Clock className="w-5 h-5 text-primary-600 mt-0.5 shrink-0" />
              <div>
                <h3 className="font-medium text-gray-900">Time zones</h3>
                <p className="text-sm text-gray-500">Automatic timezone conversion</p>
              </div>
            </div>
            <div className="flex gap-3">
              <Zap className="w-5 h-5 text-primary-600 mt-0.5 shrink-0" />
              <div>
                <h3 className="font-medium text-gray-900">Instant results</h3>
                <p className="text-sm text-gray-500">See the best option in real-time</p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-sm text-gray-400">
        Powered by <a href="https://wesmart.com" className="text-primary-500 hover:underline" target="_blank" rel="noopener noreferrer">WeSmart</a>
      </footer>
    </div>
  )
}
