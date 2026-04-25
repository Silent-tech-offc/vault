"use client"

import useSWR from "swr"
import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"
import { upsertTrack } from "@/lib/track-cache"
import type { Playlist, Track } from "@/lib/types"
import { ListMusic, Plus } from "lucide-react"
import { toast } from "sonner"

const fetcher = async (): Promise<Playlist[]> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []
  const { data } = await supabase
    .from("playlists")
    .select("id, name, cover, created_at")
    .order("created_at", { ascending: false })
  return data || []
}

export function AddToPlaylistDialog({
  track,
  onOpenChange,
}: {
  track: Track | null
  onOpenChange: (o: boolean) => void
}) {
  const open = !!track
  const { data: playlists = [], mutate } = useSWR(open ? "playlists" : null, fetcher)
  const [newName, setNewName] = useState("")

  const addTo = async (playlistId: string) => {
    if (!track) return
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return toast.error("Sign in first")
    await upsertTrack(track)
    const { error } = await supabase
      .from("playlist_tracks")
      .insert({ playlist_id: playlistId, track_id: track.id })
    if (error && !error.message.includes("duplicate")) toast.error(error.message)
    else toast.success("Added to playlist")
    onOpenChange(false)
  }

  const createAndAdd = async () => {
    if (!newName.trim() || !track) return
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return toast.error("Sign in first")
    const { data, error } = await supabase
      .from("playlists")
      .insert({ user_id: user.id, name: newName.trim() })
      .select("id")
      .single()
    if (error || !data) {
      toast.error(error?.message || "Could not create")
      return
    }
    await addTo(data.id)
    setNewName("")
    mutate()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add to playlist</DialogTitle>
        </DialogHeader>
        <ul className="max-h-64 overflow-y-auto -mx-2">
          {playlists.length === 0 && (
            <p className="text-sm text-muted-foreground px-2 py-4">No playlists yet. Create one below.</p>
          )}
          {playlists.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => addTo(p.id)}
                className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-muted text-left"
              >
                <span className="size-10 rounded-md bg-muted grid place-items-center">
                  <ListMusic className="size-5 text-primary" />
                </span>
                <span className="text-sm font-medium">{p.name}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2 pt-2 border-t border-border">
          <Input
            placeholder="New playlist name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <Button onClick={createAndAdd} disabled={!newName.trim()} className="glow-primary">
            <Plus className="size-4 mr-1" /> Create
          </Button>
        </div>
        <DialogFooter />
      </DialogContent>
    </Dialog>
  )
}
