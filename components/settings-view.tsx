"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Brand } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "@/components/ui/item"
import { createClient } from "@/lib/supabase/client"
import { Download, LogIn, LogOut, Smartphone, User2, Github } from "lucide-react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

export function SettingsView() {
  const [email, setEmail] = useState<string | null>(null)
  const [installable, setInstallable] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null))

    const onPrompt = (e: any) => {
      e.preventDefault()
      setInstallable(e)
    }
    window.addEventListener("beforeinstallprompt", onPrompt)
    return () => window.removeEventListener("beforeinstallprompt", onPrompt)
  }, [])

  const install = async () => {
    if (!installable) {
      toast(
        "Open the Chrome menu (⋮) and tap 'Install app' or 'Add to Home screen'.",
        { duration: 6000 }
      )
      return
    }
    installable.prompt()
    await installable.userChoice
    setInstallable(null)
  }

  const logout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/auth/login")
  }

  return (
    <div className="px-4 pt-6 max-w-xl mx-auto">
      <header className="mb-4"><Brand /></header>
      <h1 className="text-3xl font-bold leading-tight">
        <span className="font-serif italic text-primary">Settings</span>
      </h1>

      <div className="mt-6 space-y-3">
        <Item variant="outline">
          <ItemMedia variant="icon"><User2 /></ItemMedia>
          <ItemContent>
            <ItemTitle>Account</ItemTitle>
            <ItemDescription>{email ?? "Not signed in"}</ItemDescription>
          </ItemContent>
          {email ? (
            <Button variant="outline" size="sm" onClick={logout}>
              <LogOut className="size-4 mr-1" /> Sign out
            </Button>
          ) : (
            <Button asChild size="sm" className="glow-primary">
              <Link href="/auth/login"><LogIn className="size-4 mr-1" /> Sign in</Link>
            </Button>
          )}
        </Item>

        <Item variant="outline">
          <ItemMedia variant="icon"><Smartphone /></ItemMedia>
          <ItemContent>
            <ItemTitle>Install on home screen</ItemTitle>
            <ItemDescription>
              Adds Musify to your launcher with full background playback.
            </ItemDescription>
          </ItemContent>
          <Button variant="outline" size="sm" onClick={install}>
            <Download className="size-4 mr-1" /> Install
          </Button>
        </Item>

        <Item variant="outline">
          <ItemMedia variant="icon"><Github /></ItemMedia>
          <ItemContent>
            <ItemTitle>Get the APK</ItemTitle>
            <ItemDescription>
              Open <span className="text-primary">pwabuilder.com</span>, paste this site URL and click "Package" → Android. Free, no Google Cloud needed.
            </ItemDescription>
          </ItemContent>
          <Button variant="outline" size="sm" asChild>
            <a href="https://www.pwabuilder.com" target="_blank" rel="noopener noreferrer">
              Open
            </a>
          </Button>
        </Item>
      </div>

      <p className="mt-10 text-center text-xs text-muted-foreground">
        Silent Tech <span className="font-serif italic">Musify</span> — v1.0
      </p>
    </div>
  )
}
