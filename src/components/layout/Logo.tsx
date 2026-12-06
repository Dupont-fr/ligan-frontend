import { Link } from 'react-router-dom'

interface LogoProps {
  className?: string
  to?: string
}

export function Logo({ className = '', to = '/' }: LogoProps) {
  return (
    <Link to={to} className={`inline-flex items-center ${className}`} aria-label="LIGAN+ — accueil">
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
