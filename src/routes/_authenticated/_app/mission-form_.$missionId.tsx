import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { MissionForm } from "@/components/mission-form";
import { missionQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";

export const Route = createFileRoute("/_authenticated/_app/mission-form_/$missionId")({
  head: () => pageHead("Editar missão pessoal | EcoLevel", "Atualize o título, a descrição e as orientações da sua missão pessoal."),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(missionQuery(params.missionId)),
  component: EditMission,
});

function EditMission() {
  const { missionId } = Route.useParams();
  const { data: mission } = useSuspenseQuery(missionQuery(missionId));
  if (!mission.userId) return <div className="panel empty-state"><h1>Missão somente leitura</h1><p>Missões oficiais não podem ser editadas.</p></div>;
  return <MissionForm mission={mission} />;
}
