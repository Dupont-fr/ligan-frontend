import { Sparkles, Loader2, X, Lock } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError, apiGet } from '../../lib/api'
import { generateActivityDraft } from '../../services/ai'
import { listMyActivities } from '../../services/activities'
import { Alert } from '../ui/Alert'
import { Button } from '../ui/Button'

interface ActivityAiGeneratorProps {
  open: boolean
  onClose: () => void
  onGenerated: (draft: {
    titre: string
    description: string
    services?: string[]
    category?: string
    openingHours?: Array<{ day: string; open: string; close: string; closed: boolean }>
  }) => void
}

const inputClass =
  'w-full rounded-[var(--radius-sm)] border border-border bg-background px-3 py-2 text-sm text-text-primary outline-none placeholder:text-text-muted focus:border-primary'

function getPlanLimits(code?: string) {
  if (code === 'PRO') return { maxActivities: 10, maxAiActivities: null as number | null, label: 'Pro' }
  if (code === 'PREMIUM') return { maxActivities: 20, maxAiActivities: null as number | null, label: 'Premium' }
  return { maxActivities: 2, maxAiActivities: 1 as number | null, label: 'Gratuit' }
}

export function ActivityAiGenerator({ open, onClose, onGenerated }: ActivityAiGeneratorProps) {
  const [prompt, setPrompt] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [blockedReason, setBlockedReason] = useState<string | null>(null)
  const [checking, setChecking] = useState(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setError(null)
    setBlockedReason(null)
    setChecking(true)

    Promise.all([
      apiGet<{ planCode?: string }>('/api/subscriptions/me').catch(() => ({ planCode: 'FREE' as string })),
      listMyActivities().catch(() => ({ activities: [] as Array<{ createdViaAi?: boolean }> })),
    ])
      .then(([sub, mine]) => {
        if (cancelled) return
        const planCode = sub?.planCode ?? 'FREE'
        const limits = getPlanLimits(planCode)
        const activities = mine.activities ?? []
        const total = activities.length
        const aiCount = activities.filter((a) => (a as { createdViaAi?: boolean }).createdViaAi === true).length
        const manualCount = Math.max(0, total - aiCount)

        if (planCode === 'FREE') {
          if (aiCount >= 1) {
            setBlockedReason("Vous avez déjà utilisé votre création IA gratuite. Passez à un plan payant pour continuer avec l'IA.")
            return
          }
          if (total >= limits.maxActivities) {
            setBlockedReason('Vous avez atteint la limite de 2 activités du plan Gratuit. Passez à un plan payant pour continuer.')
            return
          }
          if (manualCount >= 1) {
            setBlockedReason("Votre place gratuite restante doit être créée manuellement. Pour créer une autre activité avec l'IA, passez à un plan payant.")
            return
          }
        } else {
          if (total >= limits.maxActivities) {
            setBlockedReason(`Vous avez atteint la limite de ${limits.maxActivities} activités du plan ${limits.label}. ${planCode === 'PRO' ? 'Passez en Premium pour plus.' : ''}`)
          }
        }
      })
      .finally(() => {
        if (!cancelled) setChecking(false)
      })

    return () => {
      cancelled = true
    }
  }, [open])

  if (!open) return null

  const generate = async () => {
    if (!prompt.trim() || busy || blockedReason) return
    setBusy(true)
    setError(null)
    try {
      const res = await generateActivityDraft(prompt.trim())
      const draft = (res as any).draft ?? res
      onGenerated({
        titre: draft.titre,
        description: draft.description,
        services: Array.isArray(draft.services) ? draft.services : [],
        category: draft.category,
        openingHours: Array.isArray(draft.openingHours) ? draft.openingHours : [],
      })
      setPrompt('')
      onClose()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Impossible de générer l'activité avec l'IA"
      if (err instanceof ApiError && err.status === 403) {
        setBlockedReason(msg)
        return
      }
      setError(msg)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/40 px-2 pb-[calc(env(safe-area-inset-bottom,0px)+80px)] pt-2 backdrop-blur-sm sm:items-center sm:p-4 sm:pb-4"
      role="dialog"
      aria-modal="true"
      aria-label="Générateur IA d'activité"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-lg max-h-[calc(100dvh-120px)] sm:max-h-[90dvh] overflow-y-auto rounded-[var(--radius-md)] border border-border bg-surface shadow-[var(--shadow-lg)]">
        <div className="flex items-start justify-between gap-4 border-b border-border px-4 py-3 sm:px-5 sm:py-4">
          <div className="flex items-start gap-2">
            <Sparkles className="mt-0.5 h-5 w-5 text-primary" aria-hidden />
            <div>
              <h2 className="text-base font-semibold tracking-tight text-text-primary">Générer mon activité avec l'IA</h2>
              <p className="mt-0.5 text-xs text-text-secondary">
                Décrivez votre activité, horaires et services. L'IA vous aide à remplir la fiche.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-text-secondary transition-colors hover:bg-background hover:text-text-primary"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>

        <div className="px-4 py-4 sm:px-5">
          {checking ? (
            <div className="mb-4 flex items-center gap-2 rounded-[var(--radius-sm)] border border-border bg-background px-3 py-2 text-sm text-text-secondary">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              Vérification de votre plan...
            </div>
          ) : null}

          {blockedReason ? (
            <div className="mb-4 rounded-[var(--radius-md)] border border-warning/40 bg-warning/10 p-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 rounded-full bg-warning/15 p-2 text-warning">
                  <Lock className="h-4 w-4" aria-hidden />
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary">Paiement requis</p>
                  <p className="mt-1 text-sm text-text-secondary">{blockedReason}</p>
                  <Link
                    to="/dashboard?section=subscription"
                    onClick={onClose}
                    className="mt-3 inline-flex items-center rounded-[var(--radius-sm)] bg-primary px-3 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
                  >
                    Voir les tarifs / Payer
                  </Link>
                </div>
              </div>
            </div>
          ) : null}

          {error ? <Alert variant="error" className="mb-4">{error}</Alert> : null}

          <label className="mb-1 block text-sm font-medium text-text-primary" htmlFor="ai-prompt">
            Décrivez votre activité, horaires, services *
          </label>
          <textarea
            id="ai-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={5}
            maxLength={800}
            disabled={Boolean(blockedReason)}
            placeholder="Ex. Salon de coiffure femme/homme à Yaoundé, ouvert du lundi au samedi de 09:00 à 19:00, coupe, tresses, soins, manucure..."
            className={`${inputClass} h-auto min-h-[120px] py-2.5 disabled:cursor-not-allowed disabled:opacity-60`}
          />
          <p className="mt-1 text-right text-xs text-text-muted">{prompt.length}/800</p>
        </div>

        <div className="sticky bottom-0 flex flex-col-reverse gap-2 border-t border-border bg-background/95 px-4 py-3 sm:static sm:flex-row sm:items-center sm:justify-between sm:bg-background/50 sm:px-5" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 5rem)' }}>
          <Button variant="ghost" size="sm" onClick={onClose} disabled={busy} className="w-full sm:w-auto">
            Annuler
          </Button>
          <Button size="sm" onClick={generate} loading={busy} disabled={busy || checking || Boolean(blockedReason) || prompt.trim().length < 10} className="w-full sm:w-auto">
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Génération...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden />
                Générer et remplir le formulaire
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
