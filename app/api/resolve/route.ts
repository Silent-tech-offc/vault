import { NextResponse } from "next/server"
import { resolveYtAudioCached } from "@/lib/paxsenix"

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
    return NextResponse.json({
      url: r.url,
      alternatives: r.alternatives,
      title: r.title,
      thumbnail: r.thumbnail,
      format: r.format,
    })
  } catch (e: any) {
    console.log("[v0] resolve failed:", e?.message)
    return NextResponse.json({ error: e?.message || "Resolve failed" }, { status: 502 })
  }
}
