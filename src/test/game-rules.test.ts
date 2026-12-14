import { describe, expect, it } from "vitest";
import { getLevelInfo, PERSONAL_DAILY_LIMIT, PERSONAL_MISSION_XP, STAGE_THREE_XP, STAGE_TWO_XP, XP_PER_LEVEL } from "@/lib/game";

describe("EcoLevel game rules", () => {
  it("starts a new profile at level 1 and village stage 1", () => {
    expect(getLevelInfo(0)).toMatchObject({ level: 1, stage: 1, into: 0, need: 100, nextStageXp: 200 });
  });

  it("uses exactly 100 XP per level", () => {
    expect(XP_PER_LEVEL).toBe(100);
    expect(getLevelInfo(199)).toMatchObject({ level: 2, into: 99 });
    expect(getLevelInfo(200)).toMatchObject({ level: 3, into: 0 });
  });

  it("unlocks village stage 2 at exactly 200 XP", () => {
    expect(STAGE_TWO_XP).toBe(200);
    expect(getLevelInfo(199).stage).toBe(1);
    expect(getLevelInfo(200).stage).toBe(2);
  });

  it("unlocks village stage 3 at exactly 600 XP", () => {
    expect(STAGE_THREE_XP).toBe(600);
    expect(getLevelInfo(599)).toMatchObject({ stage: 2, nextStageXp: 600 });
    expect(getLevelInfo(600)).toMatchObject({ stage: 3, nextStageXp: null });
  });

  it("keeps personal missions at 5 XP with a daily limit of 3", () => {
    expect(PERSONAL_MISSION_XP).toBe(5);
    expect(PERSONAL_DAILY_LIMIT).toBe(3);
  });
});
