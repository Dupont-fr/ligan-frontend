import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MessagesSquare,
  Search,
  ShieldCheck,
  Star,
  UserRound,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { Button } from '../components/ui/Button'
import { HeroDemo } from '../components/home/HeroDemo'
import { RecentActivities } from '../components/home/RecentActivities'
import { useAuth } from '../features/auth/AuthContext'
import { useCategories } from '../hooks/useCategories'

const steps = [
  {
    icon: Search,
    title: 'Recherchez',
    text: 'Indiquez le métier ou le service recherché : une catégorie ou un mot-clé suffit.',
  },
  {
    icon: MessagesSquare,
    title: 'Comparez',
    text: "Consultez les activités publiées : tarif, zone d'intervention et description.",
  },
  {
    icon: CheckCircle2,
    title: 'Contactez',
    text: 'Envoyez un message au professionnel et recevez sa réponse directement.',
  },
]

const trustPoints = [
  {
    icon: ShieldCheck,
    title: 'Professionnels vérifiés',
    text: 'Chaque compte est confirmé par la validation de son adresse email.',
  },
  {
    icon: Star,
    title: 'Activités à jour',
    text: 'Les professionnels publient et mettent à jour eux-mêmes leurs services.',
  },
  {
    icon: Clock,
    title: 'Réponses rapides',
    text: 'Vous échangez directement avec le professionnel, sans intermédiaire.',
  },
]

export function LandingPage() {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const categories = useCategories()
  const { user } = useAuth()

  /* Sur l'accueil on ne montre que les 10 catégories principales ;
     le bouton « Voir toutes les catégories » mène à la page dédiée /categories. */
  const HOME_CATEGORIES_LIMIT = 10
  const visibleCategories = categories.slice(0, HOME_CATEGORIES_LIMIT)

  useEffect(() => {
    if (!location.hash) return
    const el = document.getElementById(location.hash.slice(1))
    el?.scrollIntoView({ behavior: 'smooth' })
  }, [location.hash])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    navigate(q ? `/trouver?q=${encodeURIComponent(q)}` : '/trouver')
  }

  return (
    <div className='has-bottom-nav flex min-h-dvh flex-col'>
      <SiteHeader />

      <main className='flex-1'>
        {/* Hero */}
        <section className='relative overflow-hidden bg-gradient-to-b from-primary-light via-background via-30% to-background'>
          {/* Photo de fond (desktop) — sujets à droite, zone texte à gauche */}
          <img
            src='/img/hero-desktop.webp'
            alt=''
            aria-hidden
            fetchPriority='high'
            className='hero-photo absolute inset-y-0 left-0 hidden w-[115%] max-w-none object-cover object-left lg:block'
          />
          <div
            aria-hidden
            className='absolute inset-0 hidden bg-gradient-to-r from-background from-46% via-background/70 via-54% to-transparent to-64% lg:block'
          />
          {/* Photo de fond (mobile / tablette) — le pro apparaît sous le texte */}
          <div
            className='absolute inset-x-0 bottom-0 h-[420px] overflow-hidden sm:h-[520px] lg:hidden'
            aria-hidden
          >
            <img
              src='/img/hero-mobile.webp'
              alt=''
              fetchPriority='high'
              className='hero-photo h-full w-full object-cover object-center'
            />
            <div className='absolute inset-0 bg-gradient-to-b from-background via-background/55 via-40% to-transparent to-90%' />
          </div>
          <div className='relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pt-14 pb-72 sm:pt-16 lg:grid-cols-2 lg:pt-16 lg:pb-16'>
            <div className='text-center lg:text-left'>
              <span className='inline-flex items-center gap-1.5 rounded-[var(--radius-full)] border border-primary/30 bg-surface px-3 py-1 text-xs font-medium text-primary'>
                <span
                  className='h-1.5 w-1.5 rounded-full bg-secondary'
                  aria-hidden
                />
                {/*Gratuit et sans compte pour chercher*/}
                Βonne et heureuse année 2027 ! 🎉
              </span>
              <h1 className='mx-auto mt-5 max-w-3xl text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl md:text-5xl lg:mx-0'>
                Trouvez le professionnel qu’il vous faut,{' '}
                <span className='text-secondary'>autour de vous</span>
              </h1>
              <p className='mx-auto mt-4 max-w-2xl text-base text-text-secondary sm:text-lg lg:mx-0'>
                Mécaniciens, plombiers, coiffeurs, professeurs particuliers…
                Comparez les activités publiées par les professionnels de votre
                région et contactez-les en direct, sans intermédiaire.
              </p>

              <form
                onSubmit={handleSearch}
                className='mx-auto mt-8 flex max-w-xl flex-col gap-2 sm:flex-row lg:mx-0'
              >
                <div className='flex flex-1 items-center gap-2 rounded-[var(--radius-md)] border border-border bg-surface px-4 shadow-[var(--shadow-sm)]'>
                  <Search
                    className='h-4 w-4 shrink-0 text-text-muted'
                    aria-hidden
                  />
                  <input
                    type='search'
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder='Que recherchez-vous ? (ex : mécanicien)'
                    aria-label='Rechercher un professionnel'
                    className='h-12 w-full bg-transparent text-base text-text-primary outline-none placeholder:text-text-muted'
                  />
                </div>
                <Button type='submit' size='lg' className='w-full sm:w-auto'>
                  Rechercher
                </Button>
              </form>

              <div className='mx-auto mt-6 flex max-w-xl flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-text-secondary lg:mx-0 lg:justify-start'>
                <span className='inline-flex items-center gap-1.5'>
                  <CheckCircle2 className='h-4 w-4 text-success' aria-hidden />
                  Recherche 100 % gratuite
                </span>
                <span className='inline-flex items-center gap-1.5'>
                  <CheckCircle2 className='h-4 w-4 text-success' aria-hidden />
                  Sans compte pour consulter
                </span>
                <span className='inline-flex items-center gap-1.5'>
                  <CheckCircle2 className='h-4 w-4 text-success' aria-hidden />
                  Contact direct avec le pro
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Démonstration animée du parcours (mobile / tablette, sous le hero photo) */}
        <div className='flex justify-center bg-background px-4 py-10 lg:hidden'>
          <HeroDemo />
        </div>

        {/* Bandeau défilant — ticker promo type marketplace */}
        <div className='overflow-hidden border-y border-border bg-secondary py-2 text-white'>
          <div className='marquee-track' aria-hidden>
            {[0, 1].map((copy) => (
              <div
                key={copy}
                className='flex shrink-0 items-center gap-10 pr-10 text-xs font-medium uppercase tracking-wide'
              >
                <span>Recherche 100 % gratuite</span>
                <span>•</span>
                <span>Sans compte pour consulter</span>
                <span>•</span>
                <span>Contact direct avec le pro</span>
                <span>•</span>
                <span>Des dizaines de métiers réunis</span>
                <span>•</span>
                <span>Des pros près de chez vous</span>
                <span>•</span>
              </div>
            ))}
          </div>
        </div>

        {/* Activités récentes — preuve de vie + liens internes vers les fiches (SEO) */}
        <RecentActivities />

        {/* Catégories — inspiré Jumia */}
        <section
          className='mx-auto w-full max-w-6xl px-4 py-12'
          aria-labelledby='categories-title'
        >
          <div className='mb-6 flex items-end justify-between'>
            <div>
              <h2
                id='categories-title'
                className='text-xl font-bold text-text-primary sm:text-2xl'
              >
                Explorez par catégorie
              </h2>
              <p className='mt-1 text-sm text-text-secondary'>
                Des dizaines de métiers réunis au même endroit.
              </p>
            </div>
            <Link
              to='/categories'
              className='hidden items-center gap-1 text-sm font-medium text-primary hover:underline sm:inline-flex'
            >
              Tout voir <ArrowRight className='h-4 w-4' aria-hidden />
            </Link>
          </div>

          <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5'>
            {visibleCategories.map((cat) => (
              <Link
                key={cat.slug}
                to={`/trouver?categorie=${encodeURIComponent(cat.label)}`}
                className='group flex flex-col items-center gap-2 rounded-[var(--radius-md)] border border-border bg-surface px-3 py-5 text-center transition-all duration-200 ease-out hover:-translate-y-1 hover:border-primary hover:shadow-[var(--shadow-md)]'
              >
                <span className='flex h-11 w-11 items-center justify-center rounded-full bg-primary-light text-primary transition-colors group-hover:bg-primary group-hover:text-primary-contrast'>
                  <cat.icon className='h-5 w-5' aria-hidden />
                </span>
                <span className='text-xs font-medium leading-snug text-text-secondary group-hover:text-text-primary'>
                  {cat.label}
                </span>
              </Link>
            ))}
          </div>

          {categories.length > HOME_CATEGORIES_LIMIT ? (
            <div className='mt-6 flex justify-center'>
              <Link to='/categories'>
                <Button variant='outline'>
                  Voir toutes les catégories ({categories.length})
                  <ArrowRight className='h-4 w-4' aria-hidden />
                </Button>
              </Link>
            </div>
          ) : null}
        </section>

        {/* Comment ça marche — inspiré Angi */}
        <section
          id='how'
          className='border-y border-border bg-surface py-14'
          aria-labelledby='how-title'
        >
          <div className='mx-auto w-full max-w-6xl px-4'>
            <div className='text-center'>
              <h2
                id='how-title'
                className='text-xl font-bold text-text-primary sm:text-2xl'
              >
                Comment ça marche&nbsp;?
              </h2>
              <p className='mt-2 text-sm text-text-secondary'>
                De la recherche au contact, en trois étapes.
              </p>
            </div>

            <div className='mt-10 grid gap-8 sm:grid-cols-3'>
              {steps.map((step, i) => (
                <div key={step.title} className='relative text-center'>
                  <span className='mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-contrast'>
                    {i + 1}
                  </span>
                  <div className='mt-4 flex justify-center'>
                    <step.icon className='h-6 w-6 text-primary' aria-hidden />
                  </div>
                  <h3 className='mt-3 text-base font-semibold text-text-primary'>
                    {step.title}
                  </h3>
                  <p className='mt-1 text-sm text-text-secondary'>
                    {step.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Confiance */}
        <section className='mx-auto w-full max-w-6xl px-4 py-14'>
          <div className='grid gap-6 sm:grid-cols-3'>
            {trustPoints.map((point) => (
              <div key={point.title} className='flex items-start gap-4'>
                <span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-primary-light text-primary'>
                  <point.icon className='h-5 w-5' aria-hidden />
                </span>
                <div>
                  <p className='text-sm font-semibold text-text-primary'>
                    {point.title}
                  </p>
                  <p className='mt-0.5 text-sm text-text-secondary'>
                    {point.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* CTA Pros — inspiré Angi for professionals */}
        <section className='mx-auto w-full max-w-6xl px-4 pb-16'>
          <div className='overflow-hidden rounded-[var(--radius-lg)] bg-gradient-to-r from-primary to-primary-hover px-6 py-10 text-center sm:px-12'>
            <span className='inline-flex h-12 w-12 items-center justify-center rounded-full bg-primary-contrast/15'>
              <UserRound
                className='h-6 w-6 text-primary-contrast'
                aria-hidden
              />
            </span>
            <h2 className='mt-4 text-2xl font-bold text-primary-contrast sm:text-3xl'>
              Vous êtes professionnel&nbsp;?
            </h2>
            <p className='mx-auto mt-2 max-w-xl text-sm text-primary-contrast/85 sm:text-base'>
              Créez votre compte professionnel, publiez vos services, découvrez
              les activités des autres pros et sollicitez-les quand vous en avez
              besoin.
            </p>
            <div className='mt-6 flex flex-wrap items-center justify-center gap-3'>
              {user?.role === 'PROFESSIONAL' ? (
                <>
                  <Link to='/dashboard'>
                    <Button size='lg' variant='invert'>
                      Accéder à mon espace
                    </Button>
                  </Link>
                  <Link to='/trouver'>
                    <Button size='lg' variant='invert-ghost'>
                      Trouver &amp; solliciter un pro
                    </Button>
                  </Link>
                </>
              ) : (
                <>
                  <Link to='/register?role=PROFESSIONAL'>
                    <Button size='lg' variant='invert'>
                      Créer un compte pro
                    </Button>
                  </Link>
                  <Link to='/trouver'>
                    <Button size='lg' variant='invert-ghost'>
                      Parcourir les pros
                    </Button>
                  </Link>
                </>
              )}
            </div>
            <Link
              to='/tarifs'
              className='mt-5 inline-block text-sm font-medium text-primary-contrast underline-offset-4 hover:underline'
            >
              Découvrir les tarifs des professionnels →
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}
