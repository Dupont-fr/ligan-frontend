import { useQuery } from '@tanstack/react-query'
import { Compass, LayoutGrid, Search, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CategoryActivitySections } from '../components/activities/CategoryActivitySections'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { Alert } from '../components/ui/Alert'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { useAuth } from '../features/auth/AuthContext'
import { useCategories } from '../hooks/useCategories'
import { usePageMeta } from '../lib/usePageMeta'
import { recentByCategory } from '../services/activities'

export function ExplorerPage() {
  const { user } = useAuth()
  const categories = useCategories()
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
  const displayName = user ? `${user.firstName} ${user.lastName}`.trim() : ''

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex items-start gap-3">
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

        <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] xl:grid-cols-[260px_minmax(0,680px)_300px] xl:justify-center">
          {/* Gauche */}
          <aside className="hidden self-start lg:block">
            <div className="sticky top-20 space-y-4">
            <Card className="p-4">
              <div className="flex items-center gap-3">
                <div className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-light text-sm font-semibold text-primary">
                  {user ? (user.firstName?.[0] ?? 'U').toUpperCase() : <UserRound className="h-5 w-5" aria-hidden />}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-text-primary">
                    {user ? displayName || 'Mon compte' : 'Bienvenue sur LIGAN+'}
                  </p>
                  <p className="truncate text-xs text-text-muted">
                    {user ? (user.role === 'PROFESSIONAL' ? 'Compte professionnel' : 'Compte client') : 'Découvrez les pros près de vous'}
                  </p>
                </div>
              </div>
              <div className="mt-3">
                {user ? (
                  <Link to="/dashboard" className="inline-flex w-full items-center justify-center rounded-[var(--radius-sm)] border border-border px-3 py-2 text-sm font-medium text-text-primary hover:bg-background">
                    Mon espace
                  </Link>
                ) : (
                  <Link to="/login" className="inline-flex w-full items-center justify-center rounded-[var(--radius-sm)] bg-primary px-3 py-2 text-sm font-medium text-white hover:opacity-90">
                    Se connecter
                  </Link>
                )}
              </div>
            </Card>

            <Card className="p-3">
              <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-text-muted">Raccourcis</p>
              <nav className="space-y-1" aria-label="Raccourcis explorer">
                <Link to="/explorer" className="flex items-center gap-2 rounded-[var(--radius-sm)] px-2 py-2 text-sm text-text-primary hover:bg-background">
                  <Compass className="h-4 w-4 text-primary" aria-hidden /> Explorer
                </Link>
                <Link to="/trouver" className="flex items-center gap-2 rounded-[var(--radius-sm)] px-2 py-2 text-sm text-text-primary hover:bg-background">
                  <Search className="h-4 w-4 text-primary" aria-hidden /> Trouver un pro
                </Link>
                <Link to="/categories" className="flex items-center gap-2 rounded-[var(--radius-sm)] px-2 py-2 text-sm text-text-primary hover:bg-background">
                  <LayoutGrid className="h-4 w-4 text-primary" aria-hidden /> Catégories
                </Link>
              </nav>
            </Card>
            </div>
          </aside>

          {/* Centre */}
          <div className="min-w-0">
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
          </div>

          {/* Droite */}
          <aside className="hidden self-start xl:block">
            <div className="sticky top-20 space-y-4">
            <Card className="p-4">
              <h2 className="text-sm font-semibold text-text-primary">Catégories à découvrir</h2>
              <ul className="mt-3 space-y-2">
                {categories.slice(0, 8).map((cat) => (
                  <li key={cat.slug}>
                    <Link
                      to={`/trouver?categorie=${encodeURIComponent(cat.label)}`}
                      className="flex items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-sm text-text-secondary hover:bg-background hover:text-text-primary"
                    >
                      <cat.icon className="h-4 w-4 text-primary" aria-hidden />
                      <span className="truncate">{cat.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link to="/categories" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">
                Voir toutes les catégories
              </Link>
            </Card>

            <Card className="p-4">
              <h2 className="text-sm font-semibold text-text-primary">Vous êtes professionnel ?</h2>
              <p className="mt-2 text-sm text-text-secondary">
                Publiez votre activité et recevez des demandes de clients près de chez vous.
              </p>
              <Link to="/register?role=PROFESSIONAL" className="mt-3 inline-block">
                <Button size="sm">Créer un compte pro</Button>
              </Link>
            </Card>

            <Card className="p-4">
              <p className="text-xs leading-5 text-text-muted">
                LIGAN+ vous aide à trouver des professionnels locaux et à découvrir leurs activités.
              </p>
              <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-text-muted">
                <Link to="/aide" className="hover:text-primary">Aide</Link>
                <Link to="/contact" className="hover:text-primary">Contact</Link>
                <Link to="/conditions" className="hover:text-primary">Conditions</Link>
              </div>
            </Card>
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
