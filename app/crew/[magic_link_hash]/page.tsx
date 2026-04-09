import { notFound } from "next/navigation";
import { CrewPortalView } from "@/components/crew/crew-portal-view";
import { getCrewPortalSummary } from "@/lib/calculations";
import { seedData } from "@/lib/mock-data";

type CrewPortalPageProps = {
  params: Promise<{
    magic_link_hash: string;
  }>;
};

export default async function CrewPortalPage({ params }: CrewPortalPageProps) {
  const { magic_link_hash } = await params;
  const summary = getCrewPortalSummary(seedData, magic_link_hash);

  if (!summary) {
    notFound();
  }

  return <CrewPortalView summary={summary} />;
}
