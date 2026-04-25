import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ error: string }>
}) {
  const params = await searchParams
  return (
    <div className="min-h-svh grid place-items-center p-6">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Something went wrong</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          {params?.error ? `Error: ${params.error}` : "An unspecified error occurred."}
        </CardContent>
      </Card>
    </div>
  )
}
