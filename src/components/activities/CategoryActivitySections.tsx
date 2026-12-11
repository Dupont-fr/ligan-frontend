import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { ActivityCategoryRow } from '../../services/activities'
import { SocialActivityCard } from './SocialActivityCard'

interface CategoryActivitySectionsProps {
  rows: ActivityCategoryRow[]
  currentUserId?: string
  /** Affiche le lien « Voir plus » vers la recherche filtrée par catégorie. */
  showSeeMore?: boolean
}

/**
 * Fil d'activité présenté par catégorie (style mini réseau social).
 */
export function CategoryActivitySections({
  rows,
  currentUserId,
  showSeeMore = true,
}: CategoryActivitySectionsProps) {
  return (
    <div className="space-y-10">
      {rows.map((row) => (
        <section key={row.category} aria-label={row.category}>
          <div className="mb-4 flex items-baseline justify-between gap-3">
            <h2 className="text-base font-semibold text-text-primary sm:text-lg">
              {row.category}
              <span className="ml-2 text-sm font-normal text-text-muted">
                {row.count} activité{row.count > 1 ? 's' : ''}
              </span>
            </h2>
            {showSeeMore ? (
              <Link
                to={`/trouver?categorie=${encodeURIComponent(row.category)}`}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                Voir plus
                <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </Link>
            ) : null}
          </div>

          <div className="mx-auto grid max-w-2xl gap-4">
            {row.items.map((activity) => (
              <SocialActivityCard key={activity.id} activity={activity} currentUserId={currentUserId} />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
