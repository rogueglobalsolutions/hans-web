/** Built-in brand logos from the mobile app (public/brands), used until one is uploaded in the admin. */
const BUILT_IN: Record<string, string> = { mint: '/brands/mint.png', klardie: '/brands/klardie.png' }

export function builtInBrandLogo(name: string): string | null {
  return BUILT_IN[name.normalize('NFD').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()] ?? null
}
