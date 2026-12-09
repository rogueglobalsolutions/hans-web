import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import Avatar from '../../components/Avatar'
import PrivateMedia from '../../components/PrivateMedia'
import { IconProductPlaceholder, IconSearch } from '../products/shared'
import { coverPair, type GalleryEntry, type GalleryMedia } from './galleryUtils'
import '../products/Products.css'
import './Gallery.css'

interface GalleryProps {
  token: string
  entries: GalleryEntry[]
  loading: boolean
  error: string
  tabs: ReactNode
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

function CoverPhoto({ item, side, token }: { item: GalleryMedia | null; side: string; token: string }) {
  return (
    <span className="gallery-cover-photo">
      {item ? (
        <PrivateMedia path={item.filePath} token={token} fallback={<IconProductPlaceholder />} />
      ) : (
        <IconProductPlaceholder />
      )}
      <span className="gallery-cover-tag">{side}</span>
    </span>
  )
}

function Gallery({ token, entries, loading, error, tabs }: GalleryProps) {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')

  const query = search.trim().toLowerCase()
  const filtered = query
    ? entries.filter(
        (entry) =>
          entry.title.toLowerCase().includes(query) ||
          entry.user.fullName.toLowerCase().includes(query) ||
          entry.user.email.toLowerCase().includes(query),
      )
    : entries

  return (
    <>
      <div className="products-toolbar">
        <div className="products-search">
          <IconSearch />
          <input
            type="text"
            placeholder="Search by title or submitter"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {tabs}
      </div>

      {loading ? (
        <div className="products-empty">Loading gallery&hellip;</div>
      ) : error ? (
        <div className="products-empty products-error">{error}</div>
      ) : filtered.length === 0 ? (
        entries.length === 0 ? (
          <div className="empty-state empty-state-inline">
            <p className="empty-state-title">No before &amp; after entries yet</p>
            <p className="empty-state-text">
              Treatment results that providers save in the app&rsquo;s Before &amp; After gallery appear here.
            </p>
          </div>
        ) : (
          <div className="products-empty">No entries match your search.</div>
        )
      ) : (
        <ul className="gallery-grid">
          {filtered.map((entry) => {
            const cover = coverPair(entry.media)
            const beforeCount = entry.media.filter((m) => m.section === 'BEFORE').length
            const afterCount = entry.media.length - beforeCount
            return (
              <li key={entry.id}>
                <button
                  type="button"
                  className="gallery-card"
                  onClick={() => navigate(`/customers/segments/gallery/${entry.id}`)}
                >
                  <span className="gallery-cover">
                    <CoverPhoto item={cover.before} side="Before" token={token} />
                    <CoverPhoto item={cover.after} side="After" token={token} />
                  </span>
                  <span className="gallery-card-body">
                    <span className="gallery-card-title">{entry.title}</span>
                    <span className="gallery-card-person">
                      <Avatar
                        name={entry.user.fullName}
                        size={22}
                        photoPath={entry.user.profilePicturePath}
                        token={token}
                      />
                      <span className="gallery-card-name">{entry.user.fullName}</span>
                    </span>
                    <span className="gallery-card-meta">
                      <span>{formatDate(entry.createdAt)}</span>
                      <span>
                        {beforeCount} before · {afterCount} after
                      </span>
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

export default Gallery
