"use client"

import useSWR from "swr"
import { createClient } from "@/lib/supabase/client"
import type { Track } from "@/lib/types"
import { upsertTrack, rowToTrack } from "@/lib/track-cache"
import { useCallback } from "react"
import { toast } from "sonner"

const KEY = "favorites"

const fetcher = async (): Promise<Track[]> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []
  const { data, error } = await supabase
    .from("favorites")
    .select("track:tracks(*)")
    .order("created_at", { ascending: false })
  if (error) return []
  return (data || []).map((row: any) => rowToTrack(row.track)).filter((t) => t.id)
}

export function useFavorites() {
  const { data: favorites = [], mutate } = useSWR(KEY, fetcher, { revalidateOnFocus: false })
  const ids = new Set(favorites.map((t) => t.id))
  const isFav = (id: string) => ids.has(id)

  const toggleFav = useCallback(
    async (track: Track) => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        toast.error("Sign in to save favorites")
        return
      }
      if (ids.has(track.id)) {
        await mutate(favorites.filter((t) => t.id !== track.id), false)
        const { error } = await supabase
          .from("favorites")
          .delete()
          .eq("user_id", user.id)
          .eq("track_id", track.id)
        if (error) toast.error("Could not remove favorite")
        mutate()
      } else {
        await upsertTrack(track)
        await mutate([track, ...favorites], false)
        const { error } = await supabase
          .from("favorites")
          .insert({ user_id: user.id, track_id: track.id })
        if (error) toast.error("Could not add favorite")
        mutate()
      }
    },
    [favorites, ids, mutate],
  )

  return { favorites, isFav, toggleFav, mutate }
}
