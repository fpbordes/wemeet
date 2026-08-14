import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { CalendarDays, MapPin, Globe, CalendarCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { PollWithDetails, PollResponse, VoteValue } from '../types/poll'
import VotingGrid from '../components/VotingGrid'
import PollComments from '../components/PollComments'
import { formatOptionLabel } from '../lib/pollFormat'

export default function PollPage() {
  const { token } = useParams<{ token: string }>()
  const [poll, setPoll] = useState<PollWithDetails | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadPoll = async () => {
    if (!token) return

    const { data: pollData, error: pollError } = await supabase
      .from('meeting_polls')
      .select('*')
      .eq('token', token)
      .single()

    if (pollError || !pollData) {
      setError('Poll not found')
      setLoading(false)
      return
    }

    if (pollData.status === 'cancelled') {
      setError('This poll has been cancelled')
      setLoading(false)
      return
    }

    if (pollData.expires_at && new Date(pollData.expires_at) < new Date()) {
      setError('This poll has expired')
      setLoading(false)
      return
    }

    const { data: options } = await supabase
      .from('meeting_poll_options')
      .select('*')
      .eq('poll_id', pollData.id)
      .order('sort_order')

    const { data: responses } = await supabase
      .from('meeting_poll_responses')
      .select('*')
      .eq('poll_id', pollData.id)
      .order('created_at')

    setPoll({
      ...pollData,
      options: options || [],
      responses: responses || [],
    })
    setLoading(false)
  }

  useEffect(() => {
    loadPoll()
  }, [token])

  const handleVoteSubmit = async (participantName: string, votes: Record<string, VoteValue>) => {
    if (!poll) return

    const inserts: Omit<PollResponse, 'id' | 'created_at'>[] = Object.entries(votes).map(
      ([optionId, vote]) => ({
        poll_id: poll.id,
        option_id: optionId,
        participant_name: participantName,
        participant_email: null,
        vote,
      })
    )

    const { error } = await supabase
      .from('meeting_poll_responses')
      .upsert(inserts, { onConflict: 'poll_id,option_id,participant_name' })

    if (error) {
      console.error('Vote error:', error)
      return
    }

    await loadPoll()
  }

  const handleDeleteParticipant = async (participantName: string) => {
    if (!poll) return

    await supabase
      .from('meeting_poll_responses')
      .delete()
      .eq('poll_id', poll.id)
      .eq('participant_name', participantName)

    await loadPoll()
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-primary-600 border-t-transparent rounded-full" />
      </div>
    )
  }

  if (error || !poll) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <CalendarDays className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h1 className="text-xl font-medium text-gray-900 mb-2">Poll not found</h1>
          <p className="text-gray-500">{error || 'This poll does not exist or has been removed.'}</p>
        </div>
      </div>
    )
  }

  // Get unique participants
  const participants = [...new Set(poll.responses.map(r => r.participant_name))]

  // The winning slot, once the organizer has confirmed it.
  const chosenOption = poll.chosen_option_id
    ? poll.options.find(o => o.id === poll.chosen_option_id) || null
    : null

  // Format creation date
  const createdAt = new Date(poll.created_at)
  const daysAgo = Math.floor((Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24))
  const createdLabel = daysAgo === 0 ? 'Today' : daysAgo === 1 ? 'Yesterday' : `${daysAgo} days ago`

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-primary-600" />
            <span className="text-lg font-semibold text-gray-900">WeMeet</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {/* Confirmed slot banner */}
        {chosenOption && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 mb-6 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-emerald-500 flex items-center justify-center shrink-0">
              <CalendarCheck className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-xs font-medium text-emerald-600 uppercase tracking-wide">Confirmed time</div>
              <div className="text-base font-semibold text-emerald-900">{formatOptionLabel(chosenOption, poll.timezone)}</div>
            </div>
          </div>
        )}

        {/* Poll Header */}
        <div className="bg-white rounded-lg border-l-4 border-l-primary-600 border border-gray-200 p-6 mb-6">
          <h1 className="text-xl font-semibold text-gray-900">{poll.title}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {poll.created_by_name && `by ${poll.created_by_name} · `}
            Created {createdLabel}
          </p>
          {poll.description && (
            <div className="mt-3 text-sm text-gray-700 whitespace-pre-line">{poll.description}</div>
          )}
          <div className="mt-3 flex items-center gap-4 text-sm text-gray-500">
            <div className="flex items-center gap-1">
              <span className="inline-block w-3 h-3 bg-emerald-500 rounded-full" /> Yes
              <span className="inline-block w-3 h-3 bg-amber-400 rounded-full ml-2" /> If need be
              <span className="inline-block w-3 h-3 bg-gray-300 rounded-full ml-2" /> No
            </div>
            {poll.location && (
              <span className="flex items-center gap-1">
                <MapPin className="w-4 h-4" /> {poll.location}
              </span>
            )}
          </div>
        </div>

        {/* Voting Grid */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="font-medium text-gray-900">Participants</span>
              <span className="bg-gray-100 text-gray-600 text-xs px-2 py-0.5 rounded-full">
                {participants.length}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Globe className="w-4 h-4" />
              <span title="All times below are shown in the poll's timezone">
                Times in {poll.timezone}
              </span>
              <span className="ml-2">{poll.options.length} options</span>
            </div>
          </div>

          <VotingGrid
            options={poll.options}
            responses={poll.responses}
            participants={participants}
            pollStatus={poll.status}
            pollId={poll.id}
            timezone={poll.timezone}
            onVoteSubmit={handleVoteSubmit}
            onDeleteParticipant={handleDeleteParticipant}
          />
        </div>

        {/* Comments */}
        <PollComments pollId={poll.id} />

        {/* Footer */}
        <footer className="py-4 text-center text-sm text-gray-400">
          Powered by <a href="https://wesmart.com" className="text-primary-500 hover:underline" target="_blank" rel="noopener noreferrer">WeSmart</a>
        </footer>
      </main>
    </div>
  )
}
