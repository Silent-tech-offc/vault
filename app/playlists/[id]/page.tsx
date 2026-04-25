import { PlaylistDetailView } from "@/components/library/playlist-detail-view"

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <PlaylistDetailView id={id} />
}
