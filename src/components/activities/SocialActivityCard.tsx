import { BadgeCheck, MapPin, Share2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Activity } from '../../services/activities'
import { Badge } from '../ui/Badge'
import { SolicitForm } from './SolicitForm'

interface SocialActivityCardProps {
  activity: Activity
  currentUserId?: string
}

function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'P'
}

export function SocialActivityCard({ activity, currentUserId }: SocialActivityCardProps) {
  const [expanded, setExpanded] = useState(false)
  const [shareMsg, setShareMsg] = useState<string | null>(null)

  const pro = activity.professional
  const proName = pro && (pro.firstName || pro.lastName) ? `${pro.firstName} ${pro.lastName}`.trim() : 'Professionnel'
  const proId = pro?.id
  const isMine = Boolean(currentUserId && proId === currentUserId)
  const image = activity.photos?.[0]
  const description = activity.description || ''
  const long = description.length > 160
  const shownDescription = !expanded && long ? `${description.slice(0, 160).trim()}…` : description

  const handleShare = async () => {
    if (!activity.slug) return
    const url = `https://www.liganplus.com/business/${encodeURIComponent(activity.slug)}`
    const title = activity.title
    const text = description.slice(0, 120)
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url })
        return
      }
    } catch {
      // ignore
    }
    try {
      await navigator.clipboard.writeText(url)
      setShareMsg('Lien copié')
      window.setTimeout(() => setShareMsg(null), 2000)
    } catch {
      window.prompt('Copiez ce lien :', url)
    }
  }

  return (
    <article className="overflow-hidden rounded-[var(--radius-md)] border border-border bg-surface">
      <div className="flex items-center gap-3 px-4 py-3">
        <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-light text-sm font-semibold text-primary">
          {initials(proName)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-sm font-semibold text-text-primary">{proName}</p>
            {activity.isVerified ? (
              <span className="inline-flex items-center gap-1 text-xs text-success">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden /> Vérifié
              </span>
            ) : null}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-text-muted">
            <span>{activity.category}</span>
            {activity.location ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3 w-3" aria-hidden />
                {activity.location}
              </span>
            ) : null}
          </div>
        </div>
        {activity.planCode === 'PREMIUM' ? <Badge variant="promo">Premium</Badge> : null}
      </div>

      {image ? (
        activity.slug ? (
          <Link to={`/business/${activity.slug}`} className="block bg-background">
            <img src={image} alt={activity.title} className="aspect-[4/3] w-full object-cover sm:aspect-[16/9]" loading="lazy" />
          </Link>
        ) : (
          <div className="bg-background">
            <img src={image} alt={activity.title} className="aspect-[4/3] w-full object-cover sm:aspect-[16/9]" loading="lazy" />
          </div>
        )
      ) : (
        <div className="flex aspect-[16/9] items-center justify-center bg-background px-4 text-center text-sm text-text-muted">
          {activity.slug ? (
            <Link to={`/business/${activity.slug}`} className="font-medium text-primary hover:underline">
              Voir la fiche de l’activité
            </Link>
          ) : (
            <span>Aucune image</span>
          )}
        </div>
      )}

      <div className="px-4 py-3">
        <h3 className="text-base font-semibold text-text-primary">
          {activity.slug ? (
            <Link to={`/business/${activity.slug}`} className="hover:text-primary">
              {activity.title}
            </Link>
          ) : (
            activity.title
          )}
        </h3>
        <p className="mt-1 text-sm leading-6 text-text-secondary whitespace-pre-line">
          {shownDescription}
          {long ? (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="ml-1 font-medium text-primary hover:underline"
            >
              {expanded ? 'Voir moins' : 'Voir plus'}
            </button>
          ) : null}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          {activity.slug ? (
            <Link
              to={`/business/${activity.slug}`}
              className="inline-flex items-center rounded-[var(--radius-sm)] border border-border px-3 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-background"
            >
              Voir la fiche
            </Link>
          ) : null}
          <button
            type="button"
            onClick={() => { void handleShare() }}
            className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] border border-border px-3 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-background"
          >
            <Share2 className="h-4 w-4" aria-hidden />
            {shareMsg ?? 'Partager'}
          </button>
          <div className="ml-auto">
            {isMine ? (
              <p className="text-xs font-medium text-text-muted">Votre activité</p>
            ) : proId ? (
              <SolicitForm activityId={activity.id} toProfessionalId={proId} />
            ) : null}
          </div>
        </div>
      </div>
    </article>
  )
}
