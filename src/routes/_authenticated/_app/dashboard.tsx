import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { dashboardQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";
import { shortId, STAGE_NAMES } from "@/lib/game";
import { PixelIcon } from "@/components/pixel-icon";
import { ProgressBar } from "@/components/progress-bar";
import { VillageCanvas } from "@/components/village-canvas";

export const Route = createFileRoute("/_authenticated/_app/dashboard")({
  head: () => pageHead("Meu painel | EcoLevel", "Acompanhe seu nível, XP, missões recentes e a evolução da sua comunidade sustentável."),
  loader: ({ context }) => context.queryClient.ensureQueryData(dashboardQuery()),
  component: Dashboard,
});

function Dashboard() {
  const { data } = useSuspenseQuery(dashboardQuery());
  const { user, level, recent, available, summary } = data;
  const firstName = user.name.split(" ")[0] ?? user.name;
  return (
    <div className="content-stack">
      <section className="panel level-hero">
        <div className="level-hero-head">
          <div><p className="tag tag-light">SUA JORNADA CONTINUA</p><h1>Olá, {firstName}!</h1><p className="muted">{user.email} · ID {shortId(user.id)}</p></div>
          <span className="level-number">NÍVEL {level.level}</span>
        </div>
        <div className="progress-meta"><span className="xp-text">{level.xp} XP</span><span className="tiny">{level.into}/{level.need} para o nível {level.level + 1}</span></div>
        <ProgressBar value={level.percentage} label="Progresso para o próximo nível" />
        <p className="tiny">{level.nextStageXp ? `Próxima etapa da vila aos ${level.nextStageXp} XP.` : "Sua vila chegou à etapa final!"} O XP é simbólico e não mede impacto ambiental real.</p>
      </section>
      <div className="stats-grid">
        <div className="stat-card"><PixelIcon name="check" /><strong>{summary.total}</strong><span>missões concluídas</span></div>
        <div className="stat-card"><PixelIcon name="leaf" /><strong>{summary.today}</strong><span>atitudes hoje</span></div>
        <div className="stat-card"><PixelIcon name="people" /><strong>{summary.groups}</strong><span>grupos</span></div>
      </div>
      <div className="dashboard-grid">
        <div className="content-stack">
          <section className="panel">
            <div className="panel-header"><h2>Missões para hoje</h2><Link to="/missions" className="text-link">Ver catálogo →</Link></div>
            {available.length ? available.map((mission) => <Link className="list-row" key={mission.id} to="/missions/$missionId" params={{ missionId: mission.id }}><span><span className="tag tag-light">{mission.category}</span><br /><strong>{mission.title}</strong></span><span className="xp-text">+{mission.xp} XP</span></Link>) : <div className="empty-state"><PixelIcon name="check" /><p>Tudo feito por hoje! Volte amanhã para novas atitudes.</p></div>}
          </section>
          <section className="panel">
            <h2>Atividades recentes</h2>
            {recent.length ? recent.map((item) => <div className="list-row" key={item.id}><span><PixelIcon name="check" /> {item.title}</span><span className="xp-text">+{item.xp} XP</span></div>) : <div className="empty-state"><PixelIcon name="leaf" /><p>Sua primeira missão concluída aparecerá aqui.</p><Link to="/missions" className="btn btn-sm">Começar agora</Link></div>}
          </section>
        </div>
        <div className="dashboard-side">
          <section className="panel">
            <div className="panel-header"><h2>Sua vila</h2><span className="xp-text">ETAPA {level.stage}/3</span></div>
            <Link to="/village" className="village-frame block" aria-label="Abrir sua vila virtual"><VillageCanvas stage={level.stage} /></Link>
            <h3>{STAGE_NAMES[level.stage - 1]}</h3><p className="tiny">Cada missão ajuda esta pequena comunidade a florescer.</p>
            <Link to="/village" className="btn btn-primary"><PixelIcon name="house" />Explorar a vila</Link>
          </section>
          <Link to="/groups" className="panel shortcut-card"><span className="shortcut-icon"><PixelIcon name="people" /></span><span><h2>Melhor juntos</h2><p>Entre em um grupo e complete desafios coletivos.</p></span></Link>
        </div>
      </div>
    </div>
  );
}
