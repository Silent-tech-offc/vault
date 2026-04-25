"use client"

import { usePlayer } from "@/components/player/player-provider"
import { cn } from "@/lib/utils"

export function QueuePanel() {
  const { queue, index, playTrack } = usePlayer()
  return (
    <div className="mt-4 h-[calc(80dvh-72px)] overflow-y-auto pb-12">
      {queue.length === 0 ? (
        <p className="text-center text-muted-foreground py-16">Queue is empty.</p>
      ) : (
        <ul className="divide-y divide-border">
          {queue.map((t, i) => (
            <li key={t.id + i}>
              <button
                type="button"
                onClick={() => playTrack(t, queue, i)}
                className="w-full flex items-center gap-3 py-2.5 px-1 text-left"
              >
                <img src={t.thumbnail || "/placeholder.svg"} alt="" className="size-12 rounded-md object-cover" />
                <div className="flex-1 min-w-0">
                  <p className={cn("truncate text-sm", i === index && "text-primary font-semibold")}>
                    {t.title}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{t.artist}</p>
                </div>
                {i === index && <span className="text-[10px] uppercase tracking-widest text-primary">Now</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
