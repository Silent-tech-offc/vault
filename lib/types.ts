export type Track = {
  id: string // YouTube videoId
  title: string
  artist: string
  thumbnail: string
  durationSec: number
}

export type Playlist = {
  id: string
  name: string
  cover: string | null
  created_at: string
}
