import { BadgeCheck, Check, Heart, MapPin, MessageCircle, Pencil, Send, Share2, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../features/auth/AuthContext'
import { ApiError } from '../../lib/api'
import type { Activity } from '../../services/activities'
import {
  createActivityComment,
  deleteActivityComment,
  getActivitySocialSummary,
  toggleActivityLike,
  updateActivityComment,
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
  const { user } = useAuth()
  const effectiveUserId = currentUserId ?? user?.id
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
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState('')
  const [savingCommentId, setSavingCommentId] = useState<string | null>(null)
  const [deletingCommentId, setDeletingCommentId] = useState<string | null>(null)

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
    if (!effectiveUserId) {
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
    if (!effectiveUserId) {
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

  const startEditComment = (comment: SocialComment) => {
    setEditingCommentId(comment.id)
    setEditingText(comment.text)
    setSocialError(null)
  }

  const cancelEditComment = () => {
    setEditingCommentId(null)
    setEditingText('')
  }

  const handleUpdateComment = async (commentId: string) => {
    const text = editingText.trim()
    if (!text) return
    setSavingCommentId(commentId)
    setSocialError(null)
    try {
      const res = await updateActivityComment(activity.id, commentId, text)
      setComments((prev) => prev.map((c) => (c.id === commentId ? res.comment : c)))
      setEditingCommentId(null)
      setEditingText('')
    } catch (err) {
      setSocialError(err instanceof ApiError ? err.message : 'Impossible de modifier le commentaire.')
    } finally {
      setSavingCommentId(null)
    }
  }

  const handleDeleteComment = async (commentId: string) => {
    if (!window.confirm('Supprimer ce commentaire ?')) return
    setDeletingCommentId(commentId)
    setSocialError(null)
    try {
      const res = await deleteActivityComment(activity.id, commentId)
      setComments((prev) => prev.filter((c) => c.id !== commentId))
      setCommentsCount(res.commentsCount)
      if (editingCommentId === commentId) cancelEditComment()
    } catch (err) {
      setSocialError(err instanceof ApiError ? err.message : 'Impossible de supprimer le commentaire.')
    } finally {
      setDeletingCommentId(null)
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
                  const isMine = Boolean(effectiveUserId && c.user?.id === effectiveUserId)
                  const isEditing = editingCommentId === c.id
                  const isSaving = savingCommentId === c.id
                  const isDeleting = deletingCommentId === c.id
                  return (
                    <li key={c.id} className="text-sm">
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1">
                          <span className="font-medium text-text-primary">{name}</span>{' '}
                          {isEditing ? (
                            <div className="mt-2 space-y-2">
                              <input
                                value={editingText}
                                onChange={(e) => setEditingText(e.target.value)}
                                maxLength={500}
                                className="h-9 w-full rounded-[var(--radius-sm)] border border-border bg-background px-3 text-sm text-text-primary outline-none focus:border-primary"
                                disabled={isSaving}
                                autoFocus
                              />
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => { void handleUpdateComment(c.id) }}
                                  disabled={isSaving || !editingText.trim()}
                                  className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-primary px-2.5 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                                >
                                  <Check className="h-3.5 w-3.5" aria-hidden />
                                  Enregistrer
                                </button>
                                <button
                                  type="button"
                                  onClick={cancelEditComment}
                                  disabled={isSaving}
                                  className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] border border-border px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:bg-background disabled:opacity-50"
                                >
                                  <X className="h-3.5 w-3.5" aria-hidden />
                                  Annuler
                                </button>
                              </div>
                            </div>
                          ) : (
                            <span className="text-text-secondary whitespace-pre-line">{c.text}</span>
                          )}
                        </div>

                        {isMine && !isEditing ? (
                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEditComment(c)}
                              disabled={isDeleting}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-text-muted transition-colors hover:bg-background hover:text-primary disabled:opacity-50"
                              aria-label="Modifier mon commentaire"
                              title="Modifier"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden />
                            </button>
                            <button
                              type="button"
                              onClick={() => { void handleDeleteComment(c.id) }}
                              disabled={isDeleting}
                              className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] text-text-muted transition-colors hover:bg-error-light hover:text-error disabled:opacity-50"
                              aria-label="Supprimer mon commentaire"
                              title="Supprimer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden />
                            </button>
                          </div>
                        ) : null}
                      </div>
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
                placeholder={effectiveUserId ? 'Ajouter un commentaire...' : 'Connectez-vous pour commenter'}
                disabled={!effectiveUserId || sendingComment}
                maxLength={500}
                className="h-10 min-w-0 flex-1 rounded-[var(--radius-sm)] border border-border bg-background px-3 text-sm text-text-primary outline-none placeholder:text-text-muted focus:border-primary disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!effectiveUserId || sendingComment || !commentText.trim()}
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
