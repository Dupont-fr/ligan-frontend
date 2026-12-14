import { Link } from 'react-router-dom'

interface LogoProps {
  className?: string
  to?: string
}

export function Logo({ className = '', to = '/' }: LogoProps) {
  return (
    <Link to={to} className={`relative inline-flex items-center ${className}`} aria-label="LIGAN+ — accueil">
      {/* Décoration temporaire (Noël) - à retirer après les fêtes */}
      <svg
        aria-hidden="true"
        viewBox="0 0 64 64"
        className="pointer-events-none absolute -left-1 -top-3 z-10 h-7 w-7 -rotate-12 drop-shadow-sm"
      >
        <path d="M12 44 L32 10 L52 44 Z" fill="#e50914" />
        <path d="M20 38 C24 30 28 26 32 20 C36 26 40 30 44 38" fill="#ff3b3b" opacity="0.35" />
        <rect x="9" y="40" width="46" height="10" rx="5" fill="#ffffff" />
        <circle cx="32" cy="10" r="5" fill="#ffffff" />
      </svg>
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
