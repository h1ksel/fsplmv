import MatchAdmin from "@/components/admin/MatchAdmin";

export default async function AdminMatchPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MatchAdmin id={id} />;
}
