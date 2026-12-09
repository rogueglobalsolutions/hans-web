import { usePrivateFileUrl } from '../lib/privateFile'

interface PrivateMediaProps {
  /** Private upload path, e.g. uploads/contest-media/x.jpg. */
  path: string
  token: string
  video?: boolean
  /** Video only: show controls and start playing (the full-size viewer). */
  playable?: boolean
  fallback?: React.ReactNode
}

/**
 * An image or video from a private upload folder. The backend only serves those with the admin
 * token, so a plain <img src> gets a 401: the file is fetched with the token and shown as a blob URL.
 */
function PrivateMedia({ path, token, video, playable, fallback = null }: PrivateMediaProps) {
  const { url, loading } = usePrivateFileUrl(path, token)

  if (!url) return loading ? <span className="private-media-loading" aria-hidden="true" /> : <>{fallback}</>
  if (video) return <video src={url} controls={playable} autoPlay={playable} muted={!playable} />
  return <img src={url} alt="" />
}

export default PrivateMedia
