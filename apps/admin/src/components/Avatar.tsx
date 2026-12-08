import { usePrivateFileUrl } from '../lib/privateFile'

interface AvatarProps {
  name: string
  size?: number
  /** Private upload path, e.g. uploads/profile-pictures/x.jpg. Falls back to initials. */
  photoPath?: string | null
  token?: string
}

// Titles are not part of a person's initials: "Dr. Maria Santos" reads MS, not DM.
const HONORIFICS = /^(dr|mr|mrs|ms|miss|mx|prof|sir|dra)\.?$/i

/** A person's profile picture, or their initials in a navy-tint circle. */
function Avatar({ name, size = 32, photoPath, token }: AvatarProps) {
  const { url } = usePrivateFileUrl(photoPath, token)

  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part && !HONORIFICS.test(part))
  const initials = ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'

  return (
    <span
      className={`avatar${url ? ' avatar-photo' : ''}`}
      style={size === 32 ? undefined : { width: size, height: size }}
      aria-hidden="true"
    >
      {url ? <img src={url} alt="" /> : initials}
    </span>
  )
}

export default Avatar
