import type { LevelInfo } from "./game";

export interface Mission {
  id: string;
  userId: string | null;
  category: string;
  title: string;
  description: string;
  guidance: string | null;
  xp: number;
  archived: boolean;
  doneToday: boolean;
  times?: number;
}

export interface DashboardData {
  user: { id: string; name: string; email: string };
  level: LevelInfo;
  recent: { id: string; title: string; xp: number; completedOn: string }[];
  available: Mission[];
  summary: { total: number; today: number; groups: number };
}

export interface GroupSummary {
  id: string;
  name: string;
  description: string | null;
  code: string;
  role: string;
  members: number;
  missions: number;
}

export interface GroupMember {
  id: string;
  name: string;
  role: string;
  done: number;
}

export interface GroupMission {
  id: string;
  groupId: string;
  title: string;
  description: string;
  xp: number;
  done: number;
  mine: boolean;
}

export interface GroupDetail {
  group: { id: string; name: string; description: string | null; code: string; role: string };
  members: GroupMember[];
  missions: GroupMission[];
  progress: number;
}

export interface GroupMissionDetail {
  mission: GroupMission & { groupName: string };
  people: { id: string; name: string; done: boolean }[];
}

export interface CompletionResult {
  xp: number;
  gained: number;
}
