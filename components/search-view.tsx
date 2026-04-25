"use client"

import { useEffect, useRef, useState } from "react"
import useSWR from "swr"
import { Search, Loader2, X, Clock } from "lucide-react"
import { TrackRow } from "@/components/track-row"
import type { Track } from "@/lib/types"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { createClient } from "@/lib/supabase/client"
import { Brand } from "@/components/brand"
import { AddToPlaylistDialog } from "@/components/library/add-to-playlist-dialog"
import { FollowDevPill } from "@/components/follow-dev"

const fetcher = (u: string) => fetch(u).then((r) => r.json())

export function SearchView() {
  const [q, setQ] = useState("")
  const [submitted, setSubmitted] = useState("")
  const [recents, setRecents] = useState<string[]>([])
  const [addTo, setAddTo] = useState<Track | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const { data, isLoading } = useSWR<{ items: Track[] }>(
    submitted ? `/api/search?q=${encodeURIComponent(submitted)}` : null,
    fetcher,
    { revalidateOnFocus: false },
  )

  const loadRecents = async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return setRecents([])
    const { data } = await supabase
      .from("recent_searches")
      .select("query")
      .order("created_at", { ascending: false })
      .limit(8)
    setRecents(Array.from(new Set((data || []).map((r) => r.query))))
  }

  useEffect(() => {
    loadRecents()
  }, [])

  const submit = async (value: string) => {
    const v = value.trim()
    if (!v) return
    setSubmitted(v)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (user) {
      await supabase.from("recent_searches").insert({ user_id: user.id, query: v })
      loadRecents()
    }
  }

  return (
    <div className="px-4 pt-6 max-w-xl mx-auto bg-radial-glow">
      <header className="flex items-center justify-between mb-6">
        <Brand />
        <FollowDevPill />
      </header>

      <h1 className="text-4xl font-bold leading-[1.05] text-balance">
        Find your <span className="font-serif italic text-primary text-glow">sound</span>
      </h1>
      <p className="mt-2 text-muted-foreground text-sm">
        Search any song, artist or album. Stream it instantly.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          submit(q)
          inputRef.current?.blur()
        }}
        className="mt-5 relative"
      >
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
        <input
          ref={inputRef}
          inputMode="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Songs, artists..."
          className="w-full h-12 pl-11 pr-11 rounded-full bg-card border border-border focus:border-primary focus:ring-2 focus:ring-primary/40 outline-none text-base"
        />
        {q && (
          <button
            type="button"
            onClick={() => {
              setQ("")
              setSubmitted("")
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 size-7 rounded-full grid place-items-center bg-muted text-muted-foreground"
            aria-label="Clear"
          >
            <X className="size-4" />
          </button>
        )}
      </form>

      <div className="mt-6">
        {!submitted && recents.length > 0 && (
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground mb-3">Recent</p>
            <div className="flex flex-wrap gap-2">
              {recents.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setQ(r)
                    submit(r)
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-card border border-border text-sm hover:border-primary/60"
                >
                  <Clock className="size-3.5 text-muted-foreground" />
                  {r}
                </button>
              ))}
            </div>
          </div>
        )}

        {!submitted && recents.length === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Search className="size-6" />
              </EmptyMedia>
              <EmptyTitle>Start exploring</EmptyTitle>
              <EmptyDescription>
                Try searching for an artist, song name, or even a vibe.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}

        {submitted && isLoading && (
          <div className="grid place-items-center py-16 text-muted-foreground">
            <Loader2 className="size-6 animate-spin" />
          </div>
        )}

        {submitted && !isLoading && (data?.items?.length ?? 0) === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No results</EmptyTitle>
              <EmptyDescription>Try a different query.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}

        {submitted && (data?.items?.length ?? 0) > 0 && (
          <div className="space-y-1 mt-2">
            {data!.items.map((t, i) => (
              <TrackRow
                key={t.id + i}
                track={t}
                queue={data!.items}
                index={i}
                onAddToPlaylist={setAddTo}
              />
            ))}
          </div>
        )}
      </div>

      <AddToPlaylistDialog track={addTo} onOpenChange={(o) => !o && setAddTo(null)} />
    </div>
  )
}
