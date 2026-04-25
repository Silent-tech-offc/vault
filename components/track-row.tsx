"use client"

import { Heart, MoreVertical, Play, Pause, Plus, ListPlus, Loader2 } from "lucide-react"
import type { Track } from "@/lib/types"
import { usePlayer } from "@/components/player/player-provider"
import { useFavorites } from "@/components/library/use-favorites"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useState } from "react"
import { cn } from "@/lib/utils"
import { upsertTrack } from "@/lib/track-cache"
import { createClient } from "@/lib/supabase/client"
import { toast } from "sonner"

type Props = {
  track: Track
  queue?: Track[]
  index?: number
  showFav?: boolean
  onAddToPlaylist?: (track: Track) => void
}

export function TrackRow({ track, queue, index, showFav = true, onAddToPlaylist }: Props) {
  const { current, isPlaying, isLoading, playTrack, toggle, addToQueue } = usePlayer()
  const { isFav, toggleFav } = useFavorites()
  const [historyLogged, setHistoryLogged] = useState(false)

  const isCurrent = current?.id === track.id

  const onPlay = async () => {
    if (isCurrent) {
      toggle()
      return
    }
    playTrack(track, queue, index)
    // Cache + history (best-effort)
    if (!historyLogged) {
      setHistoryLogged(true)
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        await upsertTrack(track)
        await supabase.from("history").insert({ user_id: user.id, track_id: track.id })
      }
    }
  }

  return (
    <div
      className={cn(
        "group flex items-center gap-3 py-2 px-2 rounded-xl active:bg-muted/60",
        isCurrent && "bg-muted/40",
      )}
    >
      <button type="button" onClick={onPlay} className="relative shrink-0">
        <img
          src={track.thumbnail || "/placeholder.svg"}
          alt=""
          className="size-12 rounded-lg object-cover"
        />
        <span className="absolute inset-0 grid place-items-center bg-black/40 rounded-lg opacity-0 group-hover:opacity-100 active:opacity-100 transition">
          {isCurrent && isLoading ? (
            <Loader2 className="size-5 text-white animate-spin" />
          ) : isCurrent && isPlaying ? (
            <Pause className="size-5 text-white" fill="currentColor" />
          ) : (
            <Play className="size-5 text-white" fill="currentColor" />
          )}
        </span>
      </button>

      <button type="button" onClick={onPlay} className="flex-1 min-w-0 text-left">
        <p className={cn("truncate text-sm", isCurrent ? "text-primary font-semibold" : "font-medium")}>
          {track.title}
        </p>
        <p className="truncate text-xs text-muted-foreground">{track.artist}</p>
      </button>

      {showFav && (
        <button
          type="button"
          onClick={() => toggleFav(track)}
          aria-label="Favorite"
          className={cn("size-9 rounded-full grid place-items-center", isFav(track.id) ? "text-primary" : "text-muted-foreground")}
        >
          <Heart className="size-5" fill={isFav(track.id) ? "currentColor" : "none"} />
        </button>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="More"
            className="size-9 rounded-full grid place-items-center text-muted-foreground"
          >
            <MoreVertical className="size-5" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => addToQueue(track)}>
            <Plus className="size-4 mr-2" /> Add to queue
          </DropdownMenuItem>
          {onAddToPlaylist && (
            <DropdownMenuItem onClick={() => onAddToPlaylist(track)}>
              <ListPlus className="size-4 mr-2" /> Add to playlist
            </DropdownMenuItem>
          )}
          <DropdownMenuItem
            onClick={() => {
              const t = toast.loading(`Preparing "${track.title}"...`, {
                description: "Hang tight — PaxSenix queue can take a few seconds.",
              })
              const url = `/api/download?id=${encodeURIComponent(track.id)}&title=${encodeURIComponent(track.title)}`
              // Use a hidden iframe so the browser's download manager handles the
              // attachment response without leaving the page.
              const iframe = document.createElement("iframe")
              iframe.style.display = "none"
              iframe.src = url
              document.body.appendChild(iframe)
              window.setTimeout(() => {
                toast.dismiss(t)
                toast.success("Download started")
                window.setTimeout(() => iframe.remove(), 60_000)
              }, 1500)
            }}
          >
            Download mp3
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
