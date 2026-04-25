import Link from "next/link"
import { cn } from "@/lib/utils"

export function Brand({ className, size = "md" }: { className?: string; size?: "sm" | "md" | "lg" }) {
  const sizes = {
    sm: "text-base",
    md: "text-xl",
    lg: "text-3xl",
  } as const
  return (
    <Link href="/" className={cn("inline-flex items-center gap-2", className)}>
      <span className="grid place-items-center size-8 rounded-lg bg-primary/15 border border-primary/30">
        <svg viewBox="0 0 24 24" className="size-4 text-primary" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <line x1="4" y1="12" x2="4" y2="12" />
          <line x1="9" y1="7" x2="9" y2="17" />
          <line x1="14" y1="3" x2="14" y2="21" />
          <line x1="19" y1="9" x2="19" y2="15" />
        </svg>
      </span>
      <span className={cn("font-bold tracking-tight", sizes[size])}>
        Silent<span className="font-serif italic text-primary">ify</span>
      </span>
    </Link>
  )
}
