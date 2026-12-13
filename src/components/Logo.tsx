export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-display text-lg font-bold ${className}`}>
      <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="16" className="fill-primary" />
        <circle
          cx="32"
          cy="32"
          r="19"
          fill="none"
          strokeWidth="4"
          className="stroke-primary-foreground"
        />
        <path d="M41 23l-5.5 12.5L23 41l5.5-12.5z" className="fill-saffron" />
        <circle cx="32" cy="32" r="2.5" className="fill-primary-foreground" />
      </svg>
      PathFinder AI
    </span>
  );
}
