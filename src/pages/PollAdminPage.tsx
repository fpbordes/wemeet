import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { CalendarDays, Copy, Check, Settings, Trash2, Lock, CalendarCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Poll, PollOption } from '../types/poll'
import { formatOptionLabel } from '../lib/pollFormat'

export default function PollAdminPage() {
  const { token, adminToken } = useParams<{ token: string; adminToken: string }>()
  const navigate = useNavigate()
  const [poll, setPoll] = useState<Poll | null>(null)
  const [options, setOptions] = useState<PollOption[]>([])
  const [selectedOptionId, setSelectedOptionId] = useState<string>('')
  const [confirming, setConfirming] = useState(false)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadPoll = async () => {
      if (!token || !adminToken) return

      const { data, error } = await supabase
        .from('meeting_polls')
        .select('*')
        .eq('token', token)
        .eq('admin_token', adminToken)
        .single()

      if (error || !data) {
        setError('Poll not found or invalid admin link')
        setLoading(false)
        return
      }

      const { data: opts } = await supabase
        .from('meeting_poll_options')
        .select('*')
        .eq('poll_id', data.id)
        .order('sort_order')

      setPoll(data)
      setOptions(opts || [])
      setSelectedOptionId(data.chosen_option_id || '')
      setLoading(false)
    }
    loadPoll()
  }, [token, adminToken])

  const shareUrl = `${window.location.origin}/p/${token}`

  const copyLink = async () => {
    await navigator.clipboard.writeText(shareUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const closePoll = async () => {
    if (!poll) return
    await supabase
      .from('meeting_polls')
      .update({ status: 'closed', updated_at: new Date().toISOString() })
      .eq('id', poll.id)
    setPoll({ ...poll, status: 'closed' })
  }

  // Confirm the winning slot. Mirrors the canonical backend brick
  // `executeCloseMeetingPoll` (shared/supabase/.../tools/meeting-polls.ts):
  // sets chosen_option_id + status='closed' in one write.
  const confirmOption = async () => {
    if (!poll || !selectedOptionId) return
    setConfirming(true)
    const { error: updateError } = await supabase
      .from('meeting_polls')
      .update({
        chosen_option_id: selectedOptionId,
        status: 'closed',
        updated_at: new Date().toISOString(),
      })
      .eq('id', poll.id)
    setConfirming(false)
    if (updateError) {
      setError('Could not confirm the time. Please try again.')
      return
    }
    setPoll({ ...poll, chosen_option_id: selectedOptionId, status: 'closed' })
  }

  const chosenOption = options.find(o => o.id === poll?.chosen_option_id) || null

  const deletePoll = async () => {
    if (!poll || !confirm('Are you sure you want to delete this poll?')) return
    await supabase
      .from('meeting_polls')
      .delete()
      .eq('id', poll.id)
    navigate('/')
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
          <Lock className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h1 className="text-xl font-medium text-gray-900 mb-2">Access denied</h1>
          <p className="text-gray-500">{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-primary-600" />
            <span className="text-lg font-semibold text-gray-900">WeMeet</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate(`/p/${token}`)}
              className="text-sm text-primary-600 hover:underline cursor-pointer"
            >
              View poll
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-semibold text-gray-900 mb-2">{poll.title}</h1>
        <p className="text-sm text-gray-500 mb-8">
          Admin panel &mdash; manage your poll
        </p>

        {/* Share Link */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
          <h2 className="font-medium text-gray-900 mb-3">Share this poll</h2>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-600"
            />
            <button
              onClick={copyLink}
              className="flex items-center gap-1 bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied!' : 'Copy'}
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Share this link with participants. They can vote without creating an account.
          </p>
        </div>

        {/* Confirm the final time */}
        {options.length > 0 && (
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <div className="flex items-center gap-2 mb-1">
              <CalendarCheck className="w-4 h-4 text-primary-600" />
              <h2 className="font-medium text-gray-900">Confirm the final time</h2>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              Pick the winning slot. Participants will see it highlighted on the poll, and voting closes.
            </p>

            {chosenOption ? (
              <div className="flex items-center gap-3 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                <CalendarCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <div className="text-sm font-medium text-emerald-800">{formatOptionLabel(chosenOption, poll.timezone)}</div>
                  <div className="text-xs text-emerald-600">Confirmed — participants can see the final time.</div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={selectedOptionId}
                  onChange={e => setSelectedOptionId(e.target.value)}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent cursor-pointer"
                >
                  <option value="">Select the winning slot…</option>
                  {options.map(opt => (
                    <option key={opt.id} value={opt.id}>{formatOptionLabel(opt, poll.timezone)}</option>
                  ))}
                </select>
                <button
                  onClick={confirmOption}
                  disabled={!selectedOptionId || confirming}
                  className="flex items-center justify-center gap-1 bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <CalendarCheck className="w-4 h-4" />
                  {confirming ? 'Confirming…' : 'Confirm & close'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="font-medium text-gray-900 mb-4">Actions</h2>
          <div className="space-y-3">
            <button
              onClick={closePoll}
              disabled={poll.status === 'closed'}
              className="w-full flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50 cursor-pointer"
            >
              <Settings className="w-4 h-4" />
              {poll.status === 'closed' ? 'Poll is closed' : 'Close poll (stop voting)'}
            </button>
            <button
              onClick={deletePoll}
              className="w-full flex items-center gap-2 px-4 py-2 border border-red-200 rounded-lg text-sm text-red-600 hover:bg-red-50 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Delete poll
            </button>
          </div>
        </div>

        {/* Admin link warning */}
        <p className="mt-6 text-xs text-gray-400 text-center">
          Bookmark this page to manage your poll later. This admin link is private.
        </p>
      </main>
    </div>
  )
}
