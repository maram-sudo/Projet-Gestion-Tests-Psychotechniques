export function PsiMark({ size }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="4.4" r="1.55" />
      <path d="M12 7v14" />
      <path d="M5.2 7.4c0 6.1 2.9 9.3 6.8 9.3s6.8-3.2 6.8-9.3" />
    </svg>
  )
}

export default function Logo({
  variant = 'dark',
  tagline = false,
  size = 'md',
  className = '',
}) {
  return (
    <div className={`logo logo-${variant} logo-${size} ${className}`.trim()}>
      <span className="logo-mark">
        <PsiMark />
      </span>
      <span className="logo-copy">
        <span className="logo-title">
          PsyTech <span className="logo-pro">Pro</span>
        </span>
        {tagline && (
          <span className="logo-tagline">
            Plateforme de tests psychotechniques
          </span>
        )}
      </span>
    </div>
  )
}
