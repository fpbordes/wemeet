import { useState } from 'react'
import { Check, X, Minus, UserPlus, MoreHorizontal, Trash2 } from 'lucide-react'
import type { PollOption, PollResponse, VoteValue, PollStatus } from '../types/poll'
import { zonedSlotParts } from '../lib/pollFormat'

interface VotingGridProps {
  options: PollOption[]
  responses: PollResponse[]
  participants: string[]
  pollStatus: PollStatus
  pollId: string
  /** The poll's timezone (meeting_polls.timezone) — every slot is rendered in it,
   *  never the viewer's local zone, so all participants read the same hour/day. */
  timezone: string
  onVoteSubmit: (name: string, votes: Record<string, VoteValue>) => Promise<void>
  onDeleteParticipant: (name: string) => Promise<void>
}

const VOTE_CYCLE: VoteValue[] = ['no', 'yes', 'maybe']

export default function VotingGrid({
  options,
  responses,
  participants,
  pollStatus,
  pollId,
  timezone,
  onVoteSubmit,
  onDeleteParticipant,
}: VotingGridProps) {
  const [newName, setNewName] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newVotes, setNewVotes] = useState<Record<string, VoteValue>>({})
  const [isAdding, setIsAdding] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editingParticipant, setEditingParticipant] = useState<string | null>(null)
  const [editVotes, setEditVotes] = useState<Record<string, VoteValue>>({})
  const [menuOpen, setMenuOpen] = useState<string | null>(null)

  // Count yes+maybe per option
  const optionCounts = options.map(opt => {
    const yesCount = responses.filter(r => r.option_id === opt.id && r.vote === 'yes').length
    const maybeCount = responses.filter(r => r.option_id === opt.id && r.vote === 'maybe').length
    return { optionId: opt.id, yes: yesCount, maybe: maybeCount, total: yesCount + maybeCount }
  })
  const maxTotal = Math.max(...optionCounts.map(c => c.total), 0)

  const getVote = (participantName: string, optionId: string): VoteValue | null => {
    const r = responses.find(r => r.participant_name === participantName && r.option_id === optionId)
    return r?.vote || null
  }

  const cycleVote = (optionId: string, isEdit: boolean) => {
    const setter = isEdit ? setEditVotes : setNewVotes
    const current = isEdit ? editVotes : newVotes
    const currentVote = current[optionId] || 'no'
    const idx = VOTE_CYCLE.indexOf(currentVote)
    const next = VOTE_CYCLE[(idx + 1) % 3]
    setter(prev => ({ ...prev, [optionId]: next }))
  }

  const startEditing = (name: string) => {
    const currentVotes: Record<string, VoteValue> = {}
    options.forEach(opt => {
      const vote = getVote(name, opt.id)
      if (vote) currentVotes[opt.id] = vote
    })
    setEditingParticipant(name)
    setEditVotes(currentVotes)
    setMenuOpen(null)
  }

  const saveEdit = async () => {
    if (!editingParticipant) return
    setSaving(true)
    await onVoteSubmit(editingParticipant, editVotes)
    sendNotification(editingParticipant, '', 'vote_updated')
    setEditingParticipant(null)
    setEditVotes({})
    setSaving(false)
  }

  const sendNotification = async (name: string, email: string, event: 'new_vote' | 'vote_updated') => {
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
      await fetch(`${supabaseUrl}/functions/v1/wemeet-notify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          poll_id: pollId,
          participant_name: name,
          participant_email: email || undefined,
          event,
        }),
      })
    } catch {
      // Silent fail - notifications are best-effort
    }
  }

  const submitNew = async () => {
    if (!newName.trim()) return
    const allVotes: Record<string, VoteValue> = {}
    options.forEach(opt => {
      allVotes[opt.id] = newVotes[opt.id] || 'no'
    })
    setSaving(true)
    await onVoteSubmit(newName.trim(), allVotes)
    sendNotification(newName.trim(), newEmail.trim(), 'new_vote')
    setNewName('')
    setNewEmail('')
    setNewVotes({})
    setIsAdding(false)
    setSaving(false)
  }

  const handleDelete = async (name: string) => {
    setMenuOpen(null)
    if (confirm(`Remove ${name}'s votes?`)) {
      await onDeleteParticipant(name)
    }
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          {/* Month headers row */}
          <tr>
            <th />
            {(() => {
              const monthGroups: { label: string; span: number }[] = []
              options.forEach(opt => {
                const label = zonedSlotParts(opt.start_at, timezone).monthYear.toUpperCase()
                const last = monthGroups[monthGroups.length - 1]
                if (last && last.label === label) {
                  last.span++
                } else {
                  monthGroups.push({ label, span: 1 })
                }
              })
              return monthGroups.map((g, i) => (
                <th key={i} colSpan={g.span} className="text-left text-xs font-medium text-gray-400 pb-1 px-2">
                  {g.label}
                </th>
              ))
            })()}
          </tr>
          {/* Date columns */}
          <tr>
            <th className="text-left py-2 px-3 text-sm font-normal text-gray-500 min-w-[160px]" />
            {options.map(opt => {
              const parts = zonedSlotParts(opt.start_at, timezone)
              const count = optionCounts.find(c => c.optionId === opt.id)!
              const isBest = count.total === maxTotal && maxTotal > 0

              return (
                <th key={opt.id} className="text-center py-2 px-2 min-w-[80px]">
                  <div className="text-xs text-gray-500 uppercase">{parts.weekday}</div>
                  <div className={`text-lg font-semibold ${isBest ? 'text-primary-600' : 'text-gray-900'}`}>
                    {parts.day}
                  </div>
                  {opt.end_at && (
                    <>
                      <div className="text-xs text-gray-500">{parts.time}</div>
                      {opt.duration_minutes && (
                        <div className="text-xs text-gray-400">
                          {opt.duration_minutes >= 60
                            ? `${Math.floor(opt.duration_minutes / 60)}h${opt.duration_minutes % 60 ? opt.duration_minutes % 60 : ''}`
                            : `${opt.duration_minutes}m`}
                        </div>
                      )}
                    </>
                  )}
                  <div className={`text-xs mt-1 ${isBest ? 'text-primary-600 font-medium' : 'text-gray-400'}`}>
                    {count.total > 0 && (
                      <>
                        {count.total}{count.maybe > 0 && <span className="text-amber-500">*</span>}
                      </>
                    )}
                  </div>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {/* Existing participants */}
          {participants.map(name => {
            const isEditing = editingParticipant === name

            return (
              <tr key={name} className="hover:bg-gray-50">
                <td className="py-2 px-3 text-sm text-gray-700">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-medium shrink-0">
                      {name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <span className="truncate">{name}</span>
                    {/* Menu */}
                    <div className="relative ml-auto">
                      <button
                        onClick={() => setMenuOpen(menuOpen === name ? null : name)}
                        className="text-gray-300 hover:text-gray-500 cursor-pointer"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                      {menuOpen === name && (
                        <div className="absolute right-0 top-6 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-10 min-w-[120px]">
                          <button
                            onClick={() => startEditing(name)}
                            className="w-full text-left px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
                          >
                            Edit votes
                          </button>
                          <button
                            onClick={() => handleDelete(name)}
                            className="w-full text-left px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <span className="flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Remove</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </td>
                {options.map(opt => {
                  if (isEditing) {
                    const vote = editVotes[opt.id] || getVote(name, opt.id) || 'no'
                    return (
                      <td key={opt.id} className="text-center py-2 px-2">
                        <button
                          onClick={() => cycleVote(opt.id, true)}
                          className="cursor-pointer"
                        >
                          <VoteIcon vote={vote} />
                        </button>
                      </td>
                    )
                  }

                  const vote = getVote(name, opt.id)
                  return (
                    <td key={opt.id} className="text-center py-2 px-2">
                      <VoteIcon vote={vote} />
                    </td>
                  )
                })}
                {isEditing && (
                  <td className="py-2 px-2">
                    <button
                      onClick={saveEdit}
                      disabled={saving}
                      className="text-xs bg-primary-600 text-white px-2 py-1 rounded cursor-pointer"
                    >
                      Save
                    </button>
                  </td>
                )}
              </tr>
            )
          })}

          {/* Add new participant row */}
          {pollStatus === 'open' && (
            <>
              {isAdding ? (
                <tr className="bg-primary-50/50">
                  <td className="py-2 px-3">
                    <div className="space-y-1">
                      <input
                        type="text"
                        value={newName}
                        onChange={e => setNewName(e.target.value)}
                        placeholder="Your name"
                        autoFocus
                        className="w-full border border-gray-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                      />
                      <input
                        type="email"
                        value={newEmail}
                        onChange={e => setNewEmail(e.target.value)}
                        placeholder="Email (optional)"
                        className="w-full border border-gray-200 rounded px-2 py-1 text-xs text-gray-500 focus:outline-none focus:ring-2 focus:ring-primary-500"
                        onKeyDown={e => e.key === 'Enter' && submitNew()}
                      />
                    </div>
                  </td>
                  {options.map(opt => (
                    <td key={opt.id} className="text-center py-2 px-2">
                      <button
                        onClick={() => cycleVote(opt.id, false)}
                        className="cursor-pointer"
                      >
                        <VoteIcon vote={newVotes[opt.id] || 'no'} />
                      </button>
                    </td>
                  ))}
                  <td className="py-2 px-2 whitespace-nowrap">
                    <button
                      onClick={submitNew}
                      disabled={saving || !newName.trim()}
                      className="text-xs bg-primary-600 text-white px-2 py-1 rounded disabled:opacity-50 cursor-pointer"
                    >
                      {saving ? '...' : 'Save'}
                    </button>
                    <button
                      onClick={() => { setIsAdding(false); setNewName(''); setNewVotes({}) }}
                      className="text-xs text-gray-500 px-2 py-1 ml-1 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </td>
                </tr>
              ) : (
                <tr>
                  <td colSpan={options.length + 1} className="py-3 px-3">
                    <button
                      onClick={() => setIsAdding(true)}
                      className="flex items-center gap-1 text-sm text-primary-600 hover:text-primary-800 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      Add your availability
                    </button>
                  </td>
                </tr>
              )}
            </>
          )}
        </tbody>
      </table>
    </div>
  )
}

function VoteIcon({ vote }: { vote: VoteValue | null }) {
  if (vote === 'yes') {
    return <div className="w-7 h-7 rounded-full bg-emerald-500 flex items-center justify-center mx-auto"><Check className="w-4 h-4 text-white" /></div>
  }
  if (vote === 'maybe') {
    return <div className="w-7 h-7 rounded-full bg-amber-400 flex items-center justify-center mx-auto"><Minus className="w-4 h-4 text-white" /></div>
  }
  if (vote === 'no') {
    return <div className="w-7 h-7 rounded-full bg-gray-300 flex items-center justify-center mx-auto"><X className="w-4 h-4 text-white" /></div>
  }
  return <div className="w-7 h-7 rounded-full bg-gray-100 mx-auto" />
}
