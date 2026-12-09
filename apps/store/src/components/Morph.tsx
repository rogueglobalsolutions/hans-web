import { ViewTransition } from 'react'

/** Names an element so it can morph between pages (shop card photo to product photo). */
export function Morph({ id, children }: { id: string | null; children: React.ReactElement }) {
  if (!id) return children
  return (
    <ViewTransition name={`product-${id}`} share="morph" default="none">
      {children}
    </ViewTransition>
  )
}
