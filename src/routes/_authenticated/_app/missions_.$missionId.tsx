import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { missionQuery } from "@/lib/queries";
import { archiveMission } from "@/lib/ecolevel.functions";
import { pageHead } from "@/lib/head";
import { CompleteMissionButton } from "@/components/mission-card";
import { PixelIcon } from "@/components/pixel-icon";

export const Route = createFileRoute("/_authenticated/_app/missions_/$missionId")({
  head: () => pageHead("Detalhes da missão | EcoLevel", "Veja as orientações, acompanhe seu status e registre a conclusão da missão."),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(missionQuery(params.missionId)),
  component: MissionDetail,
});

function MissionDetail() {
  const { missionId } = Route.useParams();
  const { data: mission } = useSuspenseQuery(missionQuery(missionId));
  const archive = useServerFn(archiveMission);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const toggleArchive = async () => {
    setLoading(true);
    try {
      await archive({ data: { id: mission.id, archived: !mission.archived } });
      await queryClient.invalidateQueries();
      toast.success(mission.archived ? "Missão desarquivada." : "Missão arquivada.");
      await navigate({ to: "/missions" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível alterar a missão.");
    } finally { setLoading(false); }
  };
  return (
    <div>
      <p className="back-row"><Link to="/missions" className="text-link">← Voltar às missões</Link></p>
      <article className={mission.doneToday ? "panel panel-success" : "panel"}>
        <div className="panel-header"><span className={mission.userId ? "tag tag-light" : "tag"}>{mission.userId ? "Pessoal" : mission.category}</span><span className="xp-text">+{mission.xp} XP</span></div>
        <h1>{mission.title}</h1><p>{mission.description}</p>
        {mission.guidance ? <section className="panel panel-flat panel-success"><h2>Como colocar em prática</h2><p>{mission.guidance}</p></section> : null}
        <p className="tiny">Status: {mission.archived ? "arquivada" : mission.doneToday ? "concluída hoje" : "disponível"} · concluída {mission.times ?? 0} vez(es). O XP é concedido uma vez por dia.</p>
        <div className="mission-actions">
          {!mission.archived ? <CompleteMissionButton id={mission.id} done={mission.doneToday} /> : null}
          {mission.userId ? <Link className="btn btn-secondary" to="/mission-form/$missionId" params={{ missionId: mission.id }}><PixelIcon name="edit" />Editar</Link> : null}
          {mission.userId ? <button className="btn btn-danger" type="button" disabled={loading} onClick={toggleArchive}><PixelIcon name="archive" />{mission.archived ? "Desarquivar" : "Arquivar"}</button> : null}
        </div>
      </article>
    </div>
  );
}
