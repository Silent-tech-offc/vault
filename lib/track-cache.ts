"use client"

import { createClient } from "@/lib/supabase/client"
import type { Track } from "@/lib/types"

// Upsert track metadata into public.tracks so favorites/playlists/history can FK to it.
export async function upsertTrack(t: Track) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return
  await supabase.from("tracks").upsert({
    id: t.id,
    title: t.title,
    artist: t.artist,
    thumbnail: t.thumbnail,
    duration_sec: t.durationSec || null,
  })
}

export function rowToTrack(row: any): Track {
  return {
    id: row.id,
    title: row.title,
    artist: row.artist || "Unknown",
    thumbnail: row.thumbnail || `https://i.ytimg.com/vi/${row.id}/hqdefault.jpg`,
    durationSec: row.duration_sec || 0,
  }
}
