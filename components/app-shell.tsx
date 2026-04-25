"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Search, Library, Settings, ListMusic } from "lucide-react"
import { cn } from "@/lib/utils"
import { MiniPlayer } from "@/components/player/mini-player"
import { FullPlayer } from "@/components/player/full-player"

const tabs = [
  { href: "/", label: "Search", icon: Search },
  { href: "/library", label: "Library", icon: Library },
  { href: "/playlists", label: "Playlists", icon: ListMusic },
  { href: "/settings", label: "Settings", icon: Settings },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isAuth = pathname?.startsWith("/auth")

  if (isAuth) {
    return <main className="min-h-dvh">{children}</main>
  }

  return (
    <div className="min-h-dvh flex flex-col">
      <main className="flex-1 pb-40 safe-top">{children}</main>
      <MiniPlayer />
      <FullPlayer />
      <nav className="fixed bottom-0 inset-x-0 z-30 border-t border-border bg-background/95 backdrop-blur safe-bottom">
        <ul className="flex items-stretch justify-around max-w-xl mx-auto">
          {tabs.map((t) => {
            const active = pathname === t.href || (t.href !== "/" && pathname?.startsWith(t.href))
            const Icon = t.icon
            return (
              <li key={t.href} className="flex-1">
                <Link
                  href={t.href}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 py-3 text-[11px] font-medium transition-colors",
                    active ? "text-primary" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-5" />
                  {t.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
