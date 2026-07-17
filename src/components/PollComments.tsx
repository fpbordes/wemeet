import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { MessageSquare } from 'lucide-react'

interface Comment {
  id: string
  poll_id: string
  author_name: string
  content: string
  created_at: string
}

interface PollCommentsProps {
  pollId: string
}

export default function PollComments({ pollId }: PollCommentsProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [name, setName] = useState('')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)

  const loadComments = async () => {
    const { data } = await supabase
      .from('meeting_poll_comments')
      .select('*')
      .eq('poll_id', pollId)
      .order('created_at')

    setComments(data || [])
  }

  useEffect(() => {
    loadComments()
  }, [pollId])

  const handleSubmit = async () => {
    if (!name.trim() || !content.trim()) return
    setSaving(true)

    await supabase
      .from('meeting_poll_comments')
      .insert({
        poll_id: pollId,
        author_name: name.trim(),
        content: content.trim(),
      })

    setContent('')
    await loadComments()
    setSaving(false)
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <div className="flex items-center gap-2 mb-4">
        <MessageSquare className="w-4 h-4 text-gray-500" />
        <span className="font-medium text-gray-900">Comments</span>
        <span className="text-xs text-gray-400">{comments.length}</span>
      </div>

      {comments.length > 0 && (
        <div className="space-y-3 mb-4">
          {comments.map(c => (
            <div key={c.id} className="text-sm">
              <span className="font-medium text-gray-900">{c.author_name}</span>
              <span className="text-gray-400 text-xs ml-2">
                {new Date(c.created_at).toLocaleDateString()}
              </span>
              <p className="text-gray-600 mt-0.5">{c.content}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Your name"
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm w-32 focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
        <input
          type="text"
          value={content}
          onChange={e => setContent(e.target.value)}
          placeholder="Leave a comment on this poll (visible to everyone)"
          className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          onKeyDown={e => e.key === 'Enter' && handleSubmit()}
        />
        <button
          onClick={handleSubmit}
          disabled={saving || !name.trim() || !content.trim()}
          className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm disabled:opacity-50 cursor-pointer"
        >
          Post
        </button>
      </div>
    </div>
  )
}
