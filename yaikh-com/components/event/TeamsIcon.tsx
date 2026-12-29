/* Our small drawing of the Microsoft Teams mark, for sessions held on Teams. */
export function TeamsIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={className} aria-hidden="true">
      <rect x="1" y="3" width="13" height="14" rx="2.5" fill="#5059C9" />
      <circle cx="16" cy="6" r="2.5" fill="#7B83EB" />
      <rect x="12" y="9" width="7" height="7" rx="2" fill="#7B83EB" />
      <path d="M4.5 7h6v1.6H8.4V14H6.6V8.6H4.5z" fill="#fff" />
    </svg>
  );
}
