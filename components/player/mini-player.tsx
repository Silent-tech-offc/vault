"use client"

import { Pause, Play, SkipForward, Loader2 } from "lucide-react"
import { usePlayer } from "@/components/player/player-provider"
import { cn } from "@/lib/utils"

export function MiniPlayer() {
  const { current, isPlaying, isLoading, toggle, next, setShowFull, position, duration } = usePlayer()
  if (!current) return null
  const pct = duration ? Math.min(100, (position / duration) * 100) : 0

  return (
    <div className="fixed bottom-[64px] inset-x-0 z-30 px-2 pb-1 safe-bottom pointer-events-none">
      <button
        type="button"
        onClick={() => setShowFull(true)}
        className={cn(
          "pointer-events-auto w-full max-w-xl mx-auto flex items-center gap-3 rounded-2xl border border-border",
          "bg-card/90 backdrop-blur px-2 py-2 text-left active:scale-[0.99] transition",
        )}
      >
        <div className="relative shrink-0">
          <img
            src={current.thumbnail || "/placeholder.svg"}
            alt=""
            className="size-12 rounded-xl object-cover"
          />
        </div>
        <div className="flex-1 min-w-0">
          <p className="truncate text-sm font-semibold">{current.title}</p>
          <p className="truncate text-xs text-muted-foreground">{current.artist}</p>
          <div className="mt-1 h-0.5 w-full bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            toggle()
          }}
          aria-label={isPlaying ? "Pause" : "Play"}
          className="size-10 rounded-full grid place-items-center bg-primary text-primary-foreground"
        >
          {isLoading ? (
            <Loader2 className="size-5 animate-spin" />
          ) : isPlaying ? (
            <Pause className="size-5" fill="currentColor" />
          ) : (
            <Play className="size-5" fill="currentColor" />
          )}
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            next()
          }}
          aria-label="Next"
          className="size-10 rounded-full grid place-items-center text-foreground/80"
        >
          <SkipForward className="size-5" />
        </button>
      </button>
    </div>
  )
}
