import { brand } from "@/config/site";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <a href="#" aria-label={`${brand.name} ana sayfa`} className={cn("font-[family-name:var(--font-logo)] text-[26px] font-semibold leading-none tracking-tight text-brand-gradient", className)}>
      {brand.name}
    </a>
  );
}

export function Sparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("inline-block h-[1em] w-[1em]", className)}>
      <defs>
        <linearGradient id="spark-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#833ab4" />
          <stop offset="100%" stopColor="#405de6" />
        </linearGradient>
      </defs>
      <path fill="url(#spark-g)" d="M12 1.5c.6 4.6 2.4 6.9 6.9 7.6-4.5.8-6.3 3-6.9 7.7-.7-4.7-2.5-6.9-7-7.7 4.5-.7 6.3-3 7-7.6Zm7 12c.3 2.2 1.1 3.2 3.2 3.6-2.1.3-2.9 1.4-3.2 3.6-.4-2.2-1.2-3.3-3.3-3.6 2.1-.4 2.9-1.4 3.3-3.6ZM4.5 14c.3 1.7.9 2.5 2.5 2.8-1.6.3-2.2 1-2.5 2.7-.3-1.7-.9-2.4-2.5-2.7 1.6-.3 2.2-1.1 2.5-2.8Z" />
    </svg>
  );
}
