import { useEffect, useMemo, useState,type FormEvent, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useRemote } from '../orders/drafts/useRemote'
import { IconArrowLeft } from '../products/shared'
import { hideBrokenImage, resolveImageUrl } from '../products/utils'
import {
  LEARNING_FORMATS,
  TRAINING_BRANDS,
  TRAINING_LEVELS,
  TRAINING_TYPES,
  formatUsd,
  trainingRequest,
  type Training,
} from './utils'
import '../products/Products.css'
import '../orders/Orders.css'
import './Trainings.css'

interface TrainingFormProps {
  token: string
}

interface FormState {
  type: string
  brand: string
  level: string
  learningFormats: string[]
  title: string
  speaker: string
  speakerIntro: string
  productsUsed: string
  areasCovered: string
  description: string
  location: string
  scheduledAt: string
  endsAt: string
}

const EMPTY: FormState = {
  type: '',
  brand: '',
  level: '',
  learningFormats: [],
  title: '',
  speaker: '',
  speakerIntro: '',
  productsUsed: '',
  areasCovered: '',
  description: '',
  location: '',
  scheduledAt: '',
  endsAt: '',
}

/** ISO string → value for <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(iso: string | null) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function fromTraining(t: Training): FormState {
  return {
    type: t.type,
    brand: t.brand,
    level: t.level,
    learningFormats: t.learningFormats ?? [],
    title: t.title,
    speaker: t.speaker,
    speakerIntro: t.speakerIntro ?? '',
    productsUsed: t.productsUsed ?? '',
    areasCovered: t.areasCovered ?? '',
    description: t.description ?? '',
    location: t.location ?? '',
    scheduledAt: toLocalInput(t.scheduledAt),
    endsAt: toLocalInput(t.endsAt),
  }
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="products-card orders-detail-card training-form-section">
      <h2>{title}</h2>
      {hint && <p className="orders-hint training-form-hint">{hint}</p>}
      {children}
    </section>
  )
}

/** A picked image file, or the training's current image, with a preview. */
function ImageField({ id, label, file, currentPath, onChange }: { id: string; label: string; file: File | null; currentPath: string | null; onChange: (file: File | null) => void }) {
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file])
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview)
  }, [preview])
  const shown = file ? preview : resolveImageUrl(currentPath)

  return (
    <div className="dialog-field">
      <label htmlFor={id}>{label}</label>
      <div className="training-image-field">
        <span className="training-image-preview">{shown ? <img src={shown} alt="" onError={hideBrokenImage} /> : 'No image'}</span>
        <div className="training-image-actions">
          <input id={id} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
          <p className="dialog-hint">{file ? file.name : currentPath ? 'Pick a file to replace it.' : 'JPG, PNG or WebP.'}</p>
        </div>
      </div>
    </div>
  )
}

function TrainingForm({ token }: TrainingFormProps) {
  const { trainingId } = useParams<{ trainingId: string }>()
  const editing = !!trainingId
  const navigate = useNavigate()
  const existing = useRemote(editing ? `training-form:${trainingId}` : null, () =>
    trainingRequest<Training>(token, `/api/trainings/${trainingId}`),
  )
  const [form, setForm] = useState<FormState>(EMPTY)
  const [loadedFor, setLoadedFor] = useState<string | null>(null)
  const [background, setBackground] = useState<File | null>(null)
  const [speakerImage, setSpeakerImage] = useState<File | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Fill the form once the training arrives (render-time sync, no effect needed).
  if (editing && existing.data && loadedFor !== existing.data.id) {
    setLoadedFor(existing.data.id)
    setForm(fromTraining(existing.data))
  }

  const training = existing.data
  const locked = !!training && ((training._count?.enrollments ?? 0) > 0 || (training._count?.applications ?? 0) > 0)
  const level = TRAINING_LEVELS.find((l) => l.label === form.level)
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }))
  const backTo = editing ? `/trainings/${trainingId}` : '/trainings'

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const missing: string[] = []
    if (!form.type) missing.push('type')
    if (!form.brand) missing.push('brand')
    if (!form.level) missing.push('level')
    if (form.learningFormats.length === 0) missing.push('learning format')
    if (!form.title.trim()) missing.push('title')
    if (!form.speaker.trim()) missing.push('speaker')
    if (!form.speakerIntro.trim()) missing.push('speaker introduction')
    if (!form.areasCovered.trim()) missing.push('areas covered')
    if (!form.description.trim()) missing.push('description')
    if (!form.location.trim()) missing.push('location')
    if (!form.scheduledAt) missing.push('start')
    if (!form.endsAt) missing.push('final session')
    if (missing.length) {
      setError(`Fill in: ${missing.join(', ')}.`)
      return
    }
    const start = new Date(form.scheduledAt)
    const end = new Date(form.endsAt)
    if (end < start) {
      setError('The final session can’t be before the start.')
      return
    }

    const body = new FormData()
    body.append('type', form.type)
    body.append('brand', form.brand)
    body.append('level', form.level)
    body.append('learningFormats', JSON.stringify(form.learningFormats))
    body.append('title', form.title.trim())
    body.append('speaker', form.speaker.trim())
    body.append('speakerIntro', form.speakerIntro.trim())
    body.append('productsUsed', form.productsUsed.trim())
    body.append('areasCovered', form.areasCovered.trim())
    body.append('description', form.description.trim())
    body.append('location', form.location.trim())
    body.append('scheduledAt', start.toISOString())
    body.append('endsAt', end.toISOString())
    if (background) body.append('backgroundImage', background)
    if (speakerImage) body.append('speakerImage', speakerImage)

    setSaving(true)
    setError('')
    try {
      const saved = await trainingRequest<Training>(token, editing ? `/api/admin/trainings/${trainingId}` : '/api/admin/trainings', {
        method: editing ? 'PATCH' : 'POST',
        body,
      })
      navigate(`/trainings/${saved.id ?? trainingId}`, { state: { notice: editing ? 'Training saved.' : 'Training created. It’s now open for registration in the app.' } })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save this training')
      setSaving(false)
    }
  }

  const heading = (
    <div className="dash-content-header">
      <div className="product-detail-heading">
        <button type="button" className="product-detail-back" onClick={() => navigate(backTo)}>
          <IconArrowLeft />
          {editing ? 'Training' : 'Trainings'}
        </button>
        <h1>{editing ? 'Edit training' : 'Create training'}</h1>
      </div>
    </div>
  )

  if (editing && !training) {
    return (
      <>
        {heading}
        <div className={`products-empty${existing.error ? ' products-error' : ''}`}>{existing.error || 'Loading…'}</div>
      </>
    )
  }

  return (
    <>
      {heading}

      {locked && (
        <div className="orders-banner-warning">
          <strong>This training can’t be edited</strong>
          Someone has already applied or enrolled. To change it, cancel it and create a new one.
        </div>
      )}

      <form className="training-form" onSubmit={handleSubmit}>
        <fieldset disabled={locked || saving} className="training-form-grid">
          <div className="orders-detail-col">
            <Section title="Basics">
              <div className="dialog-field">
                <label htmlFor="t-title">Title</label>
                <input id="t-title" type="text" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. MINT Lift® Group Hands-On Training" />
              </div>
              <div className="dialog-field-row">
                <div className="dialog-field">
                  <label htmlFor="t-type">Type</label>
                  <select id="t-type" value={form.type} onChange={(e) => set('type', e.target.value)}>
                    <option value="">Choose…</option>
                    {TRAINING_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="dialog-field">
                  <label htmlFor="t-brand">Brand</label>
                  <select id="t-brand" value={form.brand} onChange={(e) => set('brand', e.target.value)}>
                    <option value="">Choose…</option>
                    {TRAINING_BRANDS.map((b) => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="dialog-field">
                <label htmlFor="t-level">Level</label>
                <select id="t-level" value={form.level} onChange={(e) => set('level', e.target.value)}>
                  <option value="">Choose…</option>
                  {TRAINING_LEVELS.map((l) => (
                    <option key={l.label} value={l.label}>
                      {l.label} · {formatUsd(l.price)}
                    </option>
                  ))}
                </select>
                <p className="dialog-hint">
                  {level ? `${formatUsd(level.price)} per seat, ${level.hint}. The level sets the price.` : 'The level sets the price and product credits.'}
                </p>
              </div>
              <div className="dialog-field">
                <span className="training-form-label">Learning format</span>
                <div className="training-checks">
                  {LEARNING_FORMATS.map((f) => (
                    <label key={f} className="training-check">
                      <input
                        type="checkbox"
                        checked={form.learningFormats.includes(f)}
                        onChange={(e) =>
                          set('learningFormats', e.target.checked ? [...form.learningFormats, f] : form.learningFormats.filter((x) => x !== f))
                        }
                      />
                      {f}
                    </label>
                  ))}
                </div>
              </div>
            </Section>

            <Section title="Content" hint="Shown on the training page in the app.">
              <div className="dialog-field">
                <label htmlFor="t-description">Description</label>
                <textarea id="t-description" rows={5} value={form.description} onChange={(e) => set('description', e.target.value)} />
              </div>
              <div className="dialog-field">
                <label htmlFor="t-areas">Areas covered</label>
                <textarea id="t-areas" rows={3} value={form.areasCovered} onChange={(e) => set('areasCovered', e.target.value)} />
              </div>
              <div className="dialog-field">
                <label htmlFor="t-products">Products used (optional)</label>
                <textarea id="t-products" rows={2} value={form.productsUsed} onChange={(e) => set('productsUsed', e.target.value)} />
              </div>
            </Section>
          </div>

          <div className="orders-detail-col">
            <Section title="Schedule">
              <div className="dialog-field">
                <label htmlFor="t-location">Location</label>
                <input id="t-location" type="text" value={form.location} onChange={(e) => set('location', e.target.value)} placeholder="e.g. Brea, CA" />
              </div>
              <div className="dialog-field">
                <label htmlFor="t-start">Starts</label>
                <input
                  id="t-start"
                  type="datetime-local"
                  value={form.scheduledAt}
                  onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value, endsAt: f.endsAt || e.target.value }))}
                />
              </div>
              <div className="dialog-field">
                <label htmlFor="t-end">Final session</label>
                <input id="t-end" type="datetime-local" value={form.endsAt} min={form.scheduledAt || undefined} onChange={(e) => set('endsAt', e.target.value)} />
                <p className="dialog-hint">For a one-day training, use the same date as the start.</p>
              </div>
            </Section>

            <Section title="Speaker">
              <div className="dialog-field">
                <label htmlFor="t-speaker">Name</label>
                <input id="t-speaker" type="text" value={form.speaker} onChange={(e) => set('speaker', e.target.value)} />
              </div>
              <div className="dialog-field">
                <label htmlFor="t-intro">Introduction</label>
                <textarea id="t-intro" rows={4} value={form.speakerIntro} onChange={(e) => set('speakerIntro', e.target.value)} />
              </div>
              <ImageField id="t-speaker-img" label="Photo" file={speakerImage} currentPath={training?.speakerImagePath ?? null} onChange={setSpeakerImage} />
            </Section>

            <Section title="Cover image">
              <ImageField id="t-bg-img" label="Background" file={background} currentPath={training?.backgroundImagePath ?? null} onChange={setBackground} />
            </Section>
          </div>
        </fieldset>

        <div className="training-form-footer">
          {error && <p className="dialog-error">{error}</p>}
          <button type="button" className="dash-filter-btn" onClick={() => navigate(backTo)} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="dash-filter-btn dash-filter-btn-primary" disabled={saving || locked}>
            {saving ? 'Saving…' : editing ? 'Save changes' : 'Create training'}
          </button>
        </div>
      </form>
    </>
  )
}

export default TrainingForm
