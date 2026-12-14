import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { villageQuery } from "@/lib/queries";
import { pageHead } from "@/lib/head";
import { STAGE_NAMES, type VillageStage } from "@/lib/game";
import { VillageCanvas } from "@/components/village-canvas";
import { PixelIcon } from "@/components/pixel-icon";
import { ProgressBar } from "@/components/progress-bar";

export const Route = createFileRoute("/_authenticated/_app/village")({
  head: () => pageHead("Minha vila virtual | EcoLevel", "Veja sua comunidade pixel art evoluir em três etapas conforme você conclui missões."),
  loader: ({ context }) => context.queryClient.ensureQueryData(villageQuery()),
  component: Village,
});

function Village() {
  const { data } = useSuspenseQuery(villageQuery());
  const { level } = data;
  const [selected, setSelected] = useState<VillageStage>(level.stage);
  useEffect(() => setSelected(level.stage), [level.stage]);
  const select = (stage: VillageStage) => {
    setSelected(stage);
    if (stage > level.stage) toast.info("Esta é uma prévia da sua vila futura. Continue concluindo missões para desbloqueá-la!");
  };
  const villageProgress = level.nextStageXp ? Math.min(100, level.xp / level.nextStageXp * 100) : 100;
  return (
    <div>
      <p className="back-row"><Link to="/dashboard" className="text-link">← Voltar ao painel</Link></p>
      <div className="page-heading"><div><p className="tag tag-light">SUA COMUNIDADE</p><h1>Vila {STAGE_NAMES[level.stage - 1]}</h1><p>O reflexo virtual de cada pequena atitude.</p></div><div><span className="level-number">NÍVEL {level.level}</span> <span className="xp-text">{level.xp} XP</span></div></div>
      <div className="village-frame"><VillageCanvas stage={selected} /></div>
      <div className="stage-selector" aria-label="Etapas da vila">{([1, 2, 3] as VillageStage[]).map((stage) => <button key={stage} type="button" className={`${selected === stage ? "stage-button active" : "stage-button"} ${stage > level.stage ? "locked" : ""}`} onClick={() => select(stage)}>{stage > level.stage ? <PixelIcon name="lock" /> : null}{stage}. {STAGE_NAMES[stage - 1]}</button>)}</div>
      <section className="panel"><div className="panel-header"><h2>{level.nextStageXp ? `Faltam ${level.nextStageXp - level.xp} XP para a próxima etapa` : "Sua comunidade floresceu!"}</h2><PixelIcon name={level.stage === 3 ? "star" : "house"} /></div><ProgressBar value={villageProgress} label="Progresso da vila" /><p className="form-note">{level.stage === 1 ? "Casas e árvores inauguram sua jornada. Aos 200 XP, novos jardins e plantações chegam à vila." : level.stage === 2 ? "Sua comunidade está crescendo. Aos 600 XP, energia limpa, moinho e uma lagoa completam a transformação." : "Você alcançou a etapa Evolução. Continue cultivando bons hábitos e ajudando outros grupos!"}</p><Link to="/missions" className="btn btn-primary"><PixelIcon name="leaf" />Concluir uma missão</Link></section>
    </div>
  );
}
