import { Link } from 'react-router-dom'

interface LogoProps {
  className?: string
  to?: string
}

export function Logo({ className = '', to = '/' }: LogoProps) {
  return (
    <Link to={to} className={`relative inline-flex items-center ${className}`} aria-label="LIGAN+ — accueil">
      {/* Décoration temporaire (Noël) - à retirer après les fêtes */}
      <img
        src="/santa-hat.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -left-2 -top-3 z-10 h-8 w-auto -rotate-12 drop-shadow-sm"
      />
      <img
        src="/logo-liganplus-light.png"
        alt="LIGAN+"
        className="h-10 w-auto dark:hidden"
      />
      <img
        src="/logo-liganplus-full.png"
        alt="LIGAN+"
        className="hidden h-10 w-auto dark:block"
      />
    </Link>
  )
}
