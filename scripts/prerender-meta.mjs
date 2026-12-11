import fs from 'node:fs'
import path from 'node:path'

const dist = path.resolve('dist')
const base = 'https://www.liganplus.com'
const defaultDescription =
  'Ligan+ (LIGAN+) vous aide à trouver des professionnels autour de vous : mécaniciens, plombiers, coiffeurs, artisans et plus. Comparez les activités et contactez-les directement.'

const routes = [
  {
    path: '/',
    title: 'LIGAN+ | Trouvez les professionnels autour de vous',
    description: defaultDescription,
  },
  {
    path: '/trouver',
    title: 'Trouver un professionnel autour de vous | LIGAN+',
    description:
      'Trouvez un professionnel autour de vous sur Ligan+ : plombier, mécanicien, coiffeur, artisan. Consultez les activités et contactez le bon professionnel.',
  },
  {
    path: '/categories',
    title: 'Catégories de professionnels | LIGAN+',
    description:
      'Explorez les catégories de services sur Ligan+ : artisans, beauté, maison, informatique, santé et plus encore.',
  },
  {
    path: '/tarifs',
    title: 'Tarifs et plans | LIGAN+',
    description:
      'Pour les professionnels de LIGAN+. Un tarif simple, à chaque étape. Publiez vos services gratuitement, passez au niveau supérieur quand vous voulez.',
  },
  {
    path: '/a-propos',
    title: 'À propos | LIGAN+',
    description:
      'Découvrez Ligan+, la plateforme qui met en relation les clients et les professionnels locaux autour de vous.',
  },
  {
    path: '/aide',
    title: "Centre d'aide | LIGAN+",
    description:
      "Centre d'aide Ligan+ : comptes, recherche, activités, plans et paiements. Trouvez des réponses rapides à vos questions.",
  },
  {
    path: '/contact',
    title: 'Contact | LIGAN+',
    description:
      "Contactez l'équipe Ligan+ pour une question, un problème ou une suggestion.",
  },
  {
    path: '/conditions',
    title: "Conditions générales d'utilisation | LIGAN+",
    description:
      "Consultez les conditions générales d'utilisation du service LIGAN+.",
  },
  {
    path: '/confidentialite',
    title: 'Politique de confidentialité | LIGAN+',
    description:
      'Découvrez comment LIGAN+ collecte, utilise et protège vos données personnelles.',
  },
]

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')

for (const route of routes) {
  const url = base + (route.path === '/' ? '/' : route.path)
  let html = template
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(route.title)}</title>`)
  html = html.replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/, `<meta name="description" content="${escapeHtml(route.description)}" />`)
  html = html.replace(/<link rel="canonical" href="[^"]*" \/>/, `<link rel="canonical" href="${url}" />`)
  html = html.replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />`)
  html = html.replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${escapeHtml(route.title)}" />`)
  html = html.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/, `<meta property="og:description" content="${escapeHtml(route.description)}" />`)
  html = html.replace(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${escapeHtml(route.title)}" />`)
  html = html.replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${escapeHtml(route.description)}" />`)
  html = html.replace(/<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="https://www.liganplus.com/icons/icon-512.png" />`)
  html = html.replace(/<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="https://www.liganplus.com/icons/icon-512.png" />`)
  html = html.replace(/<meta name="twitter:card" content="[^"]*" \/>/, `<meta name="twitter:card" content="summary" />`)

  if (route.path === '/') {
    fs.writeFileSync(path.join(dist, 'index.html'), html)
  } else {
    const clean = route.path.replace(/^\//, '')
    const outDir = path.join(dist, clean)
    fs.mkdirSync(outDir, { recursive: true })
    fs.writeFileSync(path.join(outDir, 'index.html'), html)
    fs.writeFileSync(path.join(dist, `${clean}.html`), html)
  }
  console.log('prerendered', route.path)
}
