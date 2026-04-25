"use client"

import useSWR from "swr"
import type { Track } from "@/lib/types"
import { Loader2 } from "lucide-react"

const fetcher = (u: string) => fetch(u).then((r) => r.json())

export function LyricsPanel({ track }: { track: Track }) {
  const q = `${track.title} ${track.artist}`.trim()
  const { data, isLoading } = useSWR(q ? `/api/lyrics?q=${encodeURIComponent(q)}` : null, fetcher)

  return (
    <div className="mt-4 h-[calc(80dvh-72px)] overflow-y-auto pb-12 px-1">
      {isLoading ? (
        <div className="grid place-items-center py-16 text-muted-foreground">
          <Loader2 className="size-6 animate-spin" />
        </div>
      ) : data?.lyrics ? (
        <pre className="whitespace-pre-wrap font-sans leading-relaxed text-foreground/90">
          {data.lyrics}
        </pre>
      ) : (
        <p className="text-center py-16 text-muted-foreground">
          No lyrics found for this track.
        </p>
      )}
    </div>
  )
}
