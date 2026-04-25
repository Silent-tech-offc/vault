// Robust PaxSenix YouTube MP3 resolver.
// Handles the async queue + task system: submit job → poll task_url until done.

export type ResolvedAudio = {
  url: string
  alternatives: string[]
  title?: string
  thumbnail?: string
  jobId?: string
  format: string
}

const PAX_BASE = "https://api.paxsenix.org"

function authHeaders(key: string) {
  return {
    Authorization: `Bearer ${key}`,
    Accept: "application/json",
    "User-Agent": "SilentTechMusify/1.0",
  }
}

async function fetchJson(url: string, init: RequestInit, timeoutMs = 12_000): Promise<any> {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const r = await fetch(url, { ...init, signal: ctrl.signal, cache: "no-store" })
    const text = await r.text()
    let data: any = null
    try {
      data = JSON.parse(text)
    } catch {
      data = { _raw: text }
    }
    return { status: r.status, data }
  } finally {
    clearTimeout(t)
  }
}

const QUEUE_HINT = /queue|busy|wait|process|pending|rate/i

export async function resolveYtAudio(
  id: string,
  opts: { format?: string; timeoutMs?: number; onProgress?: (msg: string) => void } = {},
): Promise<ResolvedAudio> {
  const key = process.env.PAXSENIX_API_KEY
  if (!key) throw new Error("Server missing PAXSENIX_API_KEY")
  if (!id) throw new Error("Missing id")

  const format = (opts.format || "mp3").toLowerCase()
  const timeoutMs = opts.timeoutMs ?? 90_000
  const onProgress = opts.onProgress || (() => {})

  const yt = `https://www.youtube.com/watch?v=${id}`
  const submitUrl = `${PAX_BASE}/dl/ytmp3?url=${encodeURIComponent(yt)}&format=${format}`

  // 1) Submit job (with retries against transient queue / 429)
  let task_url: string | undefined
  let directUrl: string | undefined
  let title: string | undefined
  let thumbnail: string | undefined
  let jobId: string | undefined
  let lastErr = "submit failed"

  const start = Date.now()

  for (let attempt = 0; attempt < 5; attempt++) {
    if (Date.now() - start > timeoutMs) break
    try {
      const { status, data } = await fetchJson(submitUrl, { headers: authHeaders(key) })
      if (data?.directUrl || data?.url) {
        // Some endpoints might return immediate URL
        directUrl = data.directUrl || data.url
        title = data?.info?.title
        thumbnail = data?.info?.image
        break
      }
      if (data?.task_url || data?.taskUrl) {
        task_url = data.task_url || data.taskUrl
        jobId = data.jobId || data.job_id
        break
      }
      lastErr = data?.message || data?.error || `HTTP ${status}`
      if (status === 429 || QUEUE_HINT.test(String(lastErr))) {
        await new Promise((r) => setTimeout(r, 2000 + attempt * 1000))
        continue
      }
      // Non-retriable
      throw new Error(lastErr)
    } catch (e: any) {
      lastErr = e?.message || "submit error"
      if (attempt < 4) {
        await new Promise((r) => setTimeout(r, 1500 + attempt * 1000))
        continue
      }
      throw new Error(lastErr)
    }
  }

  if (directUrl) {
    return { url: directUrl, alternatives: [], title, thumbnail, jobId, format }
  }
  if (!task_url) throw new Error(lastErr || "No task url")

  onProgress("queued")

  // 2) Poll the task url
  let backoff = 1500
  while (Date.now() - start < timeoutMs) {
    await new Promise((r) => setTimeout(r, backoff))
    backoff = Math.min(backoff + 250, 3000)
    try {
      const { status, data } = await fetchJson(task_url, { headers: authHeaders(key) }, 10_000)
      if (!data) continue
      const taskStatus: string | undefined = data.status || data.state
      const message: string | undefined = data.message
      if (message) onProgress(message)

      const explicitFail =
        taskStatus === "failed" ||
        taskStatus === "error" ||
        (data.ok === false && taskStatus !== "queued" && taskStatus !== "processing" && !QUEUE_HINT.test(String(message)))

      if (taskStatus === "done" || data.ok === true) {
        // Prefer the alternative CDN URLs (proper audio/mpeg + Range support)
        // over the be.paxsenix.org proxy (which is octet-stream and no Range).
        const altsRaw: any[] = Array.isArray(data.alternative_download_urls)
          ? data.alternative_download_urls
          : []
        const httpsAlts = altsRaw.filter((a) => a?.has_ssl !== false).map((a) => a?.url).filter(Boolean) as string[]
        const otherAlts = altsRaw.filter((a) => a?.has_ssl === false).map((a) => a?.url).filter(Boolean) as string[]
        const ordered: string[] = []
        if (data.original_url) ordered.push(data.original_url)
        ordered.push(...httpsAlts)
        if (data.url || data.directUrl) ordered.push(data.url || data.directUrl)
        ordered.push(...otherAlts)
        const dedup = Array.from(new Set(ordered.filter(Boolean)))
        if (dedup.length) {
          return {
            url: dedup[0],
            alternatives: dedup.slice(1),
            title: data?.info?.title,
            thumbnail: data?.info?.image,
            jobId,
            format,
          }
        }
        // ok but no url yet — keep polling
        continue
      }
      if (explicitFail) throw new Error(message || taskStatus || `HTTP ${status}`)
      // queued / processing — keep polling
    } catch (e: any) {
      // network blip — keep trying within timeout
      lastErr = e?.message || "poll error"
    }
  }
  throw new Error(`Timed out after ${Math.round((Date.now() - start) / 1000)}s: ${lastErr}`)
}

// Cache for resolved URLs (in-memory, per-instance). Resolved URLs are time-bound by upstream CDN.
type CacheEntry = { value: ResolvedAudio; expires: number }
const cache = new Map<string, CacheEntry>()
const TTL_MS = 30 * 60 * 1000 // 30 min

export async function resolveYtAudioCached(id: string, format = "mp3"): Promise<ResolvedAudio> {
  const k = `${id}::${format}`
  const hit = cache.get(k)
  if (hit && hit.expires > Date.now()) return hit.value
  const value = await resolveYtAudio(id, { format })
  cache.set(k, { value, expires: Date.now() + TTL_MS })
  return value
}
