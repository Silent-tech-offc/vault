"use client"

import useSWR from "swr"
import { useState } from "react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"
import { Brand } from "@/components/brand"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Plus, ListMusic } from "lucide-react"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { toast } from "sonner"
import type { Playlist } from "@/lib/types"

const fetcher = async (): Promise<Playlist[]> => {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return []
  const { data } = await supabase
    .from("playlists")
    .select("id, name, cover, created_at")
    .order("created_at", { ascending: false })
  return data || []
}

export function PlaylistsView() {
  const { data: playlists = [], mutate } = useSWR("playlists", fetcher, { revalidateOnFocus: false })
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [creating, setCreating] = useState(false)

  const create = async () => {
    if (!name.trim()) return
    setCreating(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      toast.error("Sign in to create playlists")
      setCreating(false)
      return
    }
    const { error } = await supabase.from("playlists").insert({ user_id: user.id, name: name.trim() })
    if (error) toast.error(error.message)
    else {
      toast.success("Playlist created")
      setName("")
      setOpen(false)
      mutate()
    }
    setCreating(false)
  }

  return (
    <div className="px-4 pt-6 max-w-xl mx-auto">
      <header className="flex items-center justify-between mb-4">
        <Brand />
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="rounded-full glow-primary">
              <Plus className="size-4 mr-1" /> New
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create playlist</DialogTitle>
            </DialogHeader>
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="pl-name">Name</FieldLabel>
                <Input
                  id="pl-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Late night drives"
                  autoFocus
                />
              </Field>
            </FieldGroup>
            <DialogFooter>
              <Button onClick={create} disabled={creating || !name.trim()} className="glow-primary">
                Create
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </header>

      <h1 className="text-3xl font-bold leading-tight">
        Your <span className="font-serif italic text-primary">playlists</span>
      </h1>

      <div className="mt-5">
        {playlists.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ListMusic className="size-6" />
              </EmptyMedia>
              <EmptyTitle>No playlists yet</EmptyTitle>
              <EmptyDescription>Tap "New" to create your first one.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="grid grid-cols-2 gap-3">
            {playlists.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/playlists/${p.id}`}
                  className="block rounded-2xl border border-border bg-card p-3 active:scale-[0.99] transition"
                >
                  <div className="aspect-square rounded-xl bg-muted grid place-items-center mb-2 overflow-hidden">
                    {p.cover ? (
                      <img src={p.cover} alt="" className="size-full object-cover" />
                    ) : (
                      <ListMusic className="size-8 text-primary" />
                    )}
                  </div>
                  <p className="font-semibold text-sm truncate">{p.name}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
