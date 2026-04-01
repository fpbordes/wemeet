export type VoteValue = 'yes' | 'no' | 'maybe'

export type PollStatus = 'open' | 'closed' | 'cancelled'

export interface Poll {
  id: string
  token: string
  admin_token: string
  title: string
  description: string | null
  location: string | null
  timezone: string
  status: PollStatus
  created_by_email: string | null
  created_by_name: string | null
  hide_participants: boolean
  chosen_option_id: string | null
  expires_at: string | null
  created_at: string
  updated_at: string
}

export interface PollOption {
  id: string
  poll_id: string
  start_at: string
  end_at: string | null
  duration_minutes: number | null
  sort_order: number
}

export interface PollResponse {
  id: string
  poll_id: string
  option_id: string
  participant_name: string
  participant_email: string | null
  vote: VoteValue
  created_at: string
}

export interface PollWithDetails extends Poll {
  options: PollOption[]
  responses: PollResponse[]
}

// For creating a new poll
export interface CreatePollInput {
  title: string
  description?: string
  location?: string
  timezone?: string
  created_by_email?: string
  created_by_name?: string
  options: { start_at: string; end_at?: string; duration_minutes?: number }[]
}
