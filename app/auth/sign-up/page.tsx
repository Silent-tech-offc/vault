"use client"

import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Brand } from "@/components/brand"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Spinner } from "@/components/ui/spinner"

export default function Page() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [repeat, setRepeat] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    if (password !== repeat) {
      setError("Passwords do not match")
      setIsLoading(false)
      return
    }
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo:
            process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ??
            `${window.location.origin}/auth/callback`,
        },
      })
      if (error) throw error
      router.push("/auth/sign-up-success")
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-svh grid place-items-center p-6 bg-radial-glow">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center gap-6">
          <Brand size="lg" />
          <div className="text-center">
            <h1 className="text-3xl font-bold">
              Join <span className="font-serif italic text-primary">Silentify</span>
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Free. No ads. Sync everywhere.
            </p>
          </div>

          <form onSubmit={submit} className="w-full">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              </Field>
              <Field>
                <FieldLabel htmlFor="repeat">Repeat password</FieldLabel>
                <Input id="repeat" type="password" required value={repeat} onChange={(e) => setRepeat(e.target.value)} />
              </Field>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" className="w-full glow-primary" disabled={isLoading}>
                {isLoading && <Spinner className="mr-2" />} Create account
              </Button>
            </FieldGroup>
          </form>

          <p className="text-sm text-muted-foreground">
            Already have one?{" "}
            <Link href="/auth/login" className="text-primary underline underline-offset-4">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
