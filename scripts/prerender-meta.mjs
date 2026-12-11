import fs from 'node:fs'
import path from 'node:path'

const dist = path.resolve('dist')
const base = 'https://www.liganplus.com'
const defaultDescription =
  'LIGAN+ : trouvez les professionnels près de vous. Mécaniciens, plombiers, coiffeurs, artisans et plus.'

const routes = [
  { path: '/', title: 'LIGAN+ — Trouvez les professionnels près de vous', description: defaultDescription },
  { path: '/trouver', title: 'Trouver un professionnel près de chez vous — LIGAN+', description: 'Recherchez un plombier, mécanicien, coiffeur ou artisan près de chez vous : résultats géolocalisés, avis et disponibilités.' },
  { path: '/categories', title: 'Catégories de professionnels — LIGAN+', description: 'Parcourez toutes les catégories de professionnels disponibles sur LIGAN+.' },
  { path: '/tarifs', title: 'Tarifs et plans — LIGAN+', description: 'Découvrez les plans LIGAN+ pour les professionnels : gratuit, PRO et PREMIUM.' },
  { path: '/a-propos', title: 'À propos — LIGAN+', description: 'La mission de LIGAN+ : connecter particuliers et professionnels locaux, près de chez vous.' },
  { path: '/aide', title: "Centre d'aide — LIGAN+", description: 'Comptes, recherche, plans et paiements : les réponses aux questions fréquentes.' },
  { path: '/contact', title: 'Contact — LIGAN+', description: 'Une question ou un problème ? Écrivez à l’équipe LIGAN+.' },
  { path: '/conditions', title: "Conditions générales d'utilisation — LIGAN+", description: "Conditions d'utilisation du service LIGAN+." },
  { path: '/confidentialite', title: 'Politique de confidentialité — LIGAN+', description: 'Comment LIGAN+ collecte et protège vos données personnelles.' },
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
