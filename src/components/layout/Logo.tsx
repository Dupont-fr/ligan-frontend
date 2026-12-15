import { Link } from 'react-router-dom'

interface LogoProps {
  className?: string
  to?: string
}

export function Logo({ className = '', to = '/' }: LogoProps) {
  return (
    <Link to={to} className={`relative inline-flex shrink-0 items-center ${className}`} aria-label="LIGAN+ | accueil">
      {/* Décoration temporaire (Noël) - à retirer après les fêtes */}
      <img
        src="/santa-hat.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -left-1 -top-2 z-10 h-6 w-auto -rotate-[18deg] drop-shadow-sm sm:h-7"
      />
      <img
        src="/logo-liganplus-light.png"
        alt="LIGAN+"
        className="h-10 w-auto shrink-0 dark:hidden"
      />
      <img
        src="/logo-liganplus-full.png"
        alt="LIGAN+"
        className="hidden h-10 w-auto shrink-0 dark:block"
      />
    </Link>
  )
}
