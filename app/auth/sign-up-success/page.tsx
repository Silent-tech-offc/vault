import { Brand } from "@/components/brand"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export default function Page() {
  return (
    <div className="min-h-svh grid place-items-center p-6 bg-radial-glow">
      <div className="w-full max-w-sm flex flex-col items-center gap-6">
        <Brand size="lg" />
        <Card className="w-full">
          <CardHeader>
            <CardTitle>Check your inbox</CardTitle>
            <CardDescription>We sent a confirmation link to your email.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground">
            Confirm your address, then come back and sign in.
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
