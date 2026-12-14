import { useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { groupsQuery } from "@/lib/queries";
import { createGroup, joinGroup } from "@/lib/ecolevel.functions";
import { pageHead } from "@/lib/head";
import { PixelIcon } from "@/components/pixel-icon";

export const Route = createFileRoute("/_authenticated/_app/groups")({
  head: () => pageHead("Grupos e desafios | EcoLevel", "Crie um grupo, convide participantes e evoluam juntos com missões coletivas."),
  loader: ({ context }) => context.queryClient.ensureQueryData(groupsQuery()),
  component: Groups,
});

function Groups() {
  const { data: groups } = useSuspenseQuery(groupsQuery());
  const create = useServerFn(createGroup);
  const join = useServerFn(joinGroup);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [joinError, setJoinError] = useState("");
  const [loading, setLoading] = useState(false);

  const submitCreate = async (event: FormEvent) => {
    event.preventDefault(); setError("");
    if (name.trim().length < 3) return setError("O nome do grupo precisa de pelo menos 3 caracteres.");
    setLoading(true);
    try {
      const result = await create({ data: { name, description } });
      await queryClient.invalidateQueries();
      await navigate({ to: "/groups/$groupId", params: { groupId: result.id } });
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Não foi possível criar o grupo."); }
    finally { setLoading(false); }
  };
  const submitJoin = async (event: FormEvent) => {
    event.preventDefault(); setJoinError("");
    if (code.trim().length !== 6) return setJoinError("Informe o código de 6 caracteres.");
    setLoading(true);
    try {
      const result = await join({ data: { code: code.toUpperCase() } });
      await queryClient.invalidateQueries();
      await navigate({ to: "/groups/$groupId", params: { groupId: result.id } });
    } catch (reason) { setJoinError(reason instanceof Error ? reason.message : "Não foi possível entrar no grupo."); }
    finally { setLoading(false); }
  };
  return (
    <div className="content-stack">
      <div className="page-heading"><div><p className="tag tag-light">COMUNIDADE</p><h1>Melhor juntos</h1><p>Compartilhe desafios e acompanhe cada contribuição.</p></div></div>
      <div className="grid-two">
        <form className="panel" onSubmit={submitCreate}><h2><PixelIcon name="plus" /> Criar um grupo</h2><label className="form-label">Nome<input className="form-input" value={name} onChange={(event) => setName(event.target.value)} maxLength={50} required /></label><label className="form-label">Descrição (opcional)<input className="form-input" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={200} /></label><p className="form-error">{error}</p><button className="btn btn-primary" disabled={loading}>Criar grupo</button></form>
        <form className="panel" onSubmit={submitJoin}><h2><PixelIcon name="people" /> Entrar com código</h2><p className="muted">Peça o código de 6 caracteres ao responsável pelo grupo.</p><label className="form-label">Código do grupo<input className="form-input pixel-font" value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} maxLength={6} required /></label><p className="form-error">{joinError}</p><button className="btn" disabled={loading}>Participar</button></form>
      </div>
      <section><div className="panel-header"><h2>Meus grupos</h2><span className="xp-text">{groups.length} GRUPO(S)</span></div>{groups.length ? <div className="grid-cards">{groups.map((group) => <Link key={group.id} to="/groups/$groupId" params={{ groupId: group.id }} className="panel shortcut-card"><span className="shortcut-icon"><PixelIcon name="people" /></span><span><span className="tag tag-light">{group.role === "owner" ? "Responsável" : "Participante"}</span><h2>{group.name}</h2><p>{group.members} participantes · {group.missions} desafios</p></span></Link>)}</div> : <div className="panel empty-state"><PixelIcon name="people" /><p>Você ainda não participa de nenhum grupo.</p></div>}</section>
    </div>
  );
}
