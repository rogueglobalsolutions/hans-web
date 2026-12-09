import Pill from '../../components/Pill'
import type { AdminContestEntry } from './contestUtils'

function IconHeart({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 20 20" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 16.5s-6.5-3.9-6.5-8.4A3.6 3.6 0 0 1 10 6a3.6 3.6 0 0 1 6.5 2.1c0 4.5-6.5 8.4-6.5 8.4Z" />
    </svg>
  )
}

interface ContestActionsProps {
  entry: AdminContestEntry
  liking: boolean
  disabled: boolean
  onLike: () => void
  onChooseWinner: () => void
}

/**
 * What an admin can do with an entry, by the state of its week:
 * like it while the week is open, pick it as winner when a closed week tied, otherwise its result.
 */
function ContestActions({ entry, liking, disabled, onLike, onChooseWinner }: ContestActionsProps) {
  if (entry.isWinner) return <Pill tone="done">Winner</Pill>

  if (entry.weekStatus === 'TIE' && entry.isTiedLeader) {
    return (
      <button type="button" className="dash-filter-btn dash-filter-btn-primary contest-btn" onClick={onChooseWinner}>
        Choose winner
      </button>
    )
  }

  if (entry.canLike) {
    return (
      <button
        type="button"
        className={`dash-filter-btn contest-btn contest-like-btn${entry.hearted ? ' liked' : ''}`}
        aria-pressed={entry.hearted}
        disabled={disabled}
        onClick={onLike}
      >
        <IconHeart filled={entry.hearted} />
        {liking ? 'Saving…' : entry.hearted ? 'Liked' : 'Like'}
      </button>
    )
  }

  return <span className="contest-closed">Voting closed</span>
}

export default ContestActions
