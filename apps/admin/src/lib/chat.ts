import { useCallback, useEffect, useRef, useState } from 'react'
import { io, type Socket } from 'socket.io-client'
import { API_BASE_URL } from '../config'

/** Every message the backend's socket.io server emits (`chat_history`, `new_message`). */
export interface ChatMessage {
  id: string
  userId: string
  fullName: string
  profilePicturePath: string | null
  /** Null for an image-only message. */
  message: string | null
  /** Private upload path (uploads/chat/…), null for a text-only message. */
  imageUrl: string | null
  createdAt: string
}

export type ChatConnection = 'connecting' | 'live' | 'offline'

/** The server rejects longer messages. */
export const CHAT_MAX_LENGTH = 1000

/**
 * The global chat the mobile app shows to every signed-in user, over the backend's socket.io server.
 * On each (re)connect the server sends the last 50 messages, then every new message to everyone,
 * the sender included, so a sent message appears when the server has saved it.
 */
export function useChat(token: string) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [connection, setConnection] = useState<ChatConnection>('connecting')
  const [error, setError] = useState<string | null>(null)
  const socketRef = useRef<Socket | null>(null)

  useEffect(() => {
    let errorTimer: number | undefined
    const socket = io(API_BASE_URL, {
      auth: { token: `Bearer ${token}` },
      reconnectionDelay: 2000,
      reconnectionDelayMax: 10000,
    })
    socketRef.current = socket

    socket.on('connect', () => {
      setConnection('live')
      setError(null)
    })
    socket.on('disconnect', () => setConnection('connecting'))
    socket.on('connect_error', (err) => {
      setConnection('offline')
      setError(err.message === 'Invalid or expired token' ? 'Your session has expired. Sign in again to chat.' : 'Cannot reach the chat server. Retrying…')
    })
    socket.on('chat_history', (history: ChatMessage[]) => setMessages(history))
    socket.on('new_message', (message: ChatMessage) =>
      setMessages((current) => (current.some((m) => m.id === message.id) ? current : [...current, message])),
    )
    // Validation and rate-limit errors for something this client sent.
    socket.on('error', (err: { message?: string }) => {
      setError(err?.message ?? 'The message was not sent.')
      window.clearTimeout(errorTimer)
      errorTimer = window.setTimeout(() => setError(null), 5000)
    })

    return () => {
      window.clearTimeout(errorTimer)
      socket.disconnect()
      socketRef.current = null
    }
  }, [token])

  /** Sends text, an uploaded image path, or both. Returns false when not connected. */
  const send = useCallback((text?: string, imageUrl?: string) => {
    const socket = socketRef.current
    if (!socket?.connected) return false
    socket.emit('send_message', { ...(text ? { message: text } : {}), ...(imageUrl ? { imageUrl } : {}) })
    return true
  }, [])

  return { messages, connection, error, send }
}

/** Uploads an image for the chat; resolves to the path to send with the message. */
export async function uploadChatImage(file: File, token: string): Promise<string> {
  const body = new FormData()
  body.append('image', file)
  const res = await fetch(`${API_BASE_URL}/api/chat/images`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body,
  })
  const json = await res.json().catch(() => ({}))
  if (!res.ok || !json.success || !json.data?.imageUrl) throw new Error(json.message || 'The image could not be uploaded.')
  return json.data.imageUrl as string
}
