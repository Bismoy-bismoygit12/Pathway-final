'use client';

interface LogoMarkProps {
  className?: string;
  title?: string;
}

/**
 * Pathway "Winding Path" mark: a path climbing toward a rising sun.
 * The path uses currentColor, so set a text color (dark/light) on the parent.
 */
export function LogoMark({ className = 'w-8 h-8', title }: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      fill="none"
    >
      <circle cx="35" cy="11" r="6.5" fill="#F97316" />
      <path
        d="M9 44c0-9 22-7 20-16s-15-6-11-13"
        stroke="currentColor"
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <circle cx="18" cy="15" r="2.4" fill="#FBBF24" />
    </svg>
  );
}

export default LogoMark;
