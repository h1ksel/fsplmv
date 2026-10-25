import TournamentAdmin from "@/components/admin/TournamentAdmin";

export default async function AdminTournamentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TournamentAdmin id={id} />;
}
