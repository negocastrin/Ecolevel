import { queryOptions } from "@tanstack/react-query";
import { getDashboard, getGroup, getGroupMission, getGroups, getMission, getMissions, getVillage } from "./ecolevel.functions";

export const dashboardQuery = () => queryOptions({ queryKey: ["dashboard"], queryFn: () => getDashboard() });
export const missionsQuery = (archived = false) => queryOptions({ queryKey: ["missions", archived], queryFn: () => getMissions({ data: { archived } }) });
export const missionQuery = (id: string) => queryOptions({ queryKey: ["mission", id], queryFn: () => getMission({ data: { id } }) });
export const groupsQuery = () => queryOptions({ queryKey: ["groups"], queryFn: () => getGroups() });
export const groupQuery = (id: string) => queryOptions({ queryKey: ["group", id], queryFn: () => getGroup({ data: { id } }) });
export const groupMissionQuery = (id: string) => queryOptions({ queryKey: ["group-mission", id], queryFn: () => getGroupMission({ data: { id } }) });
export const villageQuery = () => queryOptions({ queryKey: ["village"], queryFn: () => getVillage() });
