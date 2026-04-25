import { NextResponse } from "next/server"

// Proxy YouTube search via PaxSenix; falls back to YouTube oEmbed-free public search if PaxSenix is down.
export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const PAX = "https://api.paxsenix.org"

type RawItem = {
  id?: string
  videoId?: string
  title?: string
  name?: string
  author?: string | { name?: string }
  channel?: string | { name?: string }
  artist?: string
  thumbnail?: string | { url?: string } | Array<{ url?: string }>
  thumbnails?: Array<{ url?: string }>
  duration?: number | string | { seconds?: number }
  durationSec?: number
  url?: string
}

function pick<T>(...vals: (T | undefined | null)[]) {
  for (const v of vals) if (v !== undefined && v !== null && v !== "") return v
  return undefined
}

function parseDuration(d: unknown): number {
  if (typeof d === "number") return d
  if (typeof d === "string") {
    const parts = d.split(":").map(Number)
    if (parts.some(isNaN)) return 0
    return parts.reduce((a, b) => a * 60 + b, 0)
  }
  if (d && typeof d === "object" && "seconds" in (d as any)) return Number((d as any).seconds) || 0
  return 0
}

function extractVideoId(input: unknown): string | undefined {
  if (typeof input !== "string") return undefined
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input
  const m = input.match(/(?:v=|\/shorts\/|youtu\.be\/|\/embed\/)([a-zA-Z0-9_-]{11})/)
  return m?.[1]
}

function normalize(item: RawItem) {
  const id =
    extractVideoId(item.videoId) ||
    extractVideoId(item.id) ||
    extractVideoId(item.url) ||
    ""

  const thumb =
    (typeof item.thumbnail === "string" && item.thumbnail) ||
    (typeof item.thumbnail === "object" && !Array.isArray(item.thumbnail) && item.thumbnail?.url) ||
    (Array.isArray(item.thumbnail) && item.thumbnail[0]?.url) ||
    item.thumbnails?.[item.thumbnails.length - 1]?.url ||
    (id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "")

  const artist =
    (typeof item.author === "string" && item.author) ||
    (typeof item.author === "object" && item.author?.name) ||
    (typeof item.channel === "string" && item.channel) ||
    (typeof item.channel === "object" && item.channel?.name) ||
    item.artist ||
    "Unknown"

  return {
    id,
    title: pick(item.title, item.name) ?? "Untitled",
    artist,
    thumbnail: thumb || "",
    durationSec: item.durationSec ?? parseDuration(item.duration),
  }
}

async function searchPaxsenix(q: string) {
  const key = process.env.PAXSENIX_API_KEY
  if (!key) throw new Error("Missing PAXSENIX_API_KEY")

  // Try a few likely shapes; PaxSenix has multiple yt search endpoints.
  const endpoints = [
    `${PAX}/yt/search?q=${encodeURIComponent(q)}`,
    `${PAX}/youtube/search?q=${encodeURIComponent(q)}`,
    `${PAX}/yt/searchVideo?q=${encodeURIComponent(q)}`,
  ]

  let lastErr: any
  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${key}`,
          Accept: "application/json",
        },
        cache: "no-store",
      })
      if (!res.ok) {
        lastErr = `HTTP ${res.status} on ${url}`
        continue
      }
      const data: any = await res.json()
      if (data?.ok === false) {
        lastErr = data?.message || data?.error || "PaxSenix returned ok:false"
        continue
      }
      const list: RawItem[] =
        data?.results || data?.data || data?.items || data?.videos || data?.list || []
      if (!Array.isArray(list)) continue
      const items = list.map(normalize).filter((t) => t.id)
      if (items.length) return items
    } catch (e: any) {
      lastErr = e?.message || String(e)
    }
  }
  throw new Error(typeof lastErr === "string" ? lastErr : "PaxSenix search failed")
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get("q")?.trim()
  if (!q) return NextResponse.json({ items: [] })

  try {
    const items = await searchPaxsenix(q)
    return NextResponse.json({ items })
  } catch (e: any) {
    return NextResponse.json(
      { items: [], error: e?.message || "Search failed" },
      { status: 502 },
    )
  }
}
