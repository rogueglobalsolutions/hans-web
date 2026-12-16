import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth'
import { getCart, lineKey, MAX_LINE_QTY, saveCart } from '@/lib/cart'
import { getAccountCart, rememberAfterLogin } from '@/lib/cartSync'

/**
 * "Go to my cart" from the cart reminder email. Puts the items saved on the account (from the
 * app or the web, on any device) back into this browser's cart, keeping anything already there,
 * then opens the cart. Not signed in: sign in first, then come back here.
 */
export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    await rememberAfterLogin('/cart/restore')
    redirect('/login')
  }
  if (user.role === 'MED') {
    try {
      const saved = await getAccountCart()
      const lines = await getCart()
      const have = new Set(lines.map(lineKey))
      for (const line of saved) {
        if (!have.has(lineKey(line))) lines.push({ ...line, q: Math.min(MAX_LINE_QTY, Math.max(1, line.q)) })
      }
      await saveCart(lines)
    } catch (error) {
      console.error('Could not restore the saved cart:', error)
    }
  }
  redirect('/cart')
}
