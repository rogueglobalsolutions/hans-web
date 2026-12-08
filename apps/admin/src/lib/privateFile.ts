import { useEffect, useState } from 'react'
import { API_BASE_URL } from '../config'

// Private uploads (ID documents, profile pictures, training docs) need the admin token,
// so they're fetched as blobs and shown through object URLs. Each file is fetched once.
const cache = new Map<string, Promise<string | null>>()

export function loadPrivateFile(path: string, token: string): Promise<string | null> {
  const key = `${token.slice(-12)}:${path}`
  let pending = cache.get(key)
  if (!pending) {
    pending = fetch(`${API_BASE_URL}/${path.replace(/^\/+/, '')}`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => (res.ok ? URL.createObjectURL(await res.blob()) : null))
      .catch(() => null)
    cache.set(key, pending)
  }
  return pending
}

/** Object URL for a private upload, or null while loading or when it can't be read. */
export function usePrivateFileUrl(path: string | null | undefined, token: string | undefined) {
  const [state, setState] = useState<{ path: string; url: string | null } | null>(null)

  useEffect(() => {
    if (!path || !token) return
    let cancelled = false
    loadPrivateFile(path, token).then((url) => {
      if (!cancelled) setState({ path, url })
    })
    return () => {
      cancelled = true
    }
  }, [path, token])

  const ready = !!path && state?.path === path
  return { url: ready ? state.url : null, loading: !!path && !!token && !ready, failed: ready && !state.url }
}

/** Downloads a private upload with its original file name. */
export async function downloadPrivateFile(path: string, token: string, fileName: string) {
  const url = await loadPrivateFile(path, token)
  if (!url) throw new Error('Could not download this file')
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
}
