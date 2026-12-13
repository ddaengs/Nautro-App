// Стрелка для раскрытия деталей: «>» в закрытом виде, поворачивается вниз при открытии.
export default function ChevronIcon({ expanded }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={expanded ? 'chevron-icon expanded' : 'chevron-icon'}
    >
      <path d="m9 6 6 6-6 6" />
    </svg>
  )
}
