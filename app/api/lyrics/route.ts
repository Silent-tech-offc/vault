import { NextResponse } from "next/server"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const PAX = "https://api.paxsenix.org"

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = searchParams.get("q")?.trim()
  if (!q) return NextResponse.json({ lyrics: "" })

  const key = process.env.PAXSENIX_API_KEY
  if (!key) return NextResponse.json({ error: "Missing PAXSENIX_API_KEY" }, { status: 500 })

  const endpoints = [
    `${PAX}/musixmatch/search?q=${encodeURIComponent(q)}`,
    `${PAX}/lyrics/musixmatch?q=${encodeURIComponent(q)}`,
    `${PAX}/genius/search?q=${encodeURIComponent(q)}`,
  ]

  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
        cache: "no-store",
      })
      if (!res.ok) continue
      const data: any = await res.json().catch(() => ({}))
      const lyrics =
        data?.lyrics ||
        data?.data?.lyrics ||
        data?.result?.lyrics ||
        data?.results?.[0]?.lyrics ||
        ""
      if (lyrics) return NextResponse.json({ lyrics })
    } catch {}
  }
  return NextResponse.json({ lyrics: "" })
}
