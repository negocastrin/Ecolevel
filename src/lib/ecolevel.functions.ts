import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getLevelInfo, PERSONAL_MISSION_XP } from "./game";
import type {
  CompletionResult,
  DashboardData,
  GroupDetail,
  GroupMissionDetail,
  GroupSummary,
  Mission,
} from "./ecolevel.types";

const idSchema = z.string().uuid();
const missionInput = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(80),
  description: z.string().trim().min(5).max(500),
  guidance: z.string().trim().max(500),
});

function today() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

function dataOrThrow<T>(data: T | null, error: { message: string } | null, fallback: string): T {
  if (error || data === null) throw new Error(fallback);
  return data;
}

const SAFE_MESSAGES = [
  "Você já concluiu esta missão hoje. Volte amanhã!",
  "Limite de 3 missões pessoais com XP por dia atingido.",
  "Você já registrou este desafio.",
  "Código de grupo não encontrado.",
  "Missão não encontrada ou arquivada.",
  "Desafio não encontrado.",
];

function rpcError(error: { message: string } | null, fallback: string): never {
  const safe = SAFE_MESSAGES.find((message) => error?.message.includes(message));
  throw new Error(safe ?? fallback);
}

function completionResult(data: unknown): CompletionResult {
  if (typeof data !== "object" || data === null) throw new Error("Resposta de conclusão inválida.");
  const value = data as Record<string, unknown>;
  if (typeof value["xp"] !== "number" || typeof value["gained"] !== "number") {
    throw new Error("Resposta de conclusão inválida.");
  }
  return { xp: value["xp"], gained: value["gained"] };
}

function mapMission(row: {
  id: string;
  user_id: string | null;
  category: string;
  title: string;
  description: string;
  guidance: string | null;
  xp: number;
  archived: boolean;
}, done: Set<string>): Mission {
  return {
    id: row.id,
    userId: row.user_id,
    category: row.category,
    title: row.title,
    description: row.description,
    guidance: row.guidance,
    xp: row.xp,
    archived: row.archived,
    doneToday: done.has(row.id),
  };
}

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<DashboardData> => {
    const { supabase, userId, claims } = context;
    const day = today();
    const [profileResult, recentResult, missionsResult, completedResult, totalResult, todayResult, groupsResult] = await Promise.all([
      supabase.from("profiles").select("id,name,xp").eq("id", userId).single(),
      supabase.from("mission_completions").select("id,completed_on,xp_awarded,missions(title)").eq("user_id", userId).order("created_at", { ascending: false }).limit(5),
      supabase.from("missions").select("id,user_id,category,title,description,guidance,xp,archived").is("user_id", null).eq("archived", false).order("created_at").limit(15),
      supabase.from("mission_completions").select("mission_id").eq("user_id", userId).eq("completed_on", day).limit(100),
      supabase.from("mission_completions").select("id", { count: "exact", head: true }).eq("user_id", userId),
      supabase.from("mission_completions").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("completed_on", day),
      supabase.from("group_members").select("group_id", { count: "exact", head: true }).eq("user_id", userId),
    ]);
    const profile = dataOrThrow(profileResult.data, profileResult.error, "Não foi possível carregar seu perfil.");
    const recent = dataOrThrow(recentResult.data, recentResult.error, "Não foi possível carregar as atividades.");
    const missions = dataOrThrow(missionsResult.data, missionsResult.error, "Não foi possível carregar as missões.");
    const completed = dataOrThrow(completedResult.data, completedResult.error, "Não foi possível carregar o progresso de hoje.");
    const done = new Set(completed.map((row) => row.mission_id));
    return {
      user: {
        id: profile.id,
        name: profile.name,
        email: typeof claims["email"] === "string" ? claims["email"] : "",
      },
      level: getLevelInfo(profile.xp),
      recent: recent.map((row) => ({
        id: row.id,
        title: row.missions?.title ?? "Missão concluída",
        xp: row.xp_awarded,
        completedOn: row.completed_on,
      })),
      available: missions.filter((mission) => !done.has(mission.id)).slice(0, 4).map((mission) => mapMission(mission, done)),
      summary: { total: totalResult.count ?? 0, today: todayResult.count ?? 0, groups: groupsResult.count ?? 0 },
    };
  });

export const getMissions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ archived: z.boolean() }))
  .handler(async ({ data, context }): Promise<Mission[]> => {
    const [missionsResult, completedResult] = await Promise.all([
      context.supabase.from("missions").select("id,user_id,category,title,description,guidance,xp,archived").order("category").order("created_at").limit(200),
      context.supabase.from("mission_completions").select("mission_id").eq("user_id", context.userId).eq("completed_on", today()).limit(100),
    ]);
    const missions = dataOrThrow(missionsResult.data, missionsResult.error, "Não foi possível carregar as missões.");
    const completed = dataOrThrow(completedResult.data, completedResult.error, "Não foi possível carregar o status das missões.");
    const done = new Set(completed.map((row) => row.mission_id));
    return missions
      .filter((mission) => data.archived ? mission.user_id === context.userId && mission.archived : mission.user_id === null || !mission.archived)
      .map((mission) => mapMission(mission, done));
  });

export const getMission = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: idSchema }))
  .handler(async ({ data, context }): Promise<Mission> => {
    const [missionResult, completedResult, countResult] = await Promise.all([
      context.supabase.from("missions").select("id,user_id,category,title,description,guidance,xp,archived").eq("id", data.id).single(),
      context.supabase.from("mission_completions").select("mission_id").eq("user_id", context.userId).eq("mission_id", data.id).eq("completed_on", today()).limit(1),
      context.supabase.from("mission_completions").select("id", { count: "exact", head: true }).eq("user_id", context.userId).eq("mission_id", data.id),
    ]);
    const mission = dataOrThrow(missionResult.data, missionResult.error, "Missão não encontrada.");
    return { ...mapMission(mission, new Set((completedResult.data ?? []).map((row) => row.mission_id))), times: countResult.count ?? 0 };
  });

export const saveMission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(missionInput)
  .handler(async ({ data, context }) => {
    const values = {
      title: data.title,
      description: data.description,
      guidance: data.guidance || null,
    };
    if (data.id) {
      const { data: updated, error } = await context.supabase.from("missions").update(values).eq("id", data.id).eq("user_id", context.userId).select("id").limit(1);
      if (error || !updated.length) throw new Error("Você só pode editar suas missões pessoais.");
      return { id: data.id };
    }
    const { data: inserted, error } = await context.supabase.from("missions").insert({
      ...values,
      user_id: context.userId,
      category: "Pessoal",
      xp: PERSONAL_MISSION_XP,
    }).select("id").single();
    if (error || !inserted) throw new Error("Não foi possível salvar a missão.");
    return { id: inserted.id };
  });

export const archiveMission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: idSchema, archived: z.boolean() }))
  .handler(async ({ data, context }) => {
    const { data: updated, error } = await context.supabase.from("missions").update({ archived: data.archived }).eq("id", data.id).eq("user_id", context.userId).select("id").limit(1);
    if (error || !updated.length) throw new Error("Não foi possível alterar a missão pessoal.");
    return { ok: true };
  });

export const completeMission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: idSchema }))
  .handler(async ({ data, context }): Promise<CompletionResult> => {
    const result = await context.supabase.rpc("complete_mission", { _mission_id: data.id });
    if (result.error) rpcError(result.error, "Não foi possível registrar a conclusão.");
    return completionResult(result.data);
  });

export const getGroups = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<GroupSummary[]> => {
    const { data, error } = await context.supabase.from("group_members")
      .select("role,group:eco_groups!inner(id,name,description,code,members:group_members(count),missions:group_missions(count))")
      .eq("user_id", context.userId).order("joined_at", { ascending: false }).limit(100);
    const rows = dataOrThrow(data, error, "Não foi possível carregar seus grupos.") as unknown as {
      role: string;
      group: { id: string; name: string; description: string | null; code: string; members: { count: number }[]; missions: { count: number }[] };
    }[];
    return rows.map((row) => ({
      id: row.group.id,
      name: row.group.name,
      description: row.group.description,
      code: row.group.code,
      role: row.role,
      members: row.group.members[0]?.count ?? 0,
      missions: row.group.missions[0]?.count ?? 0,
    }));
  });

export const createGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ name: z.string().trim().min(3).max(50), description: z.string().trim().max(200) }))
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc("create_eco_group", { _name: data.name, _description: data.description });
    if (error || !id) {
      console.error("EcoLevel create group failed", error);
      rpcError(error, "Não foi possível criar o grupo.");
    }
    return { id };
  });

export const joinGroup = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ code: z.string().trim().length(6) }))
  .handler(async ({ data, context }) => {
    const { data: id, error } = await context.supabase.rpc("join_eco_group", { _code: data.code.toUpperCase() });
    if (error || !id) rpcError(error, "Não foi possível entrar no grupo.");
    return { id };
  });

export const getGroup = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: idSchema }))
  .handler(async ({ data, context }): Promise<GroupDetail> => {
    const { supabase, userId } = context;
    const [groupResult, membershipResult, membersResult, missionsResult] = await Promise.all([
      supabase.from("eco_groups").select("id,name,description,code").eq("id", data.id).single(),
      supabase.from("group_members").select("role").eq("group_id", data.id).eq("user_id", userId).single(),
      supabase.from("group_members").select("role,user_id,profiles(id,name)").eq("group_id", data.id).order("joined_at").limit(200),
      supabase.from("group_missions").select("id,group_id,title,description,xp").eq("group_id", data.id).order("created_at", { ascending: false }).limit(100),
    ]);
    const group = dataOrThrow(groupResult.data, groupResult.error, "Grupo não encontrado ou você não participa dele.");
    const membership = dataOrThrow(membershipResult.data, membershipResult.error, "Você não participa deste grupo.");
    const memberRows = dataOrThrow(membersResult.data, membersResult.error, "Não foi possível carregar os participantes.");
    const missionRows = dataOrThrow(missionsResult.data, missionsResult.error, "Não foi possível carregar os desafios.");
    const missionIds = missionRows.map((mission) => mission.id);
    const completionsResult = missionIds.length
      ? await supabase.from("group_completions").select("group_mission_id,user_id").in("group_mission_id", missionIds).limit(5000)
      : { data: [], error: null };
    const completions = dataOrThrow(completionsResult.data, completionsResult.error, "Não foi possível carregar o progresso coletivo.");
    const missions = missionRows.map((mission) => ({
      id: mission.id,
      groupId: mission.group_id,
      title: mission.title,
      description: mission.description,
      xp: mission.xp,
      done: completions.filter((row) => row.group_mission_id === mission.id).length,
      mine: completions.some((row) => row.group_mission_id === mission.id && row.user_id === userId),
    }));
    const members = memberRows.map((member) => ({
      id: member.user_id,
      name: member.profiles?.name ?? "Participante",
      role: member.role,
      done: completions.filter((row) => row.user_id === member.user_id).length,
    }));
    const total = members.length * missions.length;
    const done = missions.reduce((sum, mission) => sum + mission.done, 0);
    return {
      group: { ...group, role: membership.role },
      members,
      missions,
      progress: total ? Math.round(done / total * 100) : 0,
    };
  });

export const createGroupMission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ groupId: idSchema, title: z.string().trim().min(3).max(80), description: z.string().trim().min(5).max(500), xp: z.number().int().min(10).max(50) }))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("group_missions").insert({ group_id: data.groupId, title: data.title, description: data.description, xp: data.xp });
    if (error) throw new Error("Apenas o responsável pelo grupo pode criar desafios.");
    return { ok: true };
  });

export const getGroupMission = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: idSchema }))
  .handler(async ({ data, context }): Promise<GroupMissionDetail> => {
    const { supabase, userId } = context;
    const { data: mission, error } = await supabase.from("group_missions").select("id,group_id,title,description,xp").eq("id", data.id).single();
    if (error || !mission) throw new Error("Desafio não encontrado.");
    const [groupResult, membersResult, completionsResult] = await Promise.all([
      supabase.from("eco_groups").select("name").eq("id", mission.group_id).single(),
      supabase.from("group_members").select("user_id,profiles(id,name)").eq("group_id", mission.group_id).order("joined_at").limit(200),
      supabase.from("group_completions").select("user_id").eq("group_mission_id", mission.id).limit(200),
    ]);
    const group = dataOrThrow(groupResult.data, groupResult.error, "Grupo não encontrado.");
    const members = dataOrThrow(membersResult.data, membersResult.error, "Não foi possível carregar os participantes.");
    const completions = dataOrThrow(completionsResult.data, completionsResult.error, "Não foi possível carregar o progresso.");
    const doneIds = new Set(completions.map((row) => row.user_id));
    return {
      mission: { ...mission, groupId: mission.group_id, groupName: group.name, done: completions.length, mine: doneIds.has(userId) },
      people: members.map((member) => ({ id: member.user_id, name: member.profiles?.name ?? "Participante", done: doneIds.has(member.user_id) })),
    };
  });

export const completeGroupMission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: idSchema }))
  .handler(async ({ data, context }): Promise<CompletionResult> => {
    const result = await context.supabase.rpc("complete_group_mission", { _mission_id: data.id });
    if (result.error) rpcError(result.error, "Não foi possível registrar sua conclusão.");
    return completionResult(result.data);
  });

export const getVillage = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("profiles").select("xp").eq("id", context.userId).single();
    const profile = dataOrThrow(data, error, "Não foi possível carregar sua vila.");
    return { level: getLevelInfo(profile.xp) };
  });
