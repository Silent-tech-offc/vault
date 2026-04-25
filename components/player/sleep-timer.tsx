"use client"

import { Moon } from "lucide-react"
import { usePlayer } from "@/components/player/player-provider"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const presets = [5, 10, 15, 30, 45, 60]

export function SleepTimer() {
  const { sleepRemainingSec, setSleepTimer } = usePlayer()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Sleep timer"
          className="size-10 rounded-full grid place-items-center hover:bg-muted text-muted-foreground"
        >
          <Moon className={sleepRemainingSec != null ? "size-5 text-primary" : "size-5"} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel>Sleep timer</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {presets.map((m) => (
          <DropdownMenuItem key={m} onClick={() => setSleepTimer(m)}>
            {m} minutes
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => setSleepTimer(null)}>Off</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
