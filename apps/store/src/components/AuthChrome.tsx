'use client'

import { useEffect, useLayoutEffect } from 'react'

/**
 * Hides the store header and footer while a full-screen auth page is showing.
 *
 * With cacheComponents, Next keeps pages you left in the DOM (hidden, in React <Activity>) so going
 * back is instant. A CSS rule on `.auth-page` alone would then keep the header hidden on every page
 * after sign-in. Effects stop while a page is hidden, so this class is only on <html> while the auth
 * page is really on screen. See `.auth-open` / `.chrome-ready` in globals.css.
 */
export function AuthChrome() {
  useLayoutEffect(() => {
    const root = document.documentElement
    root.classList.add('auth-open')
    return () => root.classList.remove('auth-open')
  }, [])
  return null
}

/** Marks <html> once the app runs, so `.auth-open` takes over from the first-load CSS rule. */
export function ChromeReady() {
  useEffect(() => {
    document.documentElement.classList.add('chrome-ready')
  }, [])
  return null
}
