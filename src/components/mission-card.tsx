import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { completeMission } from "@/lib/ecolevel.functions";
import type { Mission } from "@/lib/ecolevel.types";
import { useXpCelebration } from "./xp-celebration";
import { PixelIcon } from "./pixel-icon";

export function CompleteMissionButton({ id, done, disabled = false }: { id: string; done: boolean; disabled?: boolean }) {
  const runComplete = useServerFn(completeMission);
  const queryClient = useQueryClient();
  const celebrate = useXpCelebration();
  const [loading, setLoading] = useState(false);
  if (done) return <button className="btn btn-sm" type="button" disabled><PixelIcon name="check" />Concluída hoje</button>;
  const complete = async () => {
    setLoading(true);
    try {
      const result = await runComplete({ data: { id } });
      celebrate(result, result.xp - result.gained);
      toast.success(`Missão registrada! +${result.gained} XP`);
      await queryClient.invalidateQueries();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível registrar a conclusão.");
    } finally {
      setLoading(false);
    }
  };
  return <button className="btn btn-sm btn-primary" type="button" disabled={loading || disabled} onClick={complete}><PixelIcon name="check" />{loading ? "Salvando…" : "Registrar conclusão"}</button>;
}

export function MissionCard({ mission }: { mission: Mission }) {
  return (
    <article className={mission.doneToday ? "panel mission-card panel-success" : "panel mission-card"}>
      <div className="panel-header">
        <span className={mission.userId ? "tag tag-light" : "tag"}>{mission.userId ? "Pessoal" : mission.category}</span>
        <span className="xp-text">+{mission.xp} XP</span>
      </div>
      <h2>{mission.title}</h2>
      <p>{mission.description}</p>
      <div className="mission-actions">
        <Link className="btn btn-sm btn-secondary" to="/missions/$missionId" params={{ missionId: mission.id }}>Ver detalhes</Link>
        {!mission.archived ? <CompleteMissionButton id={mission.id} done={mission.doneToday} /> : null}
      </div>
    </article>
  );
}
