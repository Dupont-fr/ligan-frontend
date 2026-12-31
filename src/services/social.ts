import { apiDelete, apiGet, apiPatch, apiPost } from '../lib/api'

export interface SocialComment {
  id: string
  text: string
  createdAt: string
  user?: { id?: string; firstName: string; lastName: string }
}

export interface ActivitySocialSummary {
  likesCount: number
  commentsCount: number
  likedByMe: boolean
  comments: SocialComment[]
}

export function getActivitySocialSummary(activityId: string): Promise<ActivitySocialSummary> {
  return apiGet<ActivitySocialSummary>(`/api/social/activities/${encodeURIComponent(activityId)}/summary`)
}

export function toggleActivityLike(activityId: string): Promise<{ likesCount: number; likedByMe: boolean }> {
  return apiPost<{ likesCount: number; likedByMe: boolean }>(`/api/social/activities/${encodeURIComponent(activityId)}/like`, {})
}

export function createActivityComment(activityId: string, text: string): Promise<{ comment: SocialComment; commentsCount: number }> {
  return apiPost<{ comment: SocialComment; commentsCount: number }>(`/api/social/activities/${encodeURIComponent(activityId)}/comments`, { text })
}

export function updateActivityComment(activityId: string, commentId: string, text: string): Promise<{ comment: SocialComment }> {
  return apiPatch<{ comment: SocialComment }>(`/api/social/activities/${encodeURIComponent(activityId)}/comments/${encodeURIComponent(commentId)}`, { text })
}

export function deleteActivityComment(activityId: string, commentId: string): Promise<{ message: string; commentsCount: number }> {
  return apiDelete<{ message: string; commentsCount: number }>(`/api/social/activities/${encodeURIComponent(activityId)}/comments/${encodeURIComponent(commentId)}`)
}
