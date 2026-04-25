"use client"

import useSWR from "swr"
import { useEffect, useState } from "react"
import Link from "next/link"
import { useFavorites } from "@/components/library/use-favorites"
import { TrackRow } from "@/components/track-row"
import { createClient } from "@/lib/supabase/client"
import type { Track } from "@/lib/types"
import { rowToTrack } from "@/lib/track-cache"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Heart, History as HistoryIcon, LogIn } from "lucide-react"
import { Brand } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { AddToPlaylistDialog } from "@/components/library/add-to-playlist-dialog"

const historyFetcher = async (): Promise<Track[]> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []
  const { data } = await supabase
    .from("history")
    .select("track:tracks(*), played_at")
    .order("played_at", { ascending: false })
    .limit(50)
  const seen = new Set<string>()
  const tracks: Track[] = []
  for (const row of data || []) {
    const t = rowToTrack((row as any).track)
    if (!t.id || seen.has(t.id)) continue
    seen.add(t.id)
    tracks.push(t)
  }
  return tracks
}

export function LibraryView() {
  const { favorites } = useFavorites()
  const { data: history = [] } = useSWR("history", historyFetcher, { revalidateOnFocus: false })
  const [authed, setAuthed] = useState<boolean | null>(null)
  const [addTo, setAddTo] = useState<Track | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => setAuthed(!!data.user))
  }, [])

  if (authed === false) {
    return (
      <div className="px-4 pt-6 max-w-xl mx-auto">
        <header className="mb-6"><Brand /></header>
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <LogIn className="size-6" />
            </EmptyMedia>
            <EmptyTitle>Sign in to your library</EmptyTitle>
            <EmptyDescription>Save favorites, build playlists and sync everywhere.</EmptyDescription>
          </EmptyHeader>
          <div className="flex gap-2 justify-center">
            <Button asChild className="glow-primary"><Link href="/auth/login">Sign in</Link></Button>
            <Button asChild variant="outline"><Link href="/auth/sign-up">Sign up</Link></Button>
          </div>
        </Empty>
      </div>
    )
  }

  return (
    <div className="px-4 pt-6 max-w-xl mx-auto">
      <header className="flex items-center justify-between mb-4">
        <Brand />
      </header>
      <h1 className="text-3xl font-bold leading-tight">
        Your <span className="font-serif italic text-primary">library</span>
      </h1>

      <Tabs defaultValue="favorites" className="mt-5">
        <TabsList className="bg-card">
          <TabsTrigger value="favorites">Favorites</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>
        <TabsContent value="favorites" className="mt-4">
          {favorites.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Heart className="size-6" />
                </EmptyMedia>
                <EmptyTitle>No favorites yet</EmptyTitle>
                <EmptyDescription>Tap the heart on any track to save it here.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="space-y-1">
              {favorites.map((t, i) => (
                <TrackRow
                  key={t.id}
                  track={t}
                  queue={favorites}
                  index={i}
                  onAddToPlaylist={setAddTo}
                />
              ))}
            </div>
          )}
        </TabsContent>
        <TabsContent value="history" className="mt-4">
          {history.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <HistoryIcon className="size-6" />
                </EmptyMedia>
                <EmptyTitle>No history yet</EmptyTitle>
                <EmptyDescription>Songs you play will appear here.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <div className="space-y-1">
              {history.map((t, i) => (
                <TrackRow
                  key={t.id + i}
                  track={t}
                  queue={history}
                  index={i}
                  onAddToPlaylist={setAddTo}
                />
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <AddToPlaylistDialog track={addTo} onOpenChange={(o) => !o && setAddTo(null)} />
    </div>
  )
}
