"use client"

import { useState } from "react"
import {
  ChevronDown,
  Heart,
  ListMusic,
  Loader2,
  Mic2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Download,
  Moon,
} from "lucide-react"
import { usePlayer } from "@/components/player/player-provider"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"
import { formatTime } from "@/lib/format"
import { useFavorites } from "@/components/library/use-favorites"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { LyricsPanel } from "@/components/player/lyrics-panel"
import { QueuePanel } from "@/components/player/queue-panel"
import { SleepTimer } from "@/components/player/sleep-timer"

export function FullPlayer() {
  const {
    current,
    isPlaying,
    isLoading,
    toggle,
    next,
    prev,
    seek,
    duration,
    position,
    shuffle,
    repeat,
    toggleShuffle,
    cycleRepeat,
    showFull,
    setShowFull,
    sleepRemainingSec,
  } = usePlayer()
  const [downloading, setDownloading] = useState(false)
  const { isFav, toggleFav } = useFavorites()

  if (!showFull || !current) return null

  const fav = isFav(current.id)

  const onDownload = async () => {
    setDownloading(true)
    try {
      const res = await fetch(`/api/stream?id=${current.id}`)
      const data = await res.json()
      if (!data?.url) throw new Error(data?.error || "No stream url")
      const a = document.createElement("a")
      a.href = data.url
      a.download = `${current.title} - ${current.artist}.mp3`
      a.target = "_blank"
      document.body.appendChild(a)
      a.click()
      a.remove()
    } catch (e) {
      // toast handled by global
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col safe-top safe-bottom">
      {/* Ambient glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage: `radial-gradient(60% 50% at 50% 0%, oklch(0.93 0.20 122 / 0.18), transparent 70%), url(${current.thumbnail})`,
          backgroundSize: "cover",
          backgroundPosition: "center",
          filter: "blur(60px) saturate(120%)",
          transform: "scale(1.2)",
        }}
      />
      <div aria-hidden className="absolute inset-0 bg-background/80" />

      <div className="relative flex-1 flex flex-col px-5 pt-4 pb-6 max-w-xl mx-auto w-full">
        <header className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setShowFull(false)}
            className="size-10 rounded-full grid place-items-center hover:bg-muted"
            aria-label="Minimize"
          >
            <ChevronDown className="size-6" />
          </button>
          <div className="text-center">
            <p className="text-[11px] uppercase tracking-widest text-muted-foreground">Now Playing</p>
            <p className="text-xs font-medium">Silent Tech Musify</p>
          </div>
          <div className="flex items-center gap-1">
            <SleepTimer />
          </div>
        </header>

        {sleepRemainingSec != null && (
          <div className="mt-2 flex items-center justify-center gap-2 text-xs text-primary">
            <Moon className="size-3.5" />
            Sleep in {formatTime(sleepRemainingSec)}
          </div>
        )}

        <div className="flex-1 grid place-items-center my-4">
          <div className="relative w-full aspect-square max-w-[360px]">
            <img
              src={current.thumbnail || "/placeholder.svg"}
              alt=""
              className={cn(
                "absolute inset-0 size-full object-cover rounded-3xl shadow-2xl",
                isPlaying && "animate-spin-slow",
              )}
              style={{ animationPlayState: isPlaying ? "running" : "paused" }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-balance leading-tight">{current.title}</h1>
          <p className="text-muted-foreground">{current.artist}</p>
        </div>

        <div className="mt-4">
          <Slider
            value={[Math.min(position, duration || 0)]}
            max={Math.max(duration || 0, 1)}
            step={1}
            onValueChange={(v) => seek(v[0])}
            className="w-full"
          />
          <div className="mt-1 flex justify-between text-[11px] tabular-nums text-muted-foreground">
            <span>{formatTime(position)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={toggleShuffle}
            aria-label="Shuffle"
            className={cn(
              "size-10 rounded-full grid place-items-center",
              shuffle ? "text-primary" : "text-muted-foreground",
            )}
          >
            <Shuffle className="size-5" />
          </button>
          <button
            type="button"
            onClick={prev}
            aria-label="Previous"
            className="size-12 rounded-full grid place-items-center"
          >
            <SkipBack className="size-7" fill="currentColor" />
          </button>
          <button
            type="button"
            onClick={toggle}
            aria-label={isPlaying ? "Pause" : "Play"}
            className="size-16 rounded-full grid place-items-center bg-primary text-primary-foreground glow-primary active:scale-95 transition"
          >
            {isLoading ? (
              <Loader2 className="size-8 animate-spin" />
            ) : isPlaying ? (
              <Pause className="size-8" fill="currentColor" />
            ) : (
              <Play className="size-8 ml-1" fill="currentColor" />
            )}
          </button>
          <button
            type="button"
            onClick={next}
            aria-label="Next"
            className="size-12 rounded-full grid place-items-center"
          >
            <SkipForward className="size-7" fill="currentColor" />
          </button>
          <button
            type="button"
            onClick={cycleRepeat}
            aria-label="Repeat"
            className={cn(
              "size-10 rounded-full grid place-items-center",
              repeat !== "off" ? "text-primary" : "text-muted-foreground",
            )}
          >
            {repeat === "one" ? <Repeat1 className="size-5" /> : <Repeat className="size-5" />}
          </button>
        </div>

        <div className="mt-6 flex items-center justify-around text-muted-foreground">
          <button
            type="button"
            onClick={() => toggleFav(current)}
            aria-label="Favorite"
            className={cn("flex flex-col items-center gap-1 text-[11px]", fav && "text-primary")}
          >
            <Heart className="size-5" fill={fav ? "currentColor" : "none"} />
            Like
          </button>

          <Sheet>
            <SheetTrigger asChild>
              <button
                type="button"
                className="flex flex-col items-center gap-1 text-[11px] hover:text-foreground"
              >
                <Mic2 className="size-5" />
                Lyrics
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-[80dvh] bg-background border-border">
              <SheetHeader>
                <SheetTitle className="font-serif italic text-2xl">Lyrics</SheetTitle>
              </SheetHeader>
              <LyricsPanel track={current} />
            </SheetContent>
          </Sheet>

          <Sheet>
            <SheetTrigger asChild>
              <button
                type="button"
                className="flex flex-col items-center gap-1 text-[11px] hover:text-foreground"
              >
                <ListMusic className="size-5" />
                Queue
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-[80dvh] bg-background border-border">
              <SheetHeader>
                <SheetTitle className="font-serif italic text-2xl">Up next</SheetTitle>
              </SheetHeader>
              <QueuePanel />
            </SheetContent>
          </Sheet>

          <button
            type="button"
            onClick={onDownload}
            disabled={downloading}
            aria-label="Download"
            className="flex flex-col items-center gap-1 text-[11px] hover:text-foreground disabled:opacity-50"
          >
            {downloading ? <Loader2 className="size-5 animate-spin" /> : <Download className="size-5" />}
            Download
          </button>
        </div>
      </div>
    </div>
  )
}
