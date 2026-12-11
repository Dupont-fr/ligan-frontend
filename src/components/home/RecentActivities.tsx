import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { recentByCategory } from '../../services/activities'
import { SocialActivityCard } from '../activities/SocialActivityCard'
import { Button } from '../ui/Button'

/* Fil d'activité (landing) : mini réseau social, vertical, par catégorie. */
export function RecentActivities() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['landing-recent-by-category'],
    queryFn: recentByCategory,
    staleTime: 5 * 60_000,
    retry: 1,
  })

  if (isError) return null

  const rows = data?.rows ?? []

  if (isLoading) {
    return (
      <section className="mx-auto w-full max-w-6xl px-4 py-12" aria-labelledby="recent-title" aria-busy>
        <h2 id="recent-title" className="text-xl font-bold text-text-primary sm:text-2xl">
          Fil d’activité
        </h2>
        <div className="mx-auto mt-6 max-w-2xl space-y-4" aria-hidden>
          {[0, 1, 2].map((n) => (
            <div key={n} className="overflow-hidden rounded-[var(--radius-md)] border border-border bg-surface">
              <div className="flex items-center gap-3 px-4 py-3">
                <div className="h-10 w-10 animate-pulse rounded-full bg-background" />
                <div className="space-y-2">
                  <div className="h-3 w-28 animate-pulse rounded bg-background" />
                  <div className="h-3 w-20 animate-pulse rounded bg-background" />
                </div>
              </div>
              <div className="aspect-[16/9] animate-pulse bg-background" />
              <div className="space-y-2 px-4 py-3">
                <div className="h-4 w-2/3 animate-pulse rounded bg-background" />
                <div className="h-3 w-full animate-pulse rounded bg-background" />
                <div className="h-3 w-5/6 animate-pulse rounded bg-background" />
              </div>
            </div>
          ))}
        </div>
      </section>
    )
  }

  if (rows.length === 0) {
    return (
      <section className="mx-auto w-full max-w-6xl px-4 py-12" aria-labelledby="recent-title">
        <div className="rounded-[var(--radius-lg)] border border-border bg-surface px-6 py-10 text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-primary-light text-primary">
            <Plus className="h-5 w-5" aria-hidden />
          </span>
          <h2 id="recent-title" className="mt-3 text-xl font-bold text-text-primary sm:text-2xl">
            Soyez le premier à publier votre activité
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-text-secondary">
            Aucune activité pour le moment dans votre région. Créez votre compte professionnel et
            présentez vos services en quelques minutes.
          </p>
          <Link to="/register?role=PROFESSIONAL" className="mt-5 inline-block">
            <Button>
              Créer un compte pro
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Button>
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-12" aria-labelledby="recent-title">
      <div className="mb-6">
        <h2 id="recent-title" className="text-xl font-bold text-text-primary sm:text-2xl">
          Fil d’activité
        </h2>
        <p className="mt-1 text-sm text-text-secondary">
          Découvrez les activités publiées par les professionnels, comme dans un mini réseau social.
        </p>
      </div>

      <div className="space-y-10">
        {rows.map((row) => (
          <div key={row.category} data-recent-row>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h3 className="text-base font-semibold text-text-primary sm:text-lg">
                {row.category}
                <span className="ml-2 text-sm font-normal text-text-muted">
                  {row.count} activité{row.count > 1 ? 's' : ''}
                </span>
              </h3>
            </div>

            <div className="overflow-x-hidden">
              <ul className="-mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-4 pb-2 sm:mx-0 sm:px-0">
                {row.items.map((activity) => (
                  <li key={activity.id} className="flex w-[86vw] max-w-[24rem] shrink-0 snap-start sm:w-[28rem] sm:max-w-none">
                    <SocialActivityCard activity={activity} />
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-3">
              <Link to={`/trouver?categorie=${encodeURIComponent(row.category)}`} className="inline-flex">
                <Button variant="outline" size="sm">
                  Voir plus
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
