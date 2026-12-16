import mintLogo from '../../assets/brands/mint.png'
import klardieLogo from '../../assets/brands/klardie.png'
import { resolveImageUrl } from './utils'

/** Built-in logos from the mobile app (hans-native/assets/vendors), used until one is uploaded. */
const BUILT_IN: Record<string, string> = { mint: mintLogo, klardie: klardieLogo }

function brandKey(name: string) {
  return name.normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()
}

export function builtInLogo(name: string | null | undefined) {
  return name ? BUILT_IN[brandKey(name)] ?? null : null
}

/** The logo a collection shows: the uploaded one, else the built-in one for its brand. */
export function collectionLogo(collection: { logoUrl?: string | null; ruleVendor: string | null; title: string }) {
  return resolveImageUrl(collection.logoUrl ?? null) ?? builtInLogo(collection.ruleVendor ?? collection.title)
}
