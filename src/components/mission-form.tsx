import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { saveMission } from "@/lib/ecolevel.functions";
import type { Mission } from "@/lib/ecolevel.types";
import { PERSONAL_DAILY_LIMIT, PERSONAL_MISSION_XP } from "@/lib/game";

export function MissionForm({ mission }: { mission?: Mission }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const save = useServerFn(saveMission);
  const [title, setTitle] = useState(mission?.title ?? "");
  const [description, setDescription] = useState(mission?.description ?? "");
  const [guidance, setGuidance] = useState(mission?.guidance ?? "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (title.trim().length < 3) return setError("O título precisa de pelo menos 3 caracteres.");
    if (description.trim().length < 5) return setError("Descreva a missão com pelo menos 5 caracteres.");
    setLoading(true);
    try {
      const input = { title, description, guidance, ...(mission ? { id: mission.id } : {}) };
      const result = await save({ data: input });
      await queryClient.invalidateQueries();
      toast.success(mission ? "Missão atualizada!" : "Missão pessoal criada!");
      await navigate({ to: "/missions/$missionId", params: { missionId: result.id } });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Não foi possível salvar a missão.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="panel" onSubmit={submit} noValidate>
      <div className="page-heading"><div><h1>{mission ? "Editar missão" : "Nova missão pessoal"}</h1><p>Crie um hábito que faça sentido para a sua rotina.</p></div><Link to="/missions" className="text-link">Cancelar</Link></div>
      <label className="form-label">Título<input className="form-input" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} required /></label>
      <label className="form-label">Descrição<textarea className="form-input" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={500} required /></label>
      <label className="form-label">Orientações (opcional)<textarea className="form-input" value={guidance} onChange={(event) => setGuidance(event.target.value)} maxLength={500} /></label>
      <p className="form-error" role="alert">{error}</p>
      <button className="btn btn-primary" type="submit" disabled={loading}>{loading ? "Salvando…" : "Salvar missão"}</button>
      <p className="form-note">Missões pessoais valem {PERSONAL_MISSION_XP} XP, com limite de {PERSONAL_DAILY_LIMIT} conclusões com XP por dia.</p>
    </form>
  );
}
