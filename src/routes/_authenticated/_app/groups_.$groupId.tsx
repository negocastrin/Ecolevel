import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { groupQuery } from "@/lib/queries";
import { createGroupMission } from "@/lib/ecolevel.functions";
import { pageHead } from "@/lib/head";
import { PixelIcon } from "@/components/pixel-icon";
import { ProgressBar } from "@/components/progress-bar";

export const Route = createFileRoute("/_authenticated/_app/groups_/$groupId")({
  head: () => pageHead("Detalhes do grupo | EcoLevel", "Acompanhe participantes, desafios coletivos e o progresso compartilhado do grupo."),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(groupQuery(params.groupId)),
  component: GroupDetail,
});

function GroupDetail() {
  const { groupId } = Route.useParams();
  const { data } = useSuspenseQuery(groupQuery(groupId));
  const create = useServerFn(createGroupMission);
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [xp, setXp] = useState(20);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const owner = data.group.role === "owner";
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError("");
    if (title.trim().length < 3 || description.trim().length < 5) return setError("Preencha um título e uma descrição válidos.");
    setLoading(true);
    try {
      await create({ data: { groupId, title, description, xp } });
      setTitle(""); setDescription(""); setXp(20);
      await queryClient.invalidateQueries();
      toast.success("Desafio coletivo criado!");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Não foi possível criar o desafio."); }
    finally { setLoading(false); }
  };
  return (
    <div className="content-stack">
      <p className="back-row"><Link to="/groups" className="text-link">← Voltar aos grupos</Link></p>
      <section className="panel level-hero"><div className="panel-header"><div><span className="tag tag-light">{owner ? "VOCÊ É O RESPONSÁVEL" : "VOCÊ PARTICIPA"}</span><h1>{data.group.name}</h1><p className="muted">{data.group.description}</p></div><PixelIcon name="people" className="pixel-icon-xl" /></div><button className="invite-code" type="button" onClick={async () => { await navigator.clipboard.writeText(data.group.code); toast.success("Código copiado!"); }} title="Copiar código">CÓDIGO: {data.group.code}</button><div className="progress-meta"><span>PROGRESSO DO GRUPO</span><span>{data.progress}%</span></div><ProgressBar value={data.progress} label="Progresso coletivo" /></section>
      <section className="panel"><div className="panel-header"><h2>Desafios coletivos</h2><span className="xp-text">{data.missions.length} DESAFIO(S)</span></div>{data.missions.length ? data.missions.map((mission) => <Link key={mission.id} to="/group-missions/$missionId" params={{ missionId: mission.id }} className={mission.mine ? "list-row panel-success" : "list-row"}><span><strong>{mission.title}</strong><br /><span className="tiny">{mission.done}/{data.members.length} concluíram</span></span><span className="xp-text">{mission.mine ? "✓ FEITO" : `+${mission.xp} XP`}</span></Link>) : <div className="empty-state"><PixelIcon name="leaf" /><p>Nenhum desafio ainda. {owner ? "Crie o primeiro abaixo!" : "O responsável poderá criar um desafio."}</p></div>}</section>
      {owner ? <form className="panel" onSubmit={submit}><h2><PixelIcon name="plus" /> Novo desafio coletivo</h2><label className="form-label">Título<input className="form-input" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} required /></label><label className="form-label">Descrição<textarea className="form-input" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} required /></label><label className="form-label">XP por participante (10 a 50)<input className="form-input" type="number" min={10} max={50} value={xp} onChange={(event) => setXp(Number(event.target.value))} /></label><p className="form-error">{error}</p><button className="btn btn-primary" disabled={loading}>{loading ? "Criando…" : "Criar desafio"}</button></form> : null}
      <section className="panel"><h2>Participantes ({data.members.length})</h2>{data.members.map((member) => <div className="list-row" key={member.id}><span className="member-info"><span className="member-avatar">{member.name.slice(0, 1).toUpperCase()}</span><span><strong>{member.name}</strong>{member.role === "owner" ? <span className="tag tag-light"> Responsável</span> : null}</span></span><span className="tiny">{member.done} desafio(s) concluído(s)</span></div>)}</section>
    </div>
  );
}
