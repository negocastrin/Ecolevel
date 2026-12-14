import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { groupMissionQuery } from "@/lib/queries";
import { completeGroupMission } from "@/lib/ecolevel.functions";
import { pageHead } from "@/lib/head";
import { PixelIcon } from "@/components/pixel-icon";
import { ProgressBar } from "@/components/progress-bar";
import { useXpCelebration } from "@/components/xp-celebration";

export const Route = createFileRoute("/_authenticated/_app/group-missions/$missionId")({
  head: () => pageHead("Desafio coletivo | EcoLevel", "Registre sua contribuição e veja o progresso de cada participante no desafio do grupo."),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(groupMissionQuery(params.missionId)),
  component: GroupMissionDetail,
});

function GroupMissionDetail() {
  const { missionId } = Route.useParams();
  const { data } = useSuspenseQuery(groupMissionQuery(missionId));
  const complete = useServerFn(completeGroupMission);
  const queryClient = useQueryClient();
  const celebrate = useXpCelebration();
  const [loading, setLoading] = useState(false);
  const done = data.people.filter((person) => person.done).length;
  const progress = data.people.length ? Math.round(done / data.people.length * 100) : 0;
  const submit = async () => {
    setLoading(true);
    try {
      const result = await complete({ data: { id: missionId } });
      celebrate(result, result.xp - result.gained);
      toast.success(`Contribuição registrada! +${result.gained} XP`);
      await queryClient.invalidateQueries();
    } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível registrar sua conclusão."); }
    finally { setLoading(false); }
  };
  return (
    <div className="content-stack">
      <p className="back-row"><Link to="/groups/$groupId" params={{ groupId: data.mission.groupId }} className="text-link">← Voltar para {data.mission.groupName}</Link></p>
      <article className={data.mission.mine ? "panel panel-success" : "panel"}><div className="panel-header"><span className="tag">DESAFIO COLETIVO</span><span className="xp-text">+{data.mission.xp} XP</span></div><h1>{data.mission.title}</h1><p>{data.mission.description}</p><div className="progress-meta"><span>{done}/{data.people.length} participantes concluíram</span><span className="xp-text">{progress}%</span></div><ProgressBar value={progress} label="Progresso do desafio" /><br />{data.mission.mine ? <button className="btn" disabled><PixelIcon name="check" />Você já registrou</button> : <button className="btn btn-primary" disabled={loading} onClick={submit}><PixelIcon name="check" />{loading ? "Salvando…" : "Registrar minha conclusão"}</button>}</article>
      <section className="panel"><h2>Contribuições</h2>{data.people.map((person) => <div className="list-row" key={person.id}><span className="member-info"><span className="member-avatar">{person.name.slice(0, 1).toUpperCase()}</span><strong>{person.name}</strong></span><span className={person.done ? "xp-text" : "tiny"}>{person.done ? "✓ CONCLUIU" : "PENDENTE"}</span></div>)}</section>
    </div>
  );
}
