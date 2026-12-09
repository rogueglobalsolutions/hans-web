export interface GalleryMedia {
  id: string
  section: 'BEFORE' | 'AFTER'
  /** The angle the photo shows, e.g. "Center Face". */
  label: string
  filePath: string
}

export interface GalleryEntry {
  id: string
  userId: string
  title: string
  description: string
  media: GalleryMedia[]
  createdAt: string
  user: { id: string; fullName: string; email: string; profilePicturePath: string | null }
}

export interface GalleryPair {
  label: string
  before: GalleryMedia | null
  after: GalleryMedia | null
}

/** Lines up before and after photos by angle, in the order the angles were uploaded. */
export function pairByLabel(media: GalleryMedia[]): GalleryPair[] {
  const pairs = new Map<string, GalleryPair>()
  for (const item of media) {
    const key = item.label.trim().toLowerCase() || item.id
    const pair = pairs.get(key) ?? { label: item.label.trim() || 'Photo', before: null, after: null }
    if (item.section === 'BEFORE' && !pair.before) pair.before = item
    else if (item.section === 'AFTER' && !pair.after) pair.after = item
    else {
      // A second photo for the same angle and section gets its own row.
      pairs.set(`${key}:${item.id}`, {
        label: pair.label,
        before: item.section === 'BEFORE' ? item : null,
        after: item.section === 'AFTER' ? item : null,
      })
      continue
    }
    pairs.set(key, pair)
  }
  return [...pairs.values()]
}

/** The pair shown on the list card: the first angle with both photos, or the first of each. */
export function coverPair(media: GalleryMedia[]): { before: GalleryMedia | null; after: GalleryMedia | null } {
  const complete = pairByLabel(media).find((pair) => pair.before && pair.after)
  if (complete) return complete
  return {
    before: media.find((m) => m.section === 'BEFORE') ?? null,
    after: media.find((m) => m.section === 'AFTER') ?? null,
  }
}

export function sectionName(section: GalleryMedia['section']) {
  return section === 'BEFORE' ? 'Before' : 'After'
}
