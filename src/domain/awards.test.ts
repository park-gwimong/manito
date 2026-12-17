import { expect, test } from "vitest";
import { decideAwards, type AwardStats } from "./awards";

const person = (id: string, over: Partial<AwardStats> = {}): AwardStats => ({
  id,
  hits: 0,
  hitDays: 0,
  others: 0,
  otherDays: 0,
  lastNewTargetAt: null,
  lastHitAt: null,
  misses: 0,
  lastMissAt: null,
  guessedRight: false,
  missionsDelivered: 0,
  missionsDone: 0,
  lastMissionAt: null,
  ...over,
});

test("해당자가 없는 부문은 수상자가 없다", () => {
  expect(decideAwards([person("a"), person("b")])).toEqual({ nunchi: null, everyone: null, mission: null });
});

test("수가 가장 많은 한 명이 받는다", () => {
  const result = decideAwards([
    person("a", { hits: 1, lastHitAt: 1 }),
    person("b", { hits: 3, lastHitAt: 9 }),
    person("c", { others: 2, lastNewTargetAt: 5 }),
  ]);
  expect(result).toEqual({ nunchi: "b", everyone: "c", mission: null });
});

test("눈치왕 동점: 추측 정답, 그다음 적중한 날짜 수. 아님 판정은 불이익이 없다", () => {
  expect(
    decideAwards([person("a", { hits: 2, hitDays: 1, lastHitAt: 1 }), person("b", { hits: 2, hitDays: 2, misses: 3, lastHitAt: 9 })])
      .nunchi,
  ).toBe("b");
  expect(
    decideAwards([person("a", { hits: 2, hitDays: 2, lastHitAt: 1 }), person("b", { hits: 2, hitDays: 1, lastHitAt: 9, guessedRight: true })]).nunchi,
  ).toBe("b");
});

test("모두의 마니또 동점: 활동일 수 → 아직 수상하지 않은 사람 → 먼저 달성", () => {
  const a = person("a", { others: 2, otherDays: 1, lastNewTargetAt: 1 });
  const b = person("b", { others: 2, otherDays: 2, lastNewTargetAt: 2 });
  expect(decideAwards([a, b]).everyone).toBe("b");
  expect(decideAwards([{ ...a, otherDays: 2 }, b]).everyone).toBe("a");
  expect(decideAwards([{ ...a, otherDays: 2, hits: 1 }, b]).everyone).toBe("b");
});

test("이전 규칙으로 마감된 모임은 기존 적중률과 시상을 유지한다", () => {
  const a = person("a", { hits: 2, misses: 2, guessedRight: true });
  const b = person("b", { hits: 2, misses: 0 });
  expect(decideAwards([a, b], 1)).toEqual({ nunchi: "b", heotdari: "a", mission: null });
});

test("미션왕 동점: 받은 미션 중 완료한 비율이 높은 사람", () => {
  const result = decideAwards([
    person("a", { missionsDone: 3, missionsDelivered: 5, lastMissionAt: 1 }),
    person("b", { missionsDone: 3, missionsDelivered: 3, lastMissionAt: 9 }),
  ]);
  expect(result.mission).toBe("b");
});

test("그래도 같으면 아직 상을 받지 않은 사람이 받는다", () => {
  // a와 b는 미션이 완전히 같다. a는 이미 눈치왕이라 미션왕은 b에게 간다.
  const result = decideAwards([
    person("a", { hits: 1, lastHitAt: 1, missionsDone: 3, missionsDelivered: 3, lastMissionAt: 1 }),
    person("b", { missionsDone: 3, missionsDelivered: 3, lastMissionAt: 9 }),
  ]);
  expect(result).toEqual({ nunchi: "a", everyone: null, mission: "b" });
});

test("혼자 가장 많으면 이미 상을 받았어도 또 받는다", () => {
  const result = decideAwards([
    person("a", { hits: 1, lastHitAt: 1, missionsDone: 4, missionsDelivered: 4, lastMissionAt: 1 }),
    person("b", { missionsDone: 3, missionsDelivered: 3, lastMissionAt: 9 }),
  ]);
  expect(result).toEqual({ nunchi: "a", everyone: null, mission: "a" });
});

test("끝까지 같으면 그 수에 먼저 도달한 사람, 그것도 같으면 먼저 참가한 사람", () => {
  const same = { missionsDone: 3, missionsDelivered: 3 };
  expect(decideAwards([person("a", { ...same, lastMissionAt: 9 }), person("b", { ...same, lastMissionAt: 2 })]).mission).toBe("b");
  expect(decideAwards([person("a", { ...same, lastMissionAt: 5 }), person("b", { ...same, lastMissionAt: 5 })]).mission).toBe("a");
});
