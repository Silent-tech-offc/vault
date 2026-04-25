"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import type { Track } from "@/lib/types"
import { toast } from "sonner"

type RepeatMode = "off" | "all" | "one"

type PlayerState = {
  current: Track | null
  queue: Track[]
  index: number
  isPlaying: boolean
  isLoading: boolean
  duration: number
  position: number
  volume: number
  shuffle: boolean
  repeat: RepeatMode
  showFull: boolean
  sleepRemainingSec: number | null
}

type PlayerActions = {
  playTrack: (track: Track, queue?: Track[], startIndex?: number) => void
  toggle: () => void
  pause: () => void
  resume: () => void
  next: () => void
  prev: () => void
  seek: (sec: number) => void
  setVolume: (v: number) => void
  toggleShuffle: () => void
  cycleRepeat: () => void
  setShowFull: (v: boolean) => void
  setSleepTimer: (minutes: number | null) => void
  addToQueue: (t: Track) => void
  clearQueue: () => void
}

const Ctx = createContext<(PlayerState & PlayerActions) | null>(null)

export function usePlayer() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error("usePlayer must be used inside <PlayerProvider>")
  return ctx
}

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const sleepTimeoutRef = useRef<number | null>(null)
  const sleepEndAtRef = useRef<number | null>(null)
  const sleepTickRef = useRef<number | null>(null)
  // The latest user-set volume. Some Android/Chrome integrations (Bluetooth,
  // notification ducking) silently mutate the audio element's volume; we
  // re-assert this value every time the source loads to keep playback at the
  // level the user actually picked.
  const desiredVolumeRef = useRef<number>(1)

  const [state, setState] = useState<PlayerState>({
    current: null,
    queue: [],
    index: -1,
    isPlaying: false,
    isLoading: false,
    duration: 0,
    position: 0,
    volume: 1,
    shuffle: false,
    repeat: "off",
    showFull: false,
    sleepRemainingSec: null,
  })

  // Initialize the persistent audio element once.
  useEffect(() => {
    if (audioRef.current) return
    const a = new Audio()
    a.preload = "auto"
    a.volume = 1 // Explicitly set to max volume to prevent browser auto-normalization
    // No crossOrigin: PaxSenix CDN may not send CORS headers; we don't need
    // raw audio data anyway. The audio element streams cross-origin natively
    // and supports Range requests for seeking.
    audioRef.current = a

    const onTime = () => {
      setState((s) => ({ ...s, position: a.currentTime, duration: a.duration || s.duration }))
      if ("mediaSession" in navigator && a.duration) {
        try {
          navigator.mediaSession.setPositionState?.({
            duration: a.duration,
            position: a.currentTime,
            playbackRate: a.playbackRate,
          })
        } catch {}
      }
    }
    const onLoaded = () => setState((s) => ({ ...s, duration: a.duration, isLoading: false }))
    const onPlay = () => {
      setState((s) => ({ ...s, isPlaying: true }))
      if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "playing"
    }
    const onPause = () => {
      setState((s) => ({ ...s, isPlaying: false }))
      if ("mediaSession" in navigator) navigator.mediaSession.playbackState = "paused"
    }
    const onEnd = () => {
      // Use latest state via functional update
      setState((s) => {
        if (s.repeat === "one" && audioRef.current) {
          audioRef.current.currentTime = 0
          audioRef.current.play().catch(() => {})
          return s
        }
        // Defer next() to avoid stale closures
        queueMicrotask(() => nextRef.current?.())
        return s
      })
    }
    const onWaiting = () => setState((s) => ({ ...s, isLoading: true }))
    const onPlaying = () => setState((s) => ({ ...s, isLoading: false }))
    const onVolumeChange = () => {
      // Sync UI slider with the *actual* element volume in case the system
      // (lockscreen, Bluetooth, notification ducking) changed it.
      setState((s) => (Math.abs(s.volume - a.volume) > 0.001 ? { ...s, volume: a.volume } : s))
    }
    const onError = async () => {
      // Try fallback URLs from PaxSenix (alternative_download_urls) before skipping.
      const ok = await tryNextFallbackRef.current?.()
      if (ok) return
      setState((s) => ({ ...s, isLoading: false, isPlaying: false }))
      toast.error("Playback error. Trying next track...")
      queueMicrotask(() => nextRef.current?.())
    }

    a.addEventListener("timeupdate", onTime)
    a.addEventListener("loadedmetadata", onLoaded)
    a.addEventListener("play", onPlay)
    a.addEventListener("pause", onPause)
    a.addEventListener("ended", onEnd)
    a.addEventListener("waiting", onWaiting)
    a.addEventListener("playing", onPlaying)
    a.addEventListener("error", onError)
    a.addEventListener("volumechange", onVolumeChange)

    return () => {
      a.removeEventListener("timeupdate", onTime)
      a.removeEventListener("loadedmetadata", onLoaded)
      a.removeEventListener("play", onPlay)
      a.removeEventListener("pause", onPause)
      a.removeEventListener("ended", onEnd)
      a.removeEventListener("waiting", onWaiting)
      a.removeEventListener("playing", onPlaying)
      a.removeEventListener("error", onError)
      a.removeEventListener("volumechange", onVolumeChange)
    }
  }, [])

  // Mutable refs so MediaSession handlers always see latest functions.
  const nextRef = useRef<() => void>(() => {})
  const prevRef = useRef<() => void>(() => {})
  const toggleRef = useRef<() => void>(() => {})
  const tryNextFallbackRef = useRef<() => Promise<boolean>>(() => Promise.resolve(false))

  // Stores the list of fallback URLs for the currently loading track so the
  // 'error' event handler can try them in order before giving up.
  const fallbackUrlsRef = useRef<string[]>([])
  const currentTrackIdRef = useRef<string | null>(null)

  const tryNextFallback = useCallback(async () => {
    const a = audioRef.current
    if (!a) return false
    const next = fallbackUrlsRef.current.shift()
    if (!next) return false
    console.log("[v0] Trying fallback URL")
    a.src = next
    a.volume = desiredVolumeRef.current
    try {
      await a.play()
      return true
    } catch {
      return false
    }
  }, [])

  const loadAndPlay = useCallback(async (track: Track) => {
    const a = audioRef.current
    if (!a) return
    currentTrackIdRef.current = track.id
    fallbackUrlsRef.current = []
    setState((s) => ({ ...s, current: track, isLoading: true, position: 0, duration: 0 }))
    const toastId = toast.loading(`Loading "${track.title}"...`, {
      description: "Fetching from source — this can take a few seconds.",
    })
    try {
      const res = await fetch(`/api/resolve?id=${encodeURIComponent(track.id)}`)
      const data = await res.json()
      if (!res.ok || !data?.url) throw new Error(data?.error || "No stream url")
      // Race: user may have skipped while we were resolving
      if (currentTrackIdRef.current !== track.id) {
        toast.dismiss(toastId)
        return
      }
      fallbackUrlsRef.current = Array.isArray(data.alternatives) ? [...data.alternatives] : []
      a.src = data.url
      // Re-assert user's desired volume so each new track plays at a stable level.
      a.volume = desiredVolumeRef.current
      await a.play()
      toast.dismiss(toastId)
    } catch (e: any) {
      toast.dismiss(toastId)
      console.log("[v0] resolve error:", e?.message)
      toast.error(e?.message || "Could not stream this track")
      setState((s) => ({ ...s, isLoading: false, isPlaying: false }))
    }

    // MediaSession metadata for lockscreen controls
    if ("mediaSession" in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: "Silentify",
        artwork: [96, 192, 256, 384, 512].map((s) => ({
          src: track.thumbnail,
          sizes: `${s}x${s}`,
          type: "image/jpeg",
        })),
      })
    }
  }, [])

  const playTrack = useCallback(
    (track: Track, queue?: Track[], startIndex?: number) => {
      const q = queue && queue.length ? queue : [track]
      const idx = typeof startIndex === "number" ? startIndex : q.findIndex((t) => t.id === track.id)
      setState((s) => ({ ...s, queue: q, index: Math.max(0, idx) }))
      loadAndPlay(track)
    },
    [loadAndPlay],
  )

  const pause = useCallback(() => audioRef.current?.pause(), [])
  const resume = useCallback(() => audioRef.current?.play().catch(() => {}), [])
  const toggle = useCallback(() => {
    const a = audioRef.current
    if (!a) return
    if (a.paused) a.play().catch(() => {})
    else a.pause()
  }, [])

  const next = useCallback(() => {
    setState((s) => {
      if (!s.queue.length) return s
      let nextIndex: number
      if (s.shuffle) {
        if (s.queue.length === 1) nextIndex = 0
        else {
          do {
            nextIndex = Math.floor(Math.random() * s.queue.length)
          } while (nextIndex === s.index)
        }
      } else {
        nextIndex = s.index + 1
        if (nextIndex >= s.queue.length) {
          if (s.repeat === "all") nextIndex = 0
          else return { ...s, isPlaying: false }
        }
      }
      const t = s.queue[nextIndex]
      if (t) loadAndPlay(t)
      return { ...s, index: nextIndex, current: t || s.current }
    })
  }, [loadAndPlay])

  const prev = useCallback(() => {
    const a = audioRef.current
    if (a && a.currentTime > 4) {
      a.currentTime = 0
      return
    }
    setState((s) => {
      if (!s.queue.length) return s
      const nextIndex = s.index <= 0 ? s.queue.length - 1 : s.index - 1
      const t = s.queue[nextIndex]
      if (t) loadAndPlay(t)
      return { ...s, index: nextIndex, current: t || s.current }
    })
  }, [loadAndPlay])

  nextRef.current = next
  prevRef.current = prev
  toggleRef.current = toggle
  tryNextFallbackRef.current = tryNextFallback

  // MediaSession action handlers (lockscreen / notification)
  useEffect(() => {
    if (!("mediaSession" in navigator)) return
    const ms = navigator.mediaSession
    ms.setActionHandler("play", () => audioRef.current?.play().catch(() => {}))
    ms.setActionHandler("pause", () => audioRef.current?.pause())
    ms.setActionHandler("nexttrack", () => nextRef.current?.())
    ms.setActionHandler("previoustrack", () => prevRef.current?.())
    ms.setActionHandler("seekto", (d) => {
      if (audioRef.current && typeof d.seekTime === "number") audioRef.current.currentTime = d.seekTime
    })
    ms.setActionHandler("seekforward", (d) => {
      if (audioRef.current) audioRef.current.currentTime += d.seekOffset || 10
    })
    ms.setActionHandler("seekbackward", (d) => {
      if (audioRef.current) audioRef.current.currentTime -= d.seekOffset || 10
    })
    return () => {
      ;["play", "pause", "nexttrack", "previoustrack", "seekto", "seekforward", "seekbackward"].forEach(
        (a) => ms.setActionHandler(a as MediaSessionAction, null),
      )
    }
  }, [])

  const seek = useCallback((sec: number) => {
    if (audioRef.current) audioRef.current.currentTime = sec
  }, [])
  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v))
    desiredVolumeRef.current = clamped
    if (audioRef.current) audioRef.current.volume = clamped
    setState((s) => ({ ...s, volume: clamped }))
  }, [])
  const toggleShuffle = useCallback(() => setState((s) => ({ ...s, shuffle: !s.shuffle })), [])
  const cycleRepeat = useCallback(
    () =>
      setState((s) => ({
        ...s,
        repeat: s.repeat === "off" ? "all" : s.repeat === "all" ? "one" : "off",
      })),
    [],
  )
  const setShowFull = useCallback((v: boolean) => setState((s) => ({ ...s, showFull: v })), [])
  const addToQueue = useCallback(
    (t: Track) =>
      setState((s) => {
        if (s.queue.some((x) => x.id === t.id)) return s
        return { ...s, queue: [...s.queue, t] }
      }),
    [],
  )
  const clearQueue = useCallback(
    () => setState((s) => ({ ...s, queue: s.current ? [s.current] : [], index: s.current ? 0 : -1 })),
    [],
  )

  // Sleep timer
  const setSleepTimer = useCallback((minutes: number | null) => {
    if (sleepTimeoutRef.current) {
      clearTimeout(sleepTimeoutRef.current)
      sleepTimeoutRef.current = null
    }
    if (sleepTickRef.current) {
      clearInterval(sleepTickRef.current)
      sleepTickRef.current = null
    }
    sleepEndAtRef.current = null
    if (minutes == null) {
      setState((s) => ({ ...s, sleepRemainingSec: null }))
      return
    }
    const ms = minutes * 60_000
    sleepEndAtRef.current = Date.now() + ms
    sleepTimeoutRef.current = window.setTimeout(() => {
      audioRef.current?.pause()
      setState((s) => ({ ...s, sleepRemainingSec: null }))
      toast("Sleep timer ended. Goodnight.")
    }, ms)
    setState((s) => ({ ...s, sleepRemainingSec: Math.round(ms / 1000) }))
    sleepTickRef.current = window.setInterval(() => {
      const end = sleepEndAtRef.current
      if (!end) return
      const rem = Math.max(0, Math.round((end - Date.now()) / 1000))
      setState((s) => ({ ...s, sleepRemainingSec: rem }))
    }, 1000)
  }, [])

  const value = useMemo(
    () => ({
      ...state,
      playTrack,
      toggle,
      pause,
      resume,
      next,
      prev,
      seek,
      setVolume,
      toggleShuffle,
      cycleRepeat,
      setShowFull,
      setSleepTimer,
      addToQueue,
      clearQueue,
    }),
    [state, playTrack, toggle, pause, resume, next, prev, seek, setVolume, toggleShuffle, cycleRepeat, setShowFull, setSleepTimer, addToQueue, clearQueue],
  )

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
