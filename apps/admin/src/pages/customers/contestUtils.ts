import type { PillTone } from '../../components/Pill'
import { API_BASE_URL, authHeaders } from '../products/utils'

export interface ContestMedia {
  id: string
  section: 'BEFORE' | 'AFTER'
  filePath: string
  fileType: string
}

/** How a contest week ended. OPEN while the week (Monday to Sunday, US Eastern) is still running. */
export type ContestWeekStatus = 'OPEN' | 'WINNER' | 'TIE' | 'NO_WINNER'

/** `/admin/ba/contest` and `/admin/ba/contest/:id`. The week fields come from the backend's contest-week service. */
export interface AdminContestEntry {
  id: string
  title: string
  description: string
  createdAt: string
  media: ContestMedia[]
  user: { id: string; fullName: string; email: string }
  heartCount: number
  hearted: boolean
  /** Monday of the entry's contest week, YYYY-MM-DD. */
  weekKey: string
  weekStatus: ContestWeekStatus
  isWinner: boolean
  /** One of the top-voted entries of a tied, closed week: an admin picks the winner. */
  isTiedLeader: boolean
  /** Voting is open only during the entry's own week. */
  canLike: boolean
}

const WEEK_DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const WEEK_YEAR = new Intl.DateTimeFormat('en-US', { year: 'numeric', timeZone: 'UTC' })

/** "Dec 7 – Dec 13, 2026" for the week that starts on `weekKey`. */
export function formatContestWeek(weekKey: string) {
  const start = new Date(`${weekKey}T00:00:00Z`)
  if (Number.isNaN(start.getTime())) return weekKey
  const end = new Date(start)
  end.setUTCDate(end.getUTCDate() + 6)
  return `${WEEK_DAY.format(start)} – ${WEEK_DAY.format(end)}, ${WEEK_YEAR.format(end)}`
}

export function contestWeekState(status: ContestWeekStatus): { label: string; tone: PillTone } {
  switch (status) {
    case 'OPEN':
      return { label: 'Voting open', tone: 'moving' }
    case 'WINNER':
      return { label: 'Winner chosen', tone: 'done' }
    case 'TIE':
      return { label: 'Tie: choose a winner', tone: 'waiting' }
    default:
      return { label: 'No votes', tone: 'neutral' }
  }
}

async function postJson<T>(path: string, token: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: authHeaders(token, body !== undefined),
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || !json.success) throw new Error(json.message || 'Request failed')
  return json.data as T
}

/** Adds or removes this admin's like. Only works while the entry's week is open. */
export function toggleContestLike(token: string, entryId: string) {
  return postJson<{ liked: boolean }>(`/api/admin/ba/contest/${entryId}/like`, token)
}

/** Picks the winner of a closed week that ended in a tie. Final: the app has no way to change it. */
export function resolveContestTie(token: string, weekKey: string, entryId: string) {
  return postJson<unknown>(`/api/admin/ba/contest/weeks/${weekKey}/resolve`, token, { entryId })
}
