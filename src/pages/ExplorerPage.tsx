import { useQuery } from '@tanstack/react-query'
import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CategoryActivitySections } from '../components/activities/CategoryActivitySections'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { useAuth } from '../features/auth/AuthContext'
import { usePageMeta } from '../lib/usePageMeta'
import { recentByCategory } from '../services/activities'

export function ExplorerPage() {
  const { user } = useAuth()
  usePageMeta(
    'Explorer — Fil d’activité | LIGAN+',
    'Découvrez les activités publiées par les professionnels sur LIGAN+.',
  )

  const { data, isLoading, isError } = useQuery({
    queryKey: ['explore-feed'],
    queryFn: recentByCategory,
    staleTime: 60_000,
    retry: 1,
  })

  const rows = data?.rows ?? []

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex items-start gap-3">
          <div className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-light text-primary">
            <Compass className="h-5 w-5" aria-hidden />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Explorer</h1>
            <p className="mt-1 text-sm text-text-secondary">
              Le fil d’activité des professionnels : découvrez leurs services, photos et descriptions.
            </p>
          </div>
        </div>

        {isError ? <Alert variant="error">Impossible de charger le fil d’activité.</Alert> : null}

        {isLoading ? (
          <div className="mx-auto max-w-2xl space-y-4" aria-hidden>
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
                </div>
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="rounded-[var(--radius-md)] border border-border bg-surface p-8 text-center">
            <p className="text-sm text-text-secondary">Aucune activité pour le moment.</p>
            <Link to="/trouver" className="mt-4 inline-block">
              <Button variant="outline" size="sm">Trouver un pro</Button>
            </Link>
          </div>
        ) : (
          <CategoryActivitySections rows={rows} currentUserId={user?.id} />
        )}
      </main>

      <SiteFooter />
    </div>
  )
}
