import { arcName, bookInk, bookOrange, lettering, wreath } from './logo-shapes'

/** The Shiksha logo. It takes the colour of the text around it, and the book keeps its orange. */
export const Logo = ({ className = 'h-12' }: { className?: string }) => (
  <svg viewBox="10 15 1540 377" role="img" aria-label="Shiksha Classes" className={`w-auto ${className}`} fill="currentColor">
    <path d={wreath} /><path d={arcName} /><path d={bookInk} /><path d={bookOrange} fill="#f58220" /><path d={lettering} />
  </svg>
)
