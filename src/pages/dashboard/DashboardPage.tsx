import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Activity as ActivityIcon,
  BarChart3,
  Check,
  CreditCard,
  LayoutGrid,
  Pencil,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserRound,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ActivityAiGenerator } from '../../components/activities/ActivityAiGenerator'
import { ActivityWizard } from '../../components/activities/ActivityWizard'
import { CategoryActivitySections } from '../../components/activities/CategoryActivitySections'
import { WorkspaceShell, type ShellGroup } from '../../components/layout/WorkspaceShell'
import { Alert } from '../../components/ui/Alert'
import { Badge } from '../../components/ui/Badge'
import { Button } from '../../components/ui/Button'
import { Card } from '../../components/ui/Card'
import { useAuth } from '../../features/auth/AuthContext'
import { ApiError } from '../../lib/api'
import {
  deleteActivity,
  feedByCategory,
  listMyActivities,
  type Activity,
  type ActivityCategoryRow,
} from '../../services/activities'
import {
  listMySolicitations,
  updateSolicitation,
} from '../../services/solicitations'
import { deleteAccount, updateMe } from '../../services/auth'
import type { Solicitation } from '../../services/solicitations'
import { StatsSection } from './StatsSection'
import { SubscriptionSection } from './SubscriptionSection'
import { UpgradeAlert } from './UpgradeAlert'

const roleLabels: Record<string, string> = {
  CUSTOMER: 'Client',
  PROFESSIONAL: 'Professionnel',
  ADMIN: 'Administrateur',
}

const statusLabels: Record<Solicitation['status'], { label: string; variant: 'info' | 'success' | 'error' }> = {
  PENDING: { label: 'En attente', variant: 'info' },
  ACCEPTED: { label: 'Acceptée', variant: 'success' },
  DECLINED: { label: 'Refusée', variant: 'error' },
}

type Section = 'feed' | 'activities' | 'stats' | 'subscription' | 'solicitations' | 'settings'

export function DashboardPage() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const isPro = user?.role === 'PROFESSIONAL'
  const [searchParams] = useSearchParams()
  const [section, setSection] = useState<Section>('feed')

  useEffect(() => {
    const requested = searchParams.get('section')
    const allowed: Section[] = ['feed', 'activities', 'stats', 'subscription', 'solicitations', 'settings']
    if (requested && (allowed as string[]).includes(requested)) {
      if (requested === 'subscription' && !isPro) return
      setSection(requested as Section)
    }
  }, [searchParams, isPro])

  const navItems: { id: Section; label: string; icon: typeof LayoutGrid; proOnly?: boolean }[] = [
    { id: 'feed', label: 'Fil d’activité', icon: LayoutGrid },
    { id: 'activities', label: 'Mes activités', icon: ActivityIcon, proOnly: true },
    { id: 'stats', label: 'Statistiques', icon: BarChart3, proOnly: true },
    { id: 'subscription', label: 'Abonnement', icon: CreditCard, proOnly: true },
    { id: 'solicitations', label: 'Mes sollicitations', icon: UserRound },
    { id: 'settings', label: 'Paramètres', icon: Settings },
  ]
  const visibleNav = navItems.filter((item) => !item.proOnly || isPro)

  const feedQuery = useQuery({
    queryKey: ['activities', 'feed'],
    queryFn: () => feedByCategory(),
    enabled: section === 'feed',
  })

  const myActivitiesQuery = useQuery({
    queryKey: ['activities', 'mine'],
    queryFn: listMyActivities,
    enabled: section === 'activities' && isPro,
  })

  const solicitationsQuery = useQuery({
    queryKey: ['solicitations'],
    queryFn: listMySolicitations,
    refetchInterval: 45_000,
  })

  const pendingReceivedCount = (solicitationsQuery.data?.received ?? []).filter((s) => s.status === 'PENDING').length

  const shellGroups: ShellGroup[] = [
    {
      items: visibleNav.map((item) => ({
        label: item.label,
        icon: item.icon,
        active: section === item.id,
        onClick: () => setSection(item.id),
        badgeCount: item.id === 'solicitations' ? pendingReceivedCount : undefined,
      })),
    },
    {
      label: 'Explorer',
      items: [
        { label: 'Trouver un pro', icon: Search, to: '/trouver' },
        ...(user?.role === 'ADMIN'
          ? [{ label: 'Administration', icon: ShieldCheck, to: '/admin' }]
          : []),
      ],
    },
  ]

  const currentCrumb = visibleNav.find((item) => item.id === section)?.label ?? ''

  return (
    <WorkspaceShell
      groups={shellGroups}
      breadcrumb={['Espace ' + roleLabels[user?.role ?? 'CUSTOMER'], currentCrumb]}
    >
      {/* Pro en plan gratuit : invitation à passer au plan supérieur (masquée sur la section Abonnement). */}
      {isPro && section !== 'subscription' ? (
        <UpgradeAlert onSeePlans={() => setSection('subscription')} />
      ) : null}

      {section === 'feed' ? (
        <FeedSection
          rows={feedQuery.data?.rows ?? []}
          isLoading={feedQuery.isLoading}
          currentUserId={user?.id}
          isPro={isPro}
          onManage={() => setSection('activities')}
        />
      ) : null}

      {section === 'activities' && isPro ? (
        <MyActivitiesSection
          activities={myActivitiesQuery.data?.activities ?? []}
          isLoading={myActivitiesQuery.isLoading}
          onChanged={() => queryClient.invalidateQueries({ queryKey: ['activities'] })}
        />
      ) : null}

      {section === 'solicitations' ? (
        <SolicitationsSection
          received={solicitationsQuery.data?.received ?? []}
          sent={solicitationsQuery.data?.sent ?? []}
          isLoading={solicitationsQuery.isLoading}
          onChanged={() => queryClient.invalidateQueries({ queryKey: ['solicitations'] })}
        />
      ) : null}

      {section === 'stats' && isPro ? <StatsSection /> : null}

      {section === 'subscription' && isPro ? <SubscriptionSection /> : null}

      {section === 'settings' ? <SettingsSection /> : null}
    </WorkspaceShell>
  )
}

function FeedSection({
  rows,
  isLoading,
  currentUserId,
  isPro,
  onManage,
}: {
  rows: ActivityCategoryRow[]
  isLoading: boolean
  currentUserId?: string
  isPro: boolean
  onManage: () => void
}) {
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text-primary">Fil d’activité</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Les dernières activités publiées par les professionnels, classées par catégorie. Ouvrez
            une fiche pour leur envoyer une demande.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/trouver">
            <Button variant="outline" size="sm">
              <Search className="h-4 w-4" aria-hidden />
              Trouver un pro
            </Button>
          </Link>
          {isPro ? (
            <Button variant="outline" size="sm" onClick={onManage}>
              Gérer mes activités
            </Button>
          ) : null}
        </div>
      </div>

      {isLoading ? (
        <div className="mt-6 space-y-8" aria-hidden>
          {[0, 1].map((r) => (
            <div key={r}>
              <div className="mb-3 h-5 w-44 animate-pulse rounded-[var(--radius-sm)] bg-surface" />
              <div className="overflow-x-hidden">
                <div className="-mx-4 flex gap-3 px-4 sm:mx-0 sm:gap-4 sm:px-0">
                  {[0, 1, 2].map((n) => (
                    <div
                      key={n}
                      className="h-48 w-[72vw] max-w-[17rem] shrink-0 animate-pulse rounded-[var(--radius-md)] border border-border bg-surface sm:w-72 sm:max-w-none"
                    />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <Card className="mt-6 p-10 text-center">
          <p className="font-medium text-text-primary">Aucune activité publiée pour le moment</p>
          <p className="mt-1 text-sm text-text-secondary">
            Revenez bientôt : les professionnels publient de nouvelles activités régulièrement.
          </p>
        </Card>
      ) : (
        <div className="mt-6">
          <CategoryActivitySections rows={rows} currentUserId={currentUserId} />
        </div>
      )}
    </div>
  )
}

function MyActivitiesSection({
  activities,
  isLoading,
  onChanged,
}: {
  activities: Activity[]
  isLoading: boolean
  onChanged: () => void
}) {
  const navigate = useNavigate()
  const { user: authUser } = useAuth()
  const [wizard, setWizard] = useState<{ editing: Activity | null; aiDraft?: { title: string; description: string; services: Array<{ name: string; price: string }>; category?: string; openingHours?: any[] } } | null>(null)
  const [aiOpen, setAiOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const isProAccount = authUser?.role === 'PROFESSIONAL' || (authUser as any)?.isProfessional === true

  useEffect(() => {
    const handler = () => setAiOpen(true)
    window.addEventListener('ligan:open-ai-generator', handler)
    return () => window.removeEventListener('ligan:open-ai-generator', handler)
  }, [])

  const handleDelete = async (id: string) => {
    setError(null)
    setSuccessMsg(null)
    try {
      await deleteActivity(id)
      setConfirmDeleteId(null)
      onChanged()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Une erreur est survenue')
    }
  }

  const withPhotos = activities.filter((a) => a.photos.length > 0).length
  const withGeo = activities.filter((a) => typeof a.latitude === 'number').length

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-text-primary">Mes activités</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Complétez votre fiche en quelques étapes : informations, services, horaires, photos.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              if (!isProAccount && activities.length >= 2) {
                setError("Vous avez atteint la limite de 2 activités gratuites avec l'IA. Passez en Pro ou Premium pour continuer.")
                setTimeout(() => navigate('/dashboard?section=subscription'), 1200)
                return
              }
              if (!isProAccount && activities.length === 1) {
                setSuccessMsg("Attention : il ne vous reste plus qu'1 activité gratuite avec l'IA.")
              }
              setAiOpen(true)
            }}
          >
            <Sparkles className="h-4 w-4" aria-hidden />
            Créer avec l'IA
          </Button>
          <Button
            size="sm"
            onClick={() => {
              if (!isProAccount && activities.length >= 2) {
                setError("Vous avez atteint la limite de 2 activités gratuites. Passez en Pro ou Premium pour créer plus d'activités.")
                setTimeout(() => navigate('/dashboard?section=subscription'), 1200)
                return
              }
              if (!isProAccount && activities.length === 1) {
                setSuccessMsg("Attention : il ne vous reste plus qu'1 activité gratuite.")
              }
              setWizard({ editing: null })
            }}
          >
            <Plus className="h-4 w-4" aria-hidden />
            Créer manuellement
          </Button>
        </div>
      </div>

      {error ? <Alert variant="error" className="mt-4">{error}</Alert> : null}
      {successMsg ? <Alert variant="success" className="mt-4">{successMsg}</Alert> : null}

      {!isLoading && activities.length > 0 ? (
        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-[var(--radius-md)] border border-border bg-surface p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">Publiées</p>
            <p className="mt-1 text-xl font-bold text-text-primary">{activities.length}</p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-border bg-surface p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">Avec photos</p>
            <p className="mt-1 text-xl font-bold text-text-primary">
              {withPhotos}
              <span className="text-sm font-medium text-text-muted">/{activities.length}</span>
            </p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-border bg-surface p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-text-muted">Position GPS</p>
            <p className="mt-1 text-xl font-bold text-text-primary">
              {withGeo}
              <span className="text-sm font-medium text-text-muted">/{activities.length}</span>
            </p>
          </div>
        </div>
      ) : null}

      <div className="mt-6">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
          Mes publications · {activities.length}
        </p>
        {isLoading ? (
            <div className="space-y-3">
              {[0, 1].map((i) => (
                <div key={i} className="h-24 animate-pulse rounded-[var(--radius-md)] border border-border bg-surface" />
              ))}
            </div>
          ) : activities.length === 0 ? (
            <Card className="p-10 text-center">
              <p className="font-medium text-text-primary">Aucune activité publiée</p>
              <p className="mt-1 text-sm text-text-secondary">
                Publiez votre première activité : elle apparaîtra dans le fil et la recherche.
              </p>
              <Button
                className="mt-4"
                size="sm"
                onClick={() => {
                  if (!isProAccount && activities.length >= 2) {
                    setError("Vous avez atteint la limite de 2 activités gratuites. Passez en Pro ou Premium pour créer plus d'activités.")
                    return
                  }
                  if (!isProAccount && activities.length === 1) {
                    setSuccessMsg("Attention : il ne vous reste plus qu'1 activité gratuite.")
                  }
                  setWizard({ editing: null })
                }}
              >
                <Plus className="h-4 w-4" aria-hidden />
                Publier une activité
              </Button>
            </Card>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-[var(--radius-md)] border border-border bg-surface">
              {activities.map((activity) => {
                const openDays = activity.openingHours.filter((h) => !h.closed).length
                const hasGeo = typeof activity.latitude === 'number'
                return (
                  <div
                    key={activity.id}
                    className="flex flex-col gap-3 p-4 transition-colors hover:bg-background/60 sm:flex-row sm:items-start sm:justify-between"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-text-primary">{activity.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-text-secondary">{activity.description}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <Badge variant="secondary">{activity.category}</Badge>
                        {activity.price ? <Badge>{activity.price}</Badge> : null}
                        <Badge variant={activity.services.length > 0 ? 'success' : 'error'}>
                          {activity.services.length} service(s)
                        </Badge>
                        <Badge variant={openDays > 0 ? 'success' : 'error'}>{openDays} jour(s)</Badge>
                        <Badge variant={activity.photos.length > 0 ? 'success' : 'warning'}>
                          {activity.photos.length} photo(s)
                        </Badge>
                        <Badge variant={hasGeo ? 'success' : 'info'}>
                          {hasGeo ? 'GPS ✓' : 'GPS manquant'}
                        </Badge>
                      </div>
                      {activity.slug ? (
                        <Link
                          to={`/business/${activity.slug}`}
                          className="mt-2 inline-block text-xs font-medium text-primary hover:underline"
                        >
                          Voir la fiche →
                        </Link>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setConfirmDeleteId(null)
                        setWizard({ editing: activity })
                      }}
                      aria-label={`Modifier ${activity.title}`}
                    >
                      <Pencil className="h-4 w-4" aria-hidden />
                      Modifier
                    </Button>
                    {confirmDeleteId === activity.id ? (
                      <span className="flex items-center gap-2 rounded-[var(--radius-sm)] bg-secondary-light px-2 py-1">
                        <span className="text-xs font-medium text-secondary">Supprimer ?</span>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => handleDelete(activity.id)}
                          aria-label={`Confirmer la suppression de ${activity.title}`}
                        >
                          Confirmer
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setConfirmDeleteId(null)}>
                          Annuler
                        </Button>
                      </span>
                    ) : (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setConfirmDeleteId(activity.id)}
                        aria-label={`Supprimer ${activity.title}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                        Supprimer
                      </Button>
                    )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
      </div>

      <ActivityAiGenerator
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        onGenerated={(draft) => {
          const services = Array.isArray(draft.services)
            ? draft.services
                .filter((s) => typeof s === 'string' && s.trim().length >= 2)
                .slice(0, 10)
                .map((s) => ({ name: String(s).trim(), price: '' }))
            : []
          setWizard({
            editing: null,
            aiDraft: {
              title: draft.titre?.trim() ?? '',
              description: draft.description?.trim() ?? '',
              services,
              category: draft.category,
              openingHours: Array.isArray(draft.openingHours) ? draft.openingHours : [],
            } as any,
          })
        }}
      />

      {wizard ? (
        <ActivityWizard
          initial={wizard.editing ?? undefined}
          aiDraft={wizard.aiDraft}
          createdViaAi={Boolean(wizard.aiDraft) && !wizard.editing}
          onClose={() => setWizard(null)}
          onSaved={() => {
            setWizard(null)
            setSuccessMsg(
              wizard.editing
                ? 'Activité mise à jour.'
                : 'Activité envoyée ! Elle sera visible publiquement après validation.',
            )
            onChanged()
          }}
        />
      ) : null}
    </div>
  )
}

function SolicitationsSection({
  received,
  sent,
  isLoading,
  onChanged,
}: {
  received: Solicitation[]
  sent: Solicitation[]
  isLoading: boolean
  onChanged: () => void
}) {
  const [error, setError] = useState<string | null>(null)

  const respond = async (id: string, status: 'ACCEPTED' | 'DECLINED') => {
    setError(null)
    try {
      await updateSolicitation(id, status)
      onChanged()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Une erreur est survenue')
    }
  }

  const name = (p?: { firstName: string; lastName: string }) =>
    p && (p.firstName || p.lastName) ? `${p.firstName} ${p.lastName}`.trim() : 'Utilisateur'

  if (isLoading) {
    return (
      <div className="space-y-3">
        <div className="h-8 w-64 animate-pulse rounded bg-border-light" />
        <div className="h-32 animate-pulse rounded-[var(--radius-md)] border border-border bg-surface" />
      </div>
    )
  }

  return (
    <div>
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-text-primary">Mes sollicitations</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Les demandes que vous avez envoyées et celles reçues des autres utilisateurs.
        </p>
      </div>

      {error ? <Alert variant="error" className="mt-4">{error}</Alert> : null}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Reçues · {received.length}
          </p>
          {received.length === 0 ? (
            <Card className="p-6 text-center text-sm text-text-secondary">
              Aucune sollicitation reçue pour le moment.
            </Card>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-[var(--radius-md)] border border-border bg-surface">
              {received.map((sol) => (
                <div key={sol.id} className="p-4 transition-colors hover:bg-background/60">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-sm font-medium text-text-primary">De : {name(sol.from)}</p>
                    <Badge variant={statusLabels[sol.status].variant}>{statusLabels[sol.status].label}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-text-secondary">{sol.message}</p>
                  {sol.status === 'PENDING' ? (
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" onClick={() => respond(sol.id, 'ACCEPTED')}>
                        <Check className="h-4 w-4" aria-hidden />
                        Accepter
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => respond(sol.id, 'DECLINED')}>
                        <X className="h-4 w-4" aria-hidden />
                        Refuser
                      </Button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
            Envoyées · {sent.length}
          </p>
          {sent.length === 0 ? (
            <Card className="p-6 text-center text-sm text-text-secondary">
              Vous n’avez encore envoyé aucune sollicitation.
            </Card>
          ) : (
            <div className="divide-y divide-border overflow-hidden rounded-[var(--radius-md)] border border-border bg-surface">
              {sent.map((sol) => (
                <div key={sol.id} className="p-4 transition-colors hover:bg-background/60">
                  <div className="flex items-center justify-between gap-2">
                    <p className="min-w-0 truncate text-sm font-medium text-text-primary">Vers : {name(sol.to)}</p>
                    <Badge variant={statusLabels[sol.status].variant}>{statusLabels[sol.status].label}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-text-secondary">{sol.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function SettingsSection() {
  const { user, refreshUser, logout } = useAuth()
  const navigate = useNavigate()

  const nationalPhone = (value?: string) =>
    value?.startsWith('+237') ? value.slice(4).trim() : (value ?? '')

  const [firstName, setFirstName] = useState(user?.firstName ?? '')
  const [lastName, setLastName] = useState(user?.lastName ?? '')
  const [phone, setPhone] = useState(nationalPhone(user?.phone))

  const phoneDigits = phone.replace(/\D/g, '')
  const phoneValid = phoneDigits.length === 0 || phoneDigits.length === 9
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  const [showDelete, setShowDelete] = useState(false)
  const [deletePassword, setDeletePassword] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const [roleSaving, setRoleSaving] = useState(false)
  const [roleMsg, setRoleMsg] = useState<string | null>(null)
  const [roleError, setRoleError] = useState<string | null>(null)

  const handleRoleSwitch = async (nextRole: 'CUSTOMER' | 'PROFESSIONAL') => {
    setRoleSaving(true)
    setRoleMsg(null)
    setRoleError(null)
    try {
      await updateMe({ role: nextRole })
      await refreshUser()
      if (nextRole === 'PROFESSIONAL') {
        setRoleMsg('Votre compte est maintenant professionnel. Vous pouvez choisir un abonnement pour débloquer plus de fonctionnalités.')
      } else {
        setRoleMsg('Votre compte est maintenant un compte client.')
        navigate('/dashboard?section=settings', { replace: true })
      }
    } catch (err) {
      setRoleError(err instanceof ApiError ? err.message : 'Une erreur est survenue')
    } finally {
      setRoleSaving(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setSaveMsg(null)
    setSaveError(null)
    try {
      if (!phoneValid) {
        setSaveError('Le numéro de téléphone doit contenir 9 chiffres')
        setSaving(false)
        return
      }
      await updateMe({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phoneDigits ? `+237${phoneDigits}` : '',
      })
      await refreshUser()
      setSaveMsg('Profil mis à jour.')
    } catch (err) {
      setSaveError(err instanceof ApiError ? err.message : 'Une erreur est survenue')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault()
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteAccount(deletePassword)
      await logout()
      navigate('/', { replace: true })
    } catch (err) {
      setDeleteError(err instanceof ApiError ? err.message : 'Une erreur est survenue')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div>
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-text-primary">Paramètres</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Modifiez les informations de votre compte ou supprimez-le définitivement.
        </p>
      </div>

      <Card className="mt-6 max-w-lg p-6">
        <div className="flex items-center gap-4">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary-light text-primary">
            <UserRound className="h-7 w-7" aria-hidden />
          </span>
          <div>
            <p className="text-base font-semibold text-text-primary">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-sm text-text-secondary">{user?.email}</p>
          </div>
        </div>

        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <dt className="text-text-secondary">Type de compte</dt>
            <dd className="font-medium text-text-primary">{roleLabels[user?.role ?? 'CUSTOMER']}</dd>
          </div>
          <div className="flex items-center justify-between border-b border-border pb-3">
            <dt className="text-text-secondary">Email vérifié</dt>
            <dd>
              <Badge variant={user?.isVerified ? 'success' : 'warning'}>
                {user?.isVerified ? 'Oui' : 'Non'}
              </Badge>
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-text-secondary">Membre depuis</dt>
            <dd className="font-medium text-text-primary">
              {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('fr-FR') : '—'}
            </dd>
          </div>
        </dl>
      </Card>

      <Card className="mt-6 max-w-lg p-6">
        <h2 className="text-base font-semibold text-text-primary">Type de compte</h2>
        <p className="mt-1 text-sm text-text-secondary">
          {user?.role === 'PROFESSIONAL'
            ? "Vous pouvez repasser en compte client. Avant, vous devez supprimer toutes vos activités."
            : "Vous pouvez passer en compte professionnel pour créer des activités et recevoir des demandes."}
        </p>

        {roleMsg ? <Alert variant="success" className="mt-4">{roleMsg}</Alert> : null}
        {roleError ? <Alert variant="error" className="mt-4">{roleError}</Alert> : null}

        <div className="mt-4 flex flex-wrap gap-2">
          {user?.role === 'CUSTOMER' ? (
            <>
              <Button type="button" loading={roleSaving} onClick={() => handleRoleSwitch('PROFESSIONAL')}>
                Passer en compte professionnel
              </Button>
              <Link
                to="/tarifs"
                className="inline-flex items-center rounded-[var(--radius-sm)] border border-border px-3 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-background"
              >
                Voir les tarifs
              </Link>
            </>
          ) : user?.role === 'PROFESSIONAL' ? (
            <>
              <Button type="button" variant="secondary" loading={roleSaving} onClick={() => handleRoleSwitch('CUSTOMER')}>
                Passer en compte client
              </Button>
              <Link
                to="/dashboard?section=subscription"
                className="inline-flex items-center rounded-[var(--radius-sm)] border border-border px-3 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-background"
              >
                Gérer mon abonnement
              </Link>
            </>
          ) : null}
        </div>
      </Card>

      <Card className="mt-6 max-w-lg p-6">
        <h2 className="text-base font-semibold text-text-primary">Modifier mon profil</h2>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="me-firstname" className="mb-1 block text-sm font-medium text-text-primary">
                Prénom
              </label>
              <input
                id="me-firstname"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                required
                minLength={2}
                maxLength={60}
                className="h-10 w-full rounded-[var(--radius-sm)] border border-border bg-background px-3 text-base text-text-primary outline-none focus:border-primary"
              />
            </div>
            <div>
              <label htmlFor="me-lastname" className="mb-1 block text-sm font-medium text-text-primary">
                Nom
              </label>
              <input
                id="me-lastname"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                required
                minLength={2}
                maxLength={60}
                className="h-10 w-full rounded-[var(--radius-sm)] border border-border bg-background px-3 text-base text-text-primary outline-none focus:border-primary"
              />
            </div>
          </div>

          <div>
            <label htmlFor="me-phone" className="mb-1 block text-sm font-medium text-text-primary">
              Téléphone
            </label>
            <div className="relative">
              <span
                className="pointer-events-none absolute inset-y-0 left-0 flex select-none items-center border-r border-border bg-surface px-3 text-sm font-medium text-text-secondary"
                aria-hidden
              >
                +237
              </span>
              <input
                id="me-phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={9}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="690000000"
                className="h-10 w-full rounded-[var(--radius-sm)] border border-border bg-background pl-[4.4rem] pr-3 text-base text-text-primary outline-none placeholder:text-text-muted focus:border-primary"
              />
            </div>
          </div>

          {saveMsg ? <Alert variant="success">{saveMsg}</Alert> : null}
          {saveError ? <Alert variant="error">{saveError}</Alert> : null}

          <Button type="submit" loading={saving}>
            Enregistrer
          </Button>
        </form>
      </Card>

      <Card className="mt-6 max-w-lg border-error/40 p-6">
        <h2 className="text-base font-semibold text-error">Supprimer mon compte</h2>
        <p className="mt-1 text-sm text-text-secondary">
          La suppression est définitive : vos activités et sollicitations seront supprimées
          avec votre compte.
        </p>

        {showDelete ? (
          <form onSubmit={handleDelete} className="mt-4 space-y-3">
            <div>
              <label htmlFor="delete-password" className="mb-1 block text-sm font-medium text-text-primary">
                Confirmez avec votre mot de passe
              </label>
              <input
                id="delete-password"
                type="password"
                autoComplete="current-password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                required
                className="h-10 w-full rounded-[var(--radius-sm)] border border-border bg-background px-3 text-base text-text-primary outline-none focus:border-error"
              />
            </div>
            {deleteError ? <Alert variant="error">{deleteError}</Alert> : null}
            <div className="flex gap-2">
              <Button type="submit" variant="danger" loading={deleting} disabled={!deletePassword}>
                Supprimer définitivement
              </Button>
              <Button type="button" variant="ghost" onClick={() => { setShowDelete(false); setDeletePassword(''); setDeleteError(null) }}>
                Annuler
              </Button>
            </div>
          </form>
        ) : (
          <Button variant="danger" className="mt-4" onClick={() => setShowDelete(true)}>
            <Trash2 className="h-4 w-4" aria-hidden />
            Supprimer mon compte
          </Button>
        )}
      </Card>
    </div>
  )
}
