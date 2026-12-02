import Link from "next/link";

export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <circle cx="32" cy="32" r="31" fill="#04140b" stroke="#a3e635" strokeOpacity=".35" />
      <path d="M32 10 L48 34 H39 L50 48 H14 L25 34 H16 Z" fill="#a3e635" />
      <rect x="29" y="48" width="6" height="8" rx="1" fill="#fff" />
    </svg>
  );
}

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="group inline-flex items-center gap-2.5" aria-label="Green Friday — home">
      <LogoMark className="h-9 w-9 transition-transform duration-300 group-hover:rotate-[-8deg]" />
      <span className={`font-display text-lg font-bold tracking-[0.18em] ${dark ? "text-forest-900" : "text-white"}`}>
        GREEN <span className={dark ? "text-forest-700" : "text-lime-glow"}>FRIDAY</span>
      </span>
    </Link>
  );
}
