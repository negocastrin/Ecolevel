import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { missionsQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";
import { MissionCard } from "@/components/mission-card";
import { PixelIcon } from "@/components/pixel-icon";

export const Route = createFileRoute("/_authenticated/_app/missions")({
  validateSearch: (search: Record<string, unknown>): { archived?: boolean } => search["archived"] === true ? { archived: true } : {},
  head: () => pageHead("Missões sustentáveis | EcoLevel", "Escolha missões oficiais ou crie hábitos pessoais para ganhar XP e evoluir sua vila."),
  loader: ({ context, location }) => context.queryClient.ensureQueryData(missionsQuery((location.search as { archived?: boolean }).archived ?? false)),
  component: Missions,
});

function Missions() {
  const { archived } = Route.useSearch();
  const { data: missions } = useSuspenseQuery(missionsQuery(archived));
  const [category, setCategory] = useState("Todas");
  const categories = ["Todas", ...new Set(missions.map((mission) => mission.userId ? "Pessoais" : mission.category))];
  const filtered = missions.filter((mission) => category === "Todas" || (category === "Pessoais" ? mission.userId : !mission.userId && mission.category === category));
  return (
    <div>
      <div className="page-heading"><div><p className="tag tag-light">CATÁLOGO DE ATITUDES</p><h1>{archived ? "Missões arquivadas" : "Escolha sua próxima missão"}</h1><p>{archived ? "Consulte ou restaure seus hábitos pessoais." : "Uma pequena ação hoje, uma vila mais verde amanhã."}</p></div>{!archived ? <Link to="/mission-form" className="btn btn-primary"><PixelIcon name="plus" />Nova missão</Link> : null}</div>
      <div className="category-scroll" aria-label="Filtrar por categoria">{categories.map((item) => <button key={item} className={category === item ? "category-chip active" : "category-chip"} type="button" onClick={() => setCategory(item)}>{item}</button>)}</div>
      {filtered.length ? <div className="grid-cards">{filtered.map((mission) => <MissionCard key={mission.id} mission={mission} />)}</div> : <div className="panel empty-state"><PixelIcon name="leaf" /><h2>Nada por aqui ainda</h2><p>{archived ? "Você não tem missões pessoais arquivadas." : "Experimente outra categoria ou crie uma missão pessoal."}</p></div>}
      <p className="back-row"><Link to="/missions" search={{ archived: !archived }} className="text-link">{archived ? "← Voltar às missões" : "Ver missões pessoais arquivadas →"}</Link></p>
    </div>
  );
}
