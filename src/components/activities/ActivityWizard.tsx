import { X, Check, ChevronLeft, ChevronRight, LocateFixed, Plus, Trash2, ImagePlus, Loader2, Save, Lock } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../features/auth/AuthContext'
import { useCategories } from '../../hooks/useCategories'
import { ApiError, apiGet } from '../../lib/api'
import {
  createActivity,
  updateActivity,
  type Activity,
  type ActivityInput,
  type OpeningDay,
  type OpeningHour,
} from '../../services/activities'
import { deleteCloudinaryPhoto, uploadImageToCloudinary } from '../../services/cloudinary'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'

type PhotoItem = { url: string; publicId?: string; persisted?: boolean }

function normalizePhotos(value: unknown, persisted = false): PhotoItem[] {
  if (!Array.isArray(value)) return []
  const out: PhotoItem[] = []
  for (const item of value) {
    if (typeof item === 'string') {
      if (item) out.push({ url: item, persisted })
      continue
    }
    if (item && typeof item === 'object' && typeof (item as { url?: unknown }).url === 'string') {
      const it = item as { url: string; publicId?: unknown; persisted?: unknown }
      if (!it.url) continue
      out.push({
        url: it.url,
        publicId: typeof it.publicId === 'string' ? it.publicId : undefined,
        persisted: typeof it.persisted === 'boolean' ? it.persisted : persisted,
      })
    }
  }
  return out
}

const STEPS = [
  'Informations',
  'Catégorie',
  'Services',
  'Contacts',
  'Horaires',
  'Localisation',
  'Photos',
] as const

const DAYS: Array<{ key: OpeningDay; label: string }> = [
  { key: 'MON', label: 'Lundi' },
  { key: 'TUE', label: 'Mardi' },
  { key: 'WED', label: 'Mercredi' },
  { key: 'THU', label: 'Jeudi' },
  { key: 'FRI', label: 'Vendredi' },
  { key: 'SAT', label: 'Samedi' },
  { key: 'SUN', label: 'Dimanche' },
]

/** Téléphone : 9 chiffres, sans indicatif (le code pays est ajouté côté client). */
const PHONE_RE = /^\d{9}$/
const MAX_PHOTO_BYTES = 10 * 1024 * 1024

function maxPhotosForPlan(code?: string) {
  if (code === 'PREMIUM') return 13
  if (code === 'PRO') return 11
  return 7
}

function photoLimitMessage(code?: string, max = 7) {
  if (code === 'PREMIUM') return `Vous avez atteint la limite de ${max} images par activité.`
  if (code === 'PRO') return `Le plan Pro permet au maximum ${max} images par activité. Passez en Premium pour ajouter plus d'images.`
  return `Le plan Gratuit permet au maximum ${max} images par activité. Payez avant de continuer pour ajouter plus d'images.`
}

const inputClass =
  'h-10 w-full rounded-[var(--radius-sm)] border border-border bg-background px-3 text-sm text-text-primary outline-none placeholder:text-text-muted focus:border-primary'

function defaultHours(): OpeningHour[] {
  return DAYS.map((day, index) => ({
    day: day.key,
    open: '08:00',
    close: '18:00',
    closed: index === 6,
  }))
}

interface FormState {
  title: string
  description: string
  category: string
  price: string
  location: string
  services: Array<{ name: string; price: string }>
  contacts: { phone: string; whatsapp: string; email: string }
  hours: OpeningHour[]
  address: { city: string; district: string; street: string }
  latitude: number | null
  longitude: number | null
}

function emptyForm(category: string, phone: string): FormState {
  return {
    title: '',
    description: '',
    category,
    price: '',
    location: '',
    services: [],
    contacts: { phone, whatsapp: '', email: '' },
    hours: defaultHours(),
    address: { city: '', district: '', street: '' },
    latitude: null,
    longitude: null,
  }
}

function fromActivity(activity: Activity): FormState {
  return {
    title: activity.title,
    description: activity.description,
    category: activity.category,
    price: activity.price ?? '',
    location: activity.location ?? '',
    services: activity.services.map((s) => ({ name: s.name, price: s.price ?? '' })),
    contacts: {
      phone: activity.contacts.phone ?? '',
      whatsapp: activity.contacts.whatsapp ?? '',
      email: activity.contacts.email ?? '',
    },
    hours:
      activity.openingHours.length === 7
        ? activity.openingHours
        : defaultHours().map((fallback) => {
            const saved = activity.openingHours.find((h) => h.day === fallback.day)
            return saved ?? fallback
          }),
    address: {
      city: activity.address.city ?? '',
      district: activity.address.district ?? '',
      street: activity.address.street ?? '',
    },
    latitude: activity.latitude ?? null,
    longitude: activity.longitude ?? null,
  }
}

interface ActivityWizardProps {
  initial?: Activity
  aiDraft?: { title: string; description: string; services: Array<{ name: string; price: string }> }
  createdViaAi?: boolean
  onClose: () => void
  onSaved: () => void
}

export function ActivityWizard({ initial, aiDraft, createdViaAi = false, onClose, onSaved }: ActivityWizardProps) {
  const { user } = useAuth()
  const categories = useCategories()
  const editing = Boolean(initial)

  const [step, setStep] = useState(0)
  const [form, setForm] = useState<FormState>(() => {
    if (initial) return fromActivity(initial)
    try {
      if (!editing && !aiDraft) {
        const saved = localStorage.getItem('ligan_activity_draft')
        if (saved) {
          const draft = JSON.parse(saved)
          return draft.form
        }
      }
    } catch {}
    const base = emptyForm('', user?.phone?.startsWith('+237') ? user.phone.slice(5) : (user?.phone ?? ''))
    if (aiDraft && !editing) {
      return {
        ...base,
        title: aiDraft.title,
        description: aiDraft.description,
        services: aiDraft.services.length > 0 ? aiDraft.services : base.services,
      }
    }
    return base
  })
  const [photos, setPhotos] = useState<PhotoItem[]>(() => {
    if (initial?.photos) return normalizePhotos(initial.photos, true)
    try {
      if (!editing && !aiDraft) {
        const saved = localStorage.getItem('ligan_activity_draft')
        if (saved) {
          const draft = JSON.parse(saved)
          return normalizePhotos(draft.photos)
        }
      }
    } catch {}
    return []
  })
  const [uploading, setUploading] = useState(false)
  const [planCode, setPlanCode] = useState<string>('FREE')
  const [photoBlockReason, setPhotoBlockReason] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    apiGet<{ planCode?: string }>('/api/subscriptions/me')
      .then((data) => {
        if (!cancelled && data?.planCode) setPlanCode(data.planCode)
      })
      .catch(() => {
        // En cas d'erreur, on garde la limite FREE côté interface.
      })
    return () => {
      cancelled = true
    }
  }, [])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [geoBusy, setGeoBusy] = useState(false)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [leaveOpen, setLeaveOpen] = useState(false)

  /* Sélection de catégorie façon « autocomplétion » : l'utilisateur tape, la
     liste se filtre, puis il choisit dans la liste. */
  const [catQuery, setCatQuery] = useState(() => form.category)
  const [catOpen, setCatOpen] = useState(false)
  const catBoxRef = useRef<HTMLDivElement>(null)

  const normalized = (value: string) =>
    value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

  const filteredCategories = useMemo(() => {
    const q = normalized(catQuery.trim())
    if (!q) return categories
    return categories.filter((cat) => normalized(cat.label).includes(q))
  }, [catQuery, categories])

  const onCategoryInput = (value: string) => {
    setCatQuery(value)
    setCatOpen(true)
    const match = categories.find((cat) => normalized(cat.label) === normalized(value.trim()))
    patch({ category: match ? match.label : '' })
  }

  const selectCategory = (label: string) => {
    patch({ category: label })
    setCatQuery(label)
    setCatOpen(false)
  }

  useEffect(() => {
    if (!catOpen) return
    const onDown = (e: MouseEvent) => {
      if (catBoxRef.current && !catBoxRef.current.contains(e.target as Node)) setCatOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [catOpen])

  const hasUnsavedChanges = useMemo(() => {
    if (editing) return false
    if (aiDraft && form.title.trim()) return true
    if (
      form.title.trim() ||
      form.description.trim() ||
      form.category.trim() ||
      form.services.some((s) => s.name.trim()) ||
      photos.length > 0
    )
      return true
    return false
  }, [aiDraft, editing, form.category, form.description, form.services, form.title, photos.length])

  const saveDraft = () => {
    try {
      const draft = {
        form,
        photos,
        createdViaAi,
        aiDraft,
        savedAt: new Date().toISOString(),
      }
      localStorage.setItem('ligan_activity_draft', JSON.stringify(draft))
    } catch {}
    onClose()
  }

  const discardDraft = () => {
    try { localStorage.removeItem('ligan_activity_draft') } catch {}
    // Nettoyage best-effort des images Cloudinary uploadées pendant la création.
    if (!editing) {
      for (const p of photos) {
        if (p.url.includes('res.cloudinary.com')) {
          void deleteCloudinaryPhoto({ publicId: p.publicId, url: p.url })
        }
      }
    }
    onClose()
  }

  const handleClose = () => {
    if (editing) {
      onClose()
      return
    }
    if (hasUnsavedChanges) {
      // Boîte de confirmation intégrée à l'application (pas de window.confirm natif).
      setLeaveOpen(true)
      return
    }
    discardDraft()
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      if (leaveOpen) {
        setLeaveOpen(false)
        return
      }
      if (catOpen) {
        setCatOpen(false)
        return
      }
      if (editing) {
        onClose()
        return
      }
      if (hasUnsavedChanges) {
        setLeaveOpen(true)
        return
      }
      discardDraft()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, hasUnsavedChanges, editing, leaveOpen, catOpen])

  useEffect(() => {
    if (!editing && aiDraft && form.services.length === 0) {
      patch({ services: aiDraft.services.length > 0 ? aiDraft.services : [{ name: '', price: '' }] })
    } else if (!editing && form.services.length === 0) {
      patch({ services: [{ name: '', price: '' }] })
    }
  }, [aiDraft, editing])

  const patch = (partial: Partial<FormState>) => setForm((f) => ({ ...f, ...partial }))

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setGeoError('La géolocalisation n’est pas disponible sur cet appareil.')
      return
    }
    setGeoBusy(true)
    setGeoError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        patch({ latitude: pos.coords.latitude, longitude: pos.coords.longitude })
        setGeoBusy(false)
      },
      () => {
        setGeoError('Position introuvable — autorisez l’accès à votre position puis réessayez.')
        setGeoBusy(false)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    )
  }

  const validateStep = (index: number): string | null => {
    switch (index) {
      case 0:
        if (form.title.trim().length < 3) return 'Le titre doit contenir au moins 3 caractères.'
        if (form.description.trim().length < 10) return 'La description doit contenir au moins 10 caractères.'
        return null
      case 1:
        if (!form.category) return 'Choisissez une catégorie.'
        return null
      case 2:
        if (form.services.some((s) => s.name.trim().length > 0 && s.name.trim().length < 2))
          return 'Chaque prestation doit contenir au moins 2 caractères.'
        const hasValid = form.services.some((s) => s.name.trim().length >= 2)
        if (!hasValid) return 'Indiquez au moins une prestation proposée.'
        return null
      case 3:
        if (!PHONE_RE.test(form.contacts.phone.trim()))
          return 'Le numéro de téléphone doit contenir 9 chiffres.'
        if (form.contacts.whatsapp.trim() && !PHONE_RE.test(form.contacts.whatsapp.trim()))
          return 'Le numéro WhatsApp doit contenir 9 chiffres.'
        if (form.contacts.email.trim() && !/^\S+@\S+\.\S+$/.test(form.contacts.email.trim()))
          return 'L’adresse email est invalide.'
        return null
      case 4:
        if (!form.hours.some((h) => !h.closed)) return 'Indiquez au moins un jour d’ouverture.'
        if (form.hours.some((h) => !h.closed && (!h.open || !h.close)))
          return 'Renseignez les horaires de chaque jour ouvert.'
        return null
      case 5:
        if (form.address.city.trim().length < 2) return 'La ville est requise.'
        return null
      default:
        return null
    }
  }

  const goNext = () => {
    const problem = validateStep(step)
    if (problem) {
      setError(problem)
      return
    }
    setError(null)
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  const handleFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (files.length === 0) return
    if (uploading) {
      setError('Un envoi est déjà en cours, patientez.')
      return
    }

    setError(null)
    const maxPhotos = maxPhotosForPlan(planCode)
    const room = maxPhotos - photos.length
    if (room <= 0) {
      setPhotoBlockReason(photoLimitMessage(planCode, maxPhotos))
      return
    }
    const accepted: File[] = []
    for (const file of files) {
      if (accepted.length >= room) {
        setPhotoBlockReason(photoLimitMessage(planCode, maxPhotos))
        break
      }
      if (file.size > MAX_PHOTO_BYTES) {
        setError(`« ${file.name} » est trop volumineuse (max 10 Mo avant compression).`)
        continue
      }
      if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {
        setError(`« ${file.name} » n’est pas un JPEG, PNG, WebP ou GIF.`)
        continue
      }
      accepted.push(file)
    }
    if (accepted.length === 0) return

    setUploading(true)
    try {
      for (const file of accepted) {
        const result = await uploadImageToCloudinary(file)
        setPhotos((list) => [...list, { url: result.secure_url, publicId: result.public_id }])
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : (err as Error).message)
    } finally {
      setUploading(false)
    }
  }

  const removePhoto = async (url: string) => {
    const target = photos.find((p) => p.url === url)
    setPhotos((list) => list.filter((p) => p.url !== url))
    setPhotoBlockReason(null)
    // En création: supprimer tout de suite sur Cloudinary.
    // En édition: supprimer seulement les images ajoutées pendant cette session (pas encore sauvegardées),
    // pour éviter de casser la fiche si l'utilisateur annule.
    const shouldDeleteRemote = Boolean(target?.url.includes('res.cloudinary.com')) && (!editing || !target?.persisted)
    if (shouldDeleteRemote) {
      await deleteCloudinaryPhoto({ publicId: target?.publicId, url: target?.url })
    }
  }

  const buildInput = (): ActivityInput => ({
    title: form.title.trim(),
    description: form.description.trim(),
    category: form.category,
    price: form.price.trim() || undefined,
    location: form.location.trim() || undefined,
    services: form.services
      .filter((s) => s.name.trim())
      .map((s) => ({ name: s.name.trim(), price: s.price.trim() || undefined })),
    contacts: {
      phone: form.contacts.phone.trim(),
      ...(form.contacts.whatsapp.trim() ? { whatsapp: form.contacts.whatsapp.trim() } : {}),
      ...(form.contacts.email.trim() ? { email: form.contacts.email.trim() } : {}),
    },
    openingHours: form.hours,
    address: {
      city: form.address.city.trim(),
      ...(form.address.district.trim() ? { district: form.address.district.trim() } : {}),
      ...(form.address.street.trim() ? { street: form.address.street.trim() } : {}),
    },
    ...(form.latitude !== null && form.longitude !== null
      ? { latitude: form.latitude, longitude: form.longitude }
      : {}),
    photos: photos.map((p) => p.url),
  })

  const submit = async () => {
    if (uploading) {
      setError('Attendez la fin de l’envoi des photos.')
      return
    }
    // Validation complète : la première étape invalide reçoit le focus.
    for (let i = 0; i < STEPS.length; i += 1) {
      const problem = validateStep(i)
      if (problem) {
        setError(problem)
        setStep(i)
        return
      }
    }
    setError(null)
    setSaving(true)
    try {
      const body = buildInput()
      if (editing && initial?.id) {
        await updateActivity(initial.id, body)
      } else {
        const res = await createActivity({ ...body, createdViaAi } as any)
        if (res.warning) {
          setError(res.warning)
          try { localStorage.removeItem('ligan_activity_draft') } catch {}
          onSaved()
          return
        }
      }
      try { localStorage.removeItem('ligan_activity_draft') } catch {}
      onSaved()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Enregistrement impossible. Réessayez.')
    } finally {
      setSaving(false)
    }
  }

  const maxPhotos = maxPhotosForPlan(planCode)
  const photoCount = photos.length
  const stepLabel = useMemo(() => `Étape ${step + 1} sur ${STEPS.length}`, [step])

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-black/40 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={editing ? 'Modifier l’activité' : 'Publier une activité'}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose()
      }}
    >
      <div className="mx-auto my-6 w-full max-w-3xl rounded-[var(--radius-md)] border border-border bg-surface shadow-[var(--shadow-lg)]">
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight text-text-primary">
              {editing ? 'Modifier l’activité' : 'Publier une activité'}
            </h2>
            <p className="mt-0.5 text-xs text-text-muted">{stepLabel} — {STEPS[step]}</p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fermer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-text-secondary transition-colors hover:bg-background hover:text-text-primary"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <ol className="hidden gap-1.5 overflow-x-auto border-b border-border bg-background/50 px-5 py-3 sm:flex">
          {STEPS.map((label, i) => {
            const done = i < step
            const active = i === step
            return (
              <li key={label}>
                <button
                  type="button"
                  disabled={i > step && !editing}
                  onClick={() => setStep(i)}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-sm)] border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? 'border-border bg-surface text-text-primary'
                      : done
                        ? 'border-transparent text-text-secondary hover:bg-surface'
                        : 'border-transparent text-text-muted'
                  } disabled:cursor-default`}
                >
                  <span
                    className={`inline-flex h-4 w-4 items-center justify-center rounded-[var(--radius-full)] text-[10px] ${
                      done ? 'bg-success text-white' : active ? 'bg-primary text-primary-contrast' : 'bg-border-light text-text-muted'
                    }`}
                  >
                    {done ? <Check className="h-3 w-3" aria-hidden /> : i + 1}
                  </span>
                  {label}
                </button>
              </li>
            )
          })}
        </ol>
        <p className="border-b border-border bg-background/50 px-5 py-3 text-sm font-medium text-text-secondary sm:hidden">
          Étape {step + 1}/{STEPS.length} : <span className="text-text-primary">{STEPS[step]}</span>
        </p>

        <div className="px-5 py-5">
          {error ? (
            <Alert variant="error" className="mb-4">
              {error}
            </Alert>
          ) : null}

          {step === 0 ? (
            <div className="space-y-4">
              {createdViaAi && !editing ? (
                <Alert variant="info">
                  Formulaire pré-rempli par l'IA. Vérifiez et complétez les informations avant de publier.
                </Alert>
              ) : null}
              {!editing && !createdViaAi ? (
                <Button type="button" variant="outline" size="sm" onClick={() => window.dispatchEvent(new CustomEvent('ligan:open-ai-generator'))}>
                  Générer avec l'IA
                </Button>
              ) : null}
              <div>
                <label htmlFor="wiz-title" className="mb-1 block text-sm font-medium text-text-primary">
                  Titre de l’activité *
                </label>
                <input
                  id="wiz-title"
                  value={form.title}
                  onChange={(e) => patch({ title: e.target.value })}
                  required
                  minLength={3}
                  maxLength={120}
                  placeholder="Ex : Réparation de fuite d’eau à domicile"
                  className={inputClass}
                />
                <p className="mt-1 text-right text-xs text-text-muted">{form.title.length}/120</p>
              </div>
              <div>
                <label htmlFor="wiz-desc" className="mb-1 block text-sm font-medium text-text-primary">
                  Description *
                </label>
                <textarea
                  id="wiz-desc"
                  value={form.description}
                  onChange={(e) => patch({ description: e.target.value })}
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={6}
                  placeholder="Présentez votre savoir-faire, votre expérience et votre zone d’intervention…"
                  className={`${inputClass} h-auto py-2.5`}
                />
                <p className="mt-1 text-right text-xs text-text-muted">{form.description.length}/2000</p>
              </div>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="space-y-4">
              <div>
                <label htmlFor="wiz-cat" className="mb-1 block text-sm font-medium text-text-primary">
                  Catégorie *
                </label>
                <div className="relative" ref={catBoxRef}>
                  <input
                    id="wiz-cat"
                    role="combobox"
                    aria-expanded={catOpen}
                    aria-controls="wiz-cat-list"
                    aria-autocomplete="list"
                    autoComplete="off"
                    value={catQuery}
                    onChange={(e) => onCategoryInput(e.target.value)}
                    onFocus={() => setCatOpen(true)}
                    placeholder="Commencez à taper… (ex : plomb)"
                    className={inputClass}
                  />
                  {catOpen ? (
                    <ul
                      id="wiz-cat-list"
                      role="listbox"
                      className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-[var(--radius-sm)] border border-border bg-surface py-1 shadow-[var(--shadow-md)]"
                    >
                      {filteredCategories.length === 0 ? (
                        <li className="px-3 py-2 text-sm text-text-muted">Aucune catégorie trouvée.</li>
                      ) : (
                        filteredCategories.map((cat) => (
                          <li key={cat.slug}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={form.category === cat.label}
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => selectCategory(cat.label)}
                              className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-background ${
                                form.category === cat.label
                                  ? 'bg-primary-light font-medium text-primary'
                                  : 'text-text-primary'
                              }`}
                            >
                              <cat.icon className="h-4 w-4 shrink-0" aria-hidden />
                              {cat.label}
                            </button>
                          </li>
                        ))
                      )}
                    </ul>
                  ) : null}
                </div>
                <p className="mt-1 text-xs text-text-muted">
                  Tapez quelques lettres puis choisissez la catégorie dans la liste.
                </p>
              </div>
              <div>
                <label htmlFor="wiz-price" className="mb-1 block text-sm font-medium text-text-primary">
                  Tarif indicatif (optionnel)
                </label>
                <input
                  id="wiz-price"
                  value={form.price}
                  onChange={(e) => patch({ price: e.target.value })}
                  maxLength={60}
                  placeholder="Ex : 5 000 FCFA / intervention"
                  className={inputClass}
                />
                <p className="mt-1 text-xs text-text-muted">
                  Laissez vide pour « à convenir ». Vous pourrez le modifier à tout moment.
                </p>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div>
              <p className="mb-3 text-sm text-text-secondary">
                Liste vos prestations proposées. Indiquez au moins votre première prestation. Le tarif est facultatif.
              </p>
              <div className="space-y-2">
                {form.services.map((service, index) => (
                  <div key={index} className="flex flex-col gap-2 sm:flex-row">
                    <input
                      value={service.name}
                      onChange={(e) =>
                        patch({
                          services: form.services.map((s, i) => (i === index ? { ...s, name: e.target.value } : s)),
                        })
                      }
                      maxLength={80}
                      placeholder="Ex : Coupe homme + barbe"
                      aria-label={`Prestation ${index + 1}`}
                      className={inputClass}
                    />
                    <div className="flex gap-2">
                      <input
                        value={service.price}
                        onChange={(e) =>
                          patch({
                            services: form.services.map((s, i) => (i === index ? { ...s, price: e.target.value } : s)),
                          })
                        }
                        maxLength={60}
                        placeholder="Tarif (facultatif)"
                        aria-label={`Tarif de la prestation ${index + 1}`}
                        className={`${inputClass} w-full sm:w-44 shrink-0`}
                      />
                      {form.services.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => patch({ services: form.services.filter((_, i) => i !== index) })}
                          aria-label={`Retirer la prestation ${index + 1}`}
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-border text-text-secondary transition-colors hover:border-error hover:text-error"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
              {form.services.length < 20 ? (
                <button
                  type="button"
                  onClick={() => patch({ services: [...form.services, { name: '', price: '' }] })}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-hover"
                >
                  <Plus className="h-4 w-4" aria-hidden />
                  Ajouter une prestation
                </button>
              ) : null}
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-4">
              <div>
                <label htmlFor="wiz-phone" className="mb-1 block text-sm font-medium text-text-primary">
                  Téléphone *
                </label>
                <div className="relative">
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 left-0 flex select-none items-center border-r border-border bg-surface px-3 text-sm font-medium text-text-secondary"
                  >
                    +237
                  </span>
                  <input
                    id="wiz-phone"
                    type="tel"
                    inputMode="numeric"
                    value={form.contacts.phone}
                    onChange={(e) => patch({ contacts: { ...form.contacts, phone: e.target.value } })}
                    placeholder="690000000"
                    maxLength={9}
                    className={`${inputClass} pl-[4.4rem]`}
                  />
                </div>
                <p className="mt-1 text-xs text-text-muted">Affiché sur votre fiche publique.</p>
              </div>
              <div>
                <label htmlFor="wiz-wa" className="mb-1 block text-sm font-medium text-text-primary">
                  WhatsApp (optionnel)
                </label>
                <div className="relative">
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 left-0 flex select-none items-center border-r border-border bg-surface px-3 text-sm font-medium text-text-secondary"
                  >
                    +237
                  </span>
                  <input
                    id="wiz-wa"
                    type="tel"
                    inputMode="numeric"
                    value={form.contacts.whatsapp}
                    onChange={(e) => patch({ contacts: { ...form.contacts, whatsapp: e.target.value } })}
                    placeholder="Identique au téléphone si vide"
                    maxLength={9}
                    className={`${inputClass} pl-[4.4rem]`}
                  />
                </div>
              </div>
              <div>
                <label htmlFor="wiz-email" className="mb-1 block text-sm font-medium text-text-primary">
                  Email de contact (optionnel)
                </label>
                <input
                  id="wiz-email"
                  type="email"
                  value={form.contacts.email}
                  onChange={(e) => patch({ contacts: { ...form.contacts, email: e.target.value } })}
                  maxLength={254}
                  placeholder="contact@exemple.com"
                  className={inputClass}
                />
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div>
              <p className="mb-3 text-sm text-text-secondary">
                Décochez un jour pour le marquer fermé. Horaires au format 24 h.
              </p>
              <div className="divide-y divide-border overflow-hidden rounded-[var(--radius-md)] border border-border bg-surface">
                {DAYS.map((day, index) => {
                  const hour = form.hours[index]
                  const isOpen = !hour.closed
                  return (
                    <div key={day.key} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                      <label className="flex w-32 cursor-pointer items-center gap-2 text-sm font-medium text-text-primary">
                        <input
                          type="checkbox"
                          checked={isOpen}
                          onChange={(e) =>
                            patch({
                              hours: form.hours.map((h, i) => (i === index ? { ...h, closed: !e.target.checked } : h)),
                            })
                          }
                          className="h-4 w-4 accent-primary"
                        />
                        {day.label}
                      </label>
                      {isOpen ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="time"
                            value={hour.open}
                            onChange={(e) =>
                              patch({ hours: form.hours.map((h, i) => (i === index ? { ...h, open: e.target.value } : h)) })
                            }
                            aria-label={`Ouverture ${day.label}`}
                            className="h-9 rounded-[var(--radius-sm)] border border-border bg-background px-2 text-sm text-text-primary outline-none focus:border-primary"
                          />
                          <span className="text-text-muted">→</span>
                          <input
                            type="time"
                            value={hour.close}
                            onChange={(e) =>
                              patch({ hours: form.hours.map((h, i) => (i === index ? { ...h, close: e.target.value } : h)) })
                            }
                            aria-label={`Fermeture ${day.label}`}
                            className="h-9 rounded-[var(--radius-sm)] border border-border bg-background px-2 text-sm text-text-primary outline-none focus:border-primary"
                          />
                        </div>
                      ) : (
                        <span className="text-sm text-text-muted">Fermé</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          ) : null}

          {step === 5 ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="wiz-city" className="mb-1 block text-sm font-medium text-text-primary">
                    Ville *
                  </label>
                  <input
                    id="wiz-city"
                    value={form.address.city}
                    onChange={(e) => patch({ address: { ...form.address, city: e.target.value } })}
                    maxLength={80}
                    placeholder="Ex : Douala"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="wiz-district" className="mb-1 block text-sm font-medium text-text-primary">
                    Quartier (optionnel)
                  </label>
                  <input
                    id="wiz-district"
                    value={form.address.district}
                    onChange={(e) => patch({ address: { ...form.address, district: e.target.value } })}
                    maxLength={80}
                    placeholder="Ex : Akwa"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="wiz-street" className="mb-1 block text-sm font-medium text-text-primary">
                    Rue / point de repère (optionnel)
                  </label>
                  <input
                    id="wiz-street"
                    value={form.address.street}
                    onChange={(e) => patch({ address: { ...form.address, street: e.target.value } })}
                    maxLength={120}
                    placeholder="Ex : Rue Njo-Njo, face pharmacie"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="wiz-zone" className="mb-1 block text-sm font-medium text-text-primary">
                    Zone d’intervention (optionnel)
                  </label>
                  <input
                    id="wiz-zone"
                    value={form.location}
                    onChange={(e) => patch({ location: e.target.value })}
                    maxLength={120}
                    placeholder="Ex : Douala et environs"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="mt-4 rounded-[var(--radius-sm)] border border-dashed border-border bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-text-primary">Position exacte (optionnel)</p>
                    <p className="text-xs text-text-muted">
                      Utilisée pour vous trouver dans les résultats « près de moi ».
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {form.latitude !== null && form.longitude !== null ? (
                      <span className="inline-flex items-center gap-2 text-xs tabular-nums text-text-secondary">
                        <span className="rounded-[var(--radius-sm)] bg-success-light px-2 py-1 font-medium text-success">
                          {form.latitude.toFixed(4)}, {form.longitude.toFixed(4)}
                        </span>
                        <button
                          type="button"
                          onClick={() => patch({ latitude: null, longitude: null })}
                          className="text-text-muted underline-offset-2 hover:text-text-primary hover:underline"
                        >
                          Effacer
                        </button>
                      </span>
                    ) : null}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={locate}
                      disabled={geoBusy}
                    >
                      {geoBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      ) : (
                        <LocateFixed className="h-4 w-4" aria-hidden />
                      )}
                      {geoBusy ? 'Localisation…' : form.latitude !== null ? 'Actualiser' : 'Me localiser'}
                    </Button>
                  </div>
                </div>
                {geoError ? <p className="mt-2 text-xs text-secondary">{geoError}</p> : null}
              </div>
            </div>
          ) : null}

          {step === 6 ? (
            <div>
              {photoBlockReason ? (
                <div className="mb-4 rounded-[var(--radius-md)] border border-warning/40 bg-warning/10 p-4">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 rounded-full bg-warning/15 p-2 text-warning">
                      <Lock className="h-4 w-4" aria-hidden />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-text-primary">Paiement requis</p>
                      <p className="mt-1 text-sm text-text-secondary">{photoBlockReason}</p>
                      <Link
                        to="/dashboard?section=subscription"
                        className="mt-3 inline-flex items-center rounded-[var(--radius-sm)] bg-primary px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
                      >
                        Voir les tarifs / Payer
                      </Link>
                    </div>
                  </div>
                </div>
              ) : null}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-text-secondary">
                  {uploading ? (
                    <span className="inline-flex items-center gap-1.5 text-primary">
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      Envoi de la photo vers le cloud…
                    </span>
                  ) : (
                    <>JPEG, PNG, WebP ou GIF — {photoCount}/{maxPhotos} images (compressées automatiquement avant l’envoi).</>
                  )}
                </p>
                {photoCount >= maxPhotos ? (
                  <button
                    type="button"
                    onClick={() => setPhotoBlockReason(photoLimitMessage(planCode, maxPhotos))}
                    className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text-primary transition-colors hover:border-text-muted"
                  >
                    <ImagePlus className="h-4 w-4" aria-hidden />
                    Ajouter des photos
                  </button>
                ) : (
                  <label className={`inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text-primary transition-colors ${uploading ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-text-muted'}`}>
                    <ImagePlus className="h-4 w-4" aria-hidden />
                    Ajouter des photos
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      multiple
                      disabled={uploading}
                      onChange={handleFiles}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              {photoCount === 0 ? (
                <div className="mt-4 rounded-[var(--radius-md)] border border-dashed border-border bg-background/50 p-10 text-center">
                  <ImagePlus className="mx-auto h-6 w-6 text-text-muted" aria-hidden />
                  <p className="mt-2 text-sm font-medium text-text-primary">Aucune photo pour l’instant</p>
                  <p className="mt-1 text-xs text-text-muted">
                    Une fiche avec photos reçoit nettement plus de demandes.
                  </p>
                </div>
              ) : (
                <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {photos.map((photo) => (
                    <div
                      key={photo.url}
                      className="group relative aspect-square overflow-hidden rounded-[var(--radius-sm)] border border-border bg-background"
                    >
                      <img src={photo.url} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() => { void removePhoto(photo.url) }}
                        aria-label="Retirer cette photo"
                        className="absolute right-1 top-1 inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-full)] bg-red-600 text-white shadow-sm opacity-100 transition-opacity sm:h-6 sm:w-6 sm:bg-black/60 sm:opacity-0 sm:group-hover:opacity-100"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>

        <div className="sticky bottom-0 flex flex-col-reverse gap-2 border-t border-border bg-background/95 px-4 py-3 sm:static sm:flex-row sm:items-center sm:justify-between sm:bg-background/50 sm:px-5" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)' }}>
          <Button variant="ghost" size="sm" onClick={step === 0 ? handleClose : () => setStep((s) => s - 1)} className="w-full sm:w-auto">
            {step === 0 ? (
              'Annuler'
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" aria-hidden />
                Précédent
              </>
            )}
          </Button>

          {step < STEPS.length - 1 ? (
            <Button size="sm" onClick={goNext} className="w-full sm:w-auto">
              Suivant
              <ChevronRight className="h-4 w-4" aria-hidden />
            </Button>
          ) : (
            <Button size="sm" loading={saving || uploading} onClick={submit} className="w-full sm:w-auto">
              {editing ? 'Enregistrer' : 'Publier l’activité'}
            </Button>
          )}
        </div>
      </div>

      {leaveOpen ? (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="wiz-leave-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setLeaveOpen(false)
          }}
        >
          <div className="w-full max-w-md rounded-[var(--radius-md)] border border-border bg-surface p-5 shadow-[var(--shadow-lg)]">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-full)] bg-secondary-light text-secondary">
                <Save className="h-4 w-4" aria-hidden />
              </span>
              <div>
                <h2 id="wiz-leave-title" className="text-base font-semibold text-text-primary">
                  Enregistrer votre brouillon&nbsp;?
                </h2>
                <p className="mt-1 text-sm text-text-secondary">
                  Vous avez commencé à remplir cette activité. Enregistrez-la comme brouillon pour la
                  reprendre plus tard, ou quittez sans enregistrer.
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" size="sm" onClick={() => setLeaveOpen(false)}>
                Continuer la saisie
              </Button>
              <Button variant="outline" size="sm" onClick={discardDraft}>
                Quitter sans enregistrer
              </Button>
              <Button size="sm" onClick={saveDraft}>
                <Save className="h-4 w-4" aria-hidden />
                Enregistrer le brouillon
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}


