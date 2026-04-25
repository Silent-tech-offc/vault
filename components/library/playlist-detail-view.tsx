"use client"

import useSWR from "swr"
import Link from "next/link"
import { ChevronLeft, Play, Shuffle, Trash2 } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { rowToTrack } from "@/lib/track-cache"
import type { Track } from "@/lib/types"
import { TrackRow } from "@/components/track-row"
import { usePlayer } from "@/components/player/player-provider"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

const fetcher = async (id: string): Promise<{ name: string; tracks: Track[] }> => {
  const supabase = createClient()
  const { data: pl } = await supabase.from("playlists").select("name").eq("id", id).single()
  const { data } = await supabase
    .from("playlist_tracks")
    .select("position, track:tracks(*)")
    .eq("playlist_id", id)
    .order("position", { ascending: true })
  return {
    name: pl?.name || "Playlist",
    tracks: (data || []).map((row: any) => rowToTrack(row.track)).filter((t) => t.id),
  }
}

export function PlaylistDetailView({ id }: { id: string }) {
  const router = useRouter()
  const { data, mutate } = useSWR(["playlist", id], () => fetcher(id), { revalidateOnFocus: false })
  const { playTrack, toggleShuffle, shuffle } = usePlayer()

  const tracks = data?.tracks || []
  const playAll = (start = 0) => {
    if (!tracks.length) return
    if (shuffle) toggleShuffle()
    playTrack(tracks[start], tracks, start)
  }
  const playShuffled = () => {
    if (!tracks.length) return
    const i = Math.floor(Math.random() * tracks.length)
    if (!shuffle) toggleShuffle()
    playTrack(tracks[i], tracks, i)
  }

  const remove = async () => {
    if (!confirm("Delete this playlist?")) return
    const supabase = createClient()
    const { error } = await supabase.from("playlists").delete().eq("id", id)
    if (error) toast.error(error.message)
    else {
      toast.success("Playlist deleted")
      router.push("/playlists")
    }
  }

  return (
    <div className="px-4 pt-4 max-w-xl mx-auto">
      <div className="flex items-center justify-between">
        <Link href="/playlists" className="size-10 -ml-2 rounded-full grid place-items-center hover:bg-muted">
          <ChevronLeft className="size-5" />
        </Link>
        <button
          type="button"
          onClick={remove}
          className="size-10 rounded-full grid place-items-center text-muted-foreground hover:text-destructive"
          aria-label="Delete playlist"
        >
          <Trash2 className="size-5" />
        </button>
      </div>

      <h1 className="mt-2 text-3xl font-bold leading-tight text-balance">
        {data?.name || ""}
      </h1>
      <p className="text-sm text-muted-foreground">{tracks.length} tracks</p>

      <div className="mt-4 flex gap-2">
        <Button onClick={() => playAll(0)} disabled={!tracks.length} className="glow-primary">
          <Play className="size-4 mr-1" fill="currentColor" /> Play
        </Button>
        <Button variant="outline" onClick={playShuffled} disabled={!tracks.length}>
          <Shuffle className="size-4 mr-1" /> Shuffle
        </Button>
      </div>

      <div className="mt-4 space-y-1">
        {tracks.map((t, i) => (
          <TrackRow key={t.id + i} track={t} queue={tracks} index={i} />
        ))}
      </div>
    </div>
  )
}
