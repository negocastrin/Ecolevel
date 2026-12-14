export const XP_PER_LEVEL = 100;
export const STAGE_TWO_XP = 200;
export const STAGE_THREE_XP = 600;
export const PERSONAL_MISSION_XP = 5;
export const PERSONAL_DAILY_LIMIT = 3;

export type VillageStage = 1 | 2 | 3;

export interface LevelInfo {
  xp: number;
  level: number;
  into: number;
  need: number;
  percentage: number;
  stage: VillageStage;
  nextStageXp: number | null;
}

export function getLevelInfo(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  const stage: VillageStage = safeXp >= STAGE_THREE_XP ? 3 : safeXp >= STAGE_TWO_XP ? 2 : 1;
  const into = safeXp % XP_PER_LEVEL;
  return {
    xp: safeXp,
    level: Math.floor(safeXp / XP_PER_LEVEL) + 1,
    into,
    need: XP_PER_LEVEL,
    percentage: into,
    stage,
    nextStageXp: stage === 1 ? STAGE_TWO_XP : stage === 2 ? STAGE_THREE_XP : null,
  };
}

export const STAGE_NAMES = ["Início", "Desenvolvimento", "Evolução"] as const;

export function shortId(id: string) {
  return id.replaceAll("-", "").slice(0, 4).toUpperCase();
}
