/** Orbit monogram: a lit core with one satellite — the Digital Universe in miniature. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="logo-mark">
      <defs>
        <radialGradient id="lm-core" cx="45%" cy="40%" r="60%">
          <stop offset="0" stopColor="#e6f3ff" />
          <stop offset="0.45" stopColor="#59a8ff" />
          <stop offset="1" stopColor="#2a4fd6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="16" cy="16" r="7.5" fill="url(#lm-core)" />
      <ellipse cx="16" cy="16" rx="14" ry="5.4" fill="none" stroke="#a9b8ee" strokeOpacity="0.7" strokeWidth="1.2" transform="rotate(-24 16 16)" />
      <circle className="logo-sat" cx="27.4" cy="10.6" r="1.9" fill="#f1f4ff" />
    </svg>
  );
}
