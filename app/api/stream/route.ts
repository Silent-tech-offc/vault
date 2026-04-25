import { resolveYtAudioCached } from "@/lib/paxsenix"
import { NextResponse } from "next/server"

// Resolve and 302 to the upstream CDN. The browser <audio> element fetches directly,
// which gives us range/seek support and avoids serverless egress.
export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 90

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const id = searchParams.get("id")?.trim()
  const format = searchParams.get("format")?.trim() || "mp3"
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })
  try {
    const r = await resolveYtAudioCached(id, format)
    // Try the direct/original URL first; fall back to alternatives if needed (handled client-side).
    return NextResponse.redirect(r.url, 302)
  } catch (e: any) {
    console.log("[v0] stream resolve failed:", e?.message)
    return NextResponse.json({ error: e?.message || "Stream failed" }, { status: 502 })
  }
}
