import { BadgeCheck, Heart, MapPin, MessageCircle, Send, Share2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ApiError } from '../../lib/api'
import type { Activity } from '../../services/activities'
import {
  createActivityComment,
  getActivitySocialSummary,
  toggleActivityLike,
  type SocialComment,
} from '../../services/social'
import { Badge } from '../ui/Badge'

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
  const [likesCount, setLikesCount] = useState(0)
  const [commentsCount, setCommentsCount] = useState(0)
  const [likedByMe, setLikedByMe] = useState(false)
  const [comments, setComments] = useState<SocialComment[]>([])
  const [showComments, setShowComments] = useState(false)
  const [loadingSocial, setLoadingSocial] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [sendingComment, setSendingComment] = useState(false)
  const [socialError, setSocialError] = useState<string | null>(null)

  const pro = activity.professional
  const proName = pro && (pro.firstName || pro.lastName) ? `${pro.firstName} ${pro.lastName}`.trim() : 'Professionnel'
  const image = activity.photos?.[0]
  const description = activity.description || ''
  const long = description.length > 160
  const shownDescription = !expanded && long ? `${description.slice(0, 160).trim()}…` : description

  useEffect(() => {
    let cancelled = false
    setLoadingSocial(true)
    getActivitySocialSummary(activity.id)
      .then((data) => {
        if (cancelled) return
        setLikesCount(data.likesCount)
        setCommentsCount(data.commentsCount)
        setLikedByMe(data.likedByMe)
        setComments(data.comments)
      })
      .catch(() => {
        if (!cancelled) {
          // silencieux: le fil reste affiché même si le résumé social échoue
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSocial(false)
      })
    return () => {
      cancelled = true
    }
  }, [activity.id])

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

  const handleLike = async () => {
    if (!currentUserId) {
      setSocialError('Connectez-vous pour aimer cette activité.')
      return
    }
    setSocialError(null)
    const prevLiked = likedByMe
    const prevCount = likesCount
    setLikedByMe(!prevLiked)
    setLikesCount(prevCount + (prevLiked ? -1 : 1))
    try {
      const res = await toggleActivityLike(activity.id)
      setLikedByMe(res.likedByMe)
      setLikesCount(res.likesCount)
    } catch (err) {
      setLikedByMe(prevLiked)
      setLikesCount(prevCount)
      setSocialError(err instanceof ApiError ? err.message : 'Impossible de liker pour le moment.')
    }
  }

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUserId) {
      setSocialError('Connectez-vous pour commenter.')
      return
    }
    const text = commentText.trim()
    if (!text) return
    setSendingComment(true)
    setSocialError(null)
    try {
      const res = await createActivityComment(activity.id, text)
      setComments((prev) => [...prev, res.comment])
      setCommentsCount(res.commentsCount)
      setCommentText('')
      setShowComments(true)
    } catch (err) {
      setSocialError(err instanceof ApiError ? err.message : "Impossible d'envoyer le commentaire.")
    } finally {
      setSendingComment(false)
    }
  }

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[var(--radius-md)] border border-border bg-surface">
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
          <div className="mt-0.5 flex min-w-0 items-center gap-2 text-xs text-text-muted">
            <span className="truncate">{activity.category}</span>
            {activity.location ? (
              <span className="inline-flex min-w-0 items-center gap-1 truncate">
                <MapPin className="h-3 w-3 shrink-0" aria-hidden />
                <span className="truncate">{activity.location}</span>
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

      <div className="flex flex-1 flex-col px-4 py-3">
        <h3 className="text-base font-semibold text-text-primary">
          {activity.slug ? (
            <Link to={`/business/${activity.slug}`} className="hover:text-primary">
              {activity.title}
            </Link>
          ) : (
            activity.title
          )}
        </h3>
        <p className="mt-1 min-h-[4.5rem] text-sm leading-6 text-text-secondary whitespace-pre-line">
          {shownDescription}
          {long ? (
            <button type="button" onClick={() => setExpanded((v) => !v)} className="ml-1 font-medium text-primary hover:underline">
              {expanded ? 'Voir moins' : 'Voir plus'}
            </button>
          ) : null}
        </p>

        <div className="mt-auto flex items-center gap-1 border-t border-border pt-2">
          <button
            type="button"
            onClick={() => { void handleLike() }}
            className={`inline-flex items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors hover:bg-background ${likedByMe ? 'text-red-600' : 'text-text-primary'}`}
            aria-label="Aimer"
          >
            <Heart className={`h-4 w-4 ${likedByMe ? 'fill-current' : ''}`} aria-hidden />
            <span>{likesCount}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowComments((v) => !v)}
            className="inline-flex items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-background"
            aria-label="Commentaires"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            <span>{commentsCount}</span>
          </button>

          <button
            type="button"
            onClick={() => { void handleShare() }}
            className="ml-auto inline-flex items-center gap-2 rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium text-text-primary transition-colors hover:bg-background"
            aria-label="Partager"
          >
            <Share2 className="h-4 w-4" aria-hidden />
            <span className="hidden sm:inline">{shareMsg ?? 'Partager'}</span>
          </button>
        </div>

        {socialError ? <p className="mt-2 text-xs text-error">{socialError}</p> : null}

        {showComments ? (
          <div className="mt-3 border-t border-border pt-3">
            {loadingSocial ? <p className="text-xs text-text-muted">Chargement...</p> : null}
            {comments.length > 0 ? (
              <ul className="space-y-3">
                {comments.map((c) => {
                  const name = `${c.user?.firstName ?? ''} ${c.user?.lastName ?? ''}`.trim() || 'Utilisateur'
                  return (
                    <li key={c.id} className="text-sm">
                      <span className="font-medium text-text-primary">{name}</span>{' '}
                      <span className="text-text-secondary">{c.text}</span>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-sm text-text-muted">Aucun commentaire pour le moment.</p>
            )}

            <form onSubmit={handleCommentSubmit} className="mt-3 flex items-center gap-2">
              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder={currentUserId ? 'Ajouter un commentaire...' : 'Connectez-vous pour commenter'}
                disabled={!currentUserId || sendingComment}
                maxLength={500}
                className="h-10 min-w-0 flex-1 rounded-[var(--radius-sm)] border border-border bg-background px-3 text-sm text-text-primary outline-none placeholder:text-text-muted focus:border-primary disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!currentUserId || sendingComment || !commentText.trim()}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-primary text-white transition-opacity disabled:opacity-50"
                aria-label="Envoyer le commentaire"
              >
                <Send className="h-4 w-4" aria-hidden />
              </button>
            </form>
          </div>
        ) : null}
      </div>
    </article>
  )
}
