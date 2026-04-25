import { resolveYtAudioCached } from "@/lib/paxsenix"
import { NextResponse } from "next/server"

// Stream-proxy the resolved mp3 with Content-Disposition so the browser saves it.
// (Cross-origin downloads with the `download` attribute are ignored by browsers,
// so we must proxy the bytes through this route.)
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 300

function safeFilename(name: string) {
  return name.replace(/[^\w\d \-_.()]/g, "").trim().slice(0, 120) || "track"
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get("id")?.trim()
  const titleParam = searchParams.get("title")?.trim()
  const format = (searchParams.get("format")?.trim() || "mp3").toLowerCase()
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  try {
    const r = await resolveYtAudioCached(id, format)
    const title = safeFilename(titleParam || r.title || id)

    const candidates = [r.url, ...r.alternatives]
    let upstream: Response | null = null
    let lastErr = ""
    for (const url of candidates) {
      try {
        const resp = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" } })
        if (resp.ok && resp.body) {
          upstream = resp
          break
        }
        lastErr = `HTTP ${resp.status} from ${url.split("/")[2]}`
      } catch (e: any) {
        lastErr = e?.message || "fetch error"
      }
    }
    if (!upstream || !upstream.body) {
      return NextResponse.json({ error: lastErr || "Upstream unavailable" }, { status: 502 })
    }

    const headers = new Headers()
    headers.set("Content-Type", upstream.headers.get("Content-Type") || `audio/${format}`)
    const len = upstream.headers.get("Content-Length")
    if (len) headers.set("Content-Length", len)
    headers.set(
      "Content-Disposition",
      `attachment; filename="${title}.${format}"; filename*=UTF-8''${encodeURIComponent(title)}.${format}`,
    )
    headers.set("Cache-Control", "no-store")
    return new Response(upstream.body, { status: 200, headers })
  } catch (e: any) {
    console.log("[v0] download failed:", e?.message)
    return NextResponse.json({ error: e?.message || "Download failed" }, { status: 502 })
  }
}
