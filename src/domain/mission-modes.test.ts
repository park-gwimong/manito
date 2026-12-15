import { beforeAll, expect, test } from "vitest";
import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { createTestDb } from "@/db/test-db";
import { events, missionDeliveries, notifications, type Participant } from "@/db/schema";
import { createEvent, setAllowLateMissions, updateEventSettings } from "./events";
import { advanceEvent, changeEndsAt, closeNow, startNow } from "./lifecycle";
import type { MissionMode } from "./mission-plan";
import { chooseMission, completeMission, deleteTemplate, listTemplates } from "./missions";
import { joinEvent } from "./participants";
import { getDuty, getDutyBadge } from "./views";

const kst = (s: string) => new Date(`${s}:00+09:00`);
const now = kst("2026-11-30T12:00");
const startsAt = kst("2026-12-01T09:00");
const endsAt = kst("2026-12-08T09:00");

let db: Db;
beforeAll(async () => {
  db = await createTestDb();
});

async function setup(missionMode: MissionMode, missionHour = 9) {
  const { event, organizer } = await createEvent(
    db,
    { name: "테스트", startsAt, endsAt, missionCount: 0, missionMode, missionHour, organizerName: "개설자", organizerPin: "0000" },
    now,
  );
  const members: Participant[] = [organizer];
  for (let i = 1; i < 4; i++) members.push(await joinEvent(db, event.id, { name: `참가자${i}`, pin: "1234" }, now));
  return { event, organizer, members };
}
const load = async (id: string) => (await db.select().from(events).where(eq(events.id, id)))[0];
const mine = async (eventId: string, participantId: string) =>
  (await db.select().from(missionDeliveries).where(eq(missionDeliveries.eventId, eventId)))
    .filter((d) => d.participantId === participantId)
    .sort((a, b) => a.slotIndex - b.slotIndex);

test("매일 방식: 개수는 일정에서 정해지고, 매일 정한 시각에 하나씩 도착한다", async () => {
  const { event, members } = await setup("daily", 8);
  expect(event.missionMode).toBe("daily");
  expect(event.missionHour).toBe(8);
  expect(event.missionCount).toBe(7); // 12/1 시작 + 12/2~12/7 08:00 (12/8 08:00은 종료 1시간 전이라 빠진다)

  await advanceEvent(db, event.id, kst("2026-12-01T09:01"));
  expect(await mine(event.id, members[1].id)).toHaveLength(1);

  // 다음 날 도착 시각 전에는 그대로, 지나면 하나 더
  await advanceEvent(db, event.id, kst("2026-12-02T07:59"));
  expect(await mine(event.id, members[1].id)).toHaveLength(1);
  await advanceEvent(db, event.id, kst("2026-12-02T08:00"));
  const got = await mine(event.id, members[1].id);
  expect(got).toHaveLength(2);
  expect(got[1].deliveredAt).toEqual(kst("2026-12-02T08:00"));
  // 날마다 안 세 개가 오고, 이틀 동안 본 여섯 개는 서로 다르다.
  expect(got.map((d) => d.body)).toEqual([null, null]);
  expect(got.map((d) => d.options?.length)).toEqual([3, 3]);
  expect(new Set(got.flatMap((d) => d.options)).size).toBe(6);
});

test("매일 방식: 받은 안 중 하나를 골라야 완료할 수 있고, 완료 전에는 바꿀 수 있다", async () => {
  const { event, members } = await setup("daily");
  const at = kst("2026-12-01T10:00");
  await advanceEvent(db, event.id, at);
  const me = members[1].id;
  const [delivery] = await mine(event.id, me);
  const [first, second] = delivery.options!;

  await expect(completeMission(db, me, delivery.id, at)).rejects.toMatchObject({ code: "NOT_CHOSEN" });
  await expect(chooseMission(db, me, delivery.id, "목록에 없는 미션", at)).rejects.toMatchObject({ code: "NOT_AN_OPTION" });
  await expect(chooseMission(db, members[2].id, delivery.id, first, at)).rejects.toMatchObject({ code: "NOT_YOURS" });

  await chooseMission(db, me, delivery.id, first, at);
  await chooseMission(db, me, delivery.id, second, at);
  expect((await mine(event.id, me))[0].body).toBe(second);

  await completeMission(db, me, delivery.id, at);
  await expect(chooseMission(db, me, delivery.id, first, at)).rejects.toMatchObject({ code: "ALREADY_COMPLETED" });
  const [done] = await mine(event.id, me);
  expect(done.body).toBe(second);
  expect(done.completedAt).toEqual(at);
});

test("이틀 방식과 직접 정하기는 고르지 않고 미션 하나가 그대로 온다", async () => {
  const { event, members } = await setup("alternate");
  await advanceEvent(db, event.id, kst("2026-12-01T10:00"));
  const [delivery] = await mine(event.id, members[1].id);
  expect(delivery.options).toBeNull();
  expect(delivery.body).toEqual(expect.any(String));
});

test("매일 방식: 미션 목록이 하나뿐이면 고를 것 없이 그 미션이 온다", async () => {
  const { event, organizer, members } = await setup("daily");
  const templates = await listTemplates(db, event.id);
  for (const t of templates.slice(1)) await deleteTemplate(db, organizer.id, t.id, now);
  await advanceEvent(db, event.id, kst("2026-12-01T10:00"));
  const [delivery] = await mine(event.id, members[1].id);
  expect(delivery.options).toBeNull();
  expect(delivery.body).toBe(templates[0].body);
});

test("이틀 방식과 직접 정하기", async () => {
  const alt = await setup("alternate");
  expect(alt.event.missionCount).toBe(4);

  const { event: custom } = await createEvent(
    db,
    { name: "직접", startsAt, endsAt, missionCount: 3, missionMode: "custom", organizerName: "개설자", organizerPin: "0000" },
    now,
  );
  expect(custom.missionMode).toBe("custom");
  expect(custom.missionCount).toBe(3);
});

test("방식이나 도착 시각이 잘못되면 거절한다", async () => {
  const base = { name: "x", startsAt, endsAt, missionCount: 0, organizerName: "개설자", organizerPin: "0000" };
  await expect(createEvent(db, { ...base, missionMode: "weekly" as MissionMode }, now)).rejects.toMatchObject({
    code: "BAD_MISSION_MODE",
  });
  await expect(createEvent(db, { ...base, missionMode: "daily", missionHour: 24 }, now)).rejects.toMatchObject({
    code: "BAD_MISSION_HOUR",
  });
});

test("설정에서 방식을 바꾸면 개수도 다시 정해진다", async () => {
  const { event, organizer } = await setup("daily");
  expect(event.missionCount).toBe(7);
  const changed = await updateEventSettings(
    db,
    organizer.id,
    { name: "테스트", startsAt, endsAt, missionCount: 2, missionMode: "custom" },
    now,
  );
  expect(changed.missionMode).toBe("custom");
  expect(changed.missionCount).toBe(2);
});

test("지금 시작하기와 종료 일시 변경에 맞춰 개수가 바뀐다", async () => {
  const { event, organizer, members } = await setup("daily");
  // 하루 일찍 시작: 11/30 12:00 시작 + 12/1~12/7 09:00
  await startNow(db, organizer.id, now);
  expect((await load(event.id)).missionCount).toBe(8);

  // 이틀 줄이면 12/5까지: 시작 + 12/1~12/5
  await changeEndsAt(db, organizer.id, kst("2026-12-06T09:00"), kst("2026-12-01T10:00"));
  expect((await load(event.id)).missionCount).toBe(6);

  // 이미 도착한 미션은 그대로 있고, 늘린 기간에도 매일 하나씩 온다.
  const before = await mine(event.id, members[1].id);
  expect(before).toHaveLength(2);
  await changeEndsAt(db, organizer.id, kst("2026-12-10T09:00"), kst("2026-12-01T10:00"));
  expect((await load(event.id)).missionCount).toBe(10);
  await advanceEvent(db, event.id, kst("2026-12-03T09:00"));
  const after = await mine(event.id, members[1].id);
  expect(after).toHaveLength(4);
  expect(after.slice(0, 2).map((d) => d.id)).toEqual(before.map((d) => d.id));
});

test("매일 방식에서는 미션 목록이 하나라도 남으면 지울 수 있다", async () => {
  const { event, organizer } = await setup("daily");
  const all = await listTemplates(db, event.id);
  for (const t of all.slice(1)) await deleteTemplate(db, organizer.id, t.id, now);
  await expect(deleteTemplate(db, organizer.id, all[0].id, now)).rejects.toMatchObject({ code: "TOO_FEW_TEMPLATES" });
  expect(await listTemplates(db, event.id)).toHaveLength(1);
});

test("요일을 하나도 고르지 않으면 BAD_MISSION_DAYS", async () => {
  const base = { name: "x", startsAt, endsAt, missionCount: 0, organizerName: "개설자", organizerPin: "0000" };
  await expect(createEvent(db, { ...base, missionMode: "daily", missionDays: 0 }, now)).rejects.toMatchObject({
    code: "BAD_MISSION_DAYS",
  });
});

test("직접 방식에서 기간에 워킹데이가 없는데 개수가 있으면 NO_WORKDAY_IN_PERIOD", async () => {
  // 12/5(토) 10:00 ~ 12/6(일) 22:00, 월~금만.
  const base = {
    name: "x",
    startsAt: kst("2026-12-05T10:00"),
    endsAt: kst("2026-12-06T22:00"),
    organizerName: "개설자",
    organizerPin: "0000",
    missionMode: "custom" as const,
    missionDays: 62,
  };
  await expect(createEvent(db, { ...base, missionCount: 1 }, now)).rejects.toMatchObject({
    code: "NO_WORKDAY_IN_PERIOD",
  });
  const { event } = await createEvent(db, { ...base, missionCount: 0 }, now);
  expect(event.missionCount).toBe(0);
});

test("월~금 매일 방식: 요일이 저장되고 개수는 주중 날짜만 센다", async () => {
  // 12/1(화) 09:00 ~ 12/8(화) 09:00 → 화 수 목 금 월 = 5개.
  const { event } = await createEvent(
    db,
    { name: "x", startsAt, endsAt, missionCount: 0, missionMode: "daily", missionDays: 62, organizerName: "개설자", organizerPin: "0000" },
    now,
  );
  expect(event.missionDays).toBe(62);
  expect(event.missionCount).toBe(5);
});

test("요일을 생략하면 모든 요일", async () => {
  const { event } = await setup("daily");
  expect(event.missionDays).toBe(127);
});

test("도착한 날 23:59에는 고르고 완료할 수 있고, 다음 날 0시에는 MISSION_EXPIRED", async () => {
  const { event, members } = await setup("daily");
  await advanceEvent(db, event.id, kst("2026-12-01T10:00"));
  const [a] = await mine(event.id, members[1].id);
  const [b] = await mine(event.id, members[2].id);
  const lastMinute = kst("2026-12-01T23:59");
  const nextDay = kst("2026-12-02T00:00");

  await chooseMission(db, members[1].id, a.id, a.options![0], lastMinute);
  await completeMission(db, members[1].id, a.id, lastMinute);
  // 이미 완료한 것은 다시 불러도 조용히 넘어간다.
  await completeMission(db, members[1].id, a.id, nextDay);
  expect((await mine(event.id, members[1].id))[0].completedAt).toEqual(lastMinute);

  await expect(chooseMission(db, members[2].id, b.id, b.options![0], nextDay)).rejects.toMatchObject({
    code: "MISSION_EXPIRED",
  });
  await chooseMission(db, members[2].id, b.id, b.options![0], lastMinute);
  await expect(completeMission(db, members[2].id, b.id, nextDay)).rejects.toMatchObject({ code: "MISSION_EXPIRED" });
});

test("내 임무: 지난 미션은 expired, 배지에서 빠진다", async () => {
  const { event, members } = await setup("daily");
  const at = kst("2026-12-02T10:00");
  await advanceEvent(db, event.id, at);
  const me = members[1].id;
  const duty = (await getDuty(db, event.id, me, at))!;
  expect(duty.missions.map((m) => m.expired)).toEqual([true, false]);
  expect(await getDutyBadge(db, event.id, me, at)).toBe(1);
  expect(await getDutyBadge(db, event.id, me, kst("2026-12-02T23:59"))).toBe(1);
});

test("도착일이 지난 슬롯을 늦게 배달하면 미션 알림을 보내지 않는다", async () => {
  const { event } = await setup("daily");
  await advanceEvent(db, event.id, kst("2026-12-01T10:00"));
  const before = (await db.select().from(notifications).where(eq(notifications.eventId, event.id))).filter(
    (n) => n.kind === "mission",
  ).length;
  const missionNotes = async () =>
    (await db.select().from(notifications).where(eq(notifications.eventId, event.id))).filter((n) => n.kind === "mission")
      .length;
  // 12/2 09:00 슬롯을 12/3 08:00에야 배달한다. 이미 할 수 없는 미션이라 알리지 않는다.
  await advanceEvent(db, event.id, kst("2026-12-03T08:00"));
  expect((await missionNotes()) - before).toBe(0);
  // 12/3 09:00 슬롯은 그날 배달되니 알린다.
  await advanceEvent(db, event.id, kst("2026-12-03T09:30"));
  expect((await missionNotes()) - before).toBe(4);
});

test("지난 미션 허용: 기본은 잠금, 켜면 다음 날에도 고르고 완료할 수 있고 끄면 다시 잠긴다", async () => {
  const { event, organizer, members } = await setup("daily");
  expect(event.allowLateMissions).toBe(false);
  await advanceEvent(db, event.id, kst("2026-12-01T10:00"));
  const [a] = await mine(event.id, members[1].id);
  const [b] = await mine(event.id, members[2].id);
  const nextDay = kst("2026-12-02T10:00");

  // 진행 중에 켠다. 이미 도착한 미션에도 바로 적용된다.
  expect((await setAllowLateMissions(db, organizer.id, true)).allowLateMissions).toBe(true);
  await chooseMission(db, members[1].id, a.id, a.options![0], nextDay);
  await completeMission(db, members[1].id, a.id, nextDay);
  expect((await mine(event.id, members[1].id))[0].completedAt).toEqual(nextDay);

  // 다시 끄면 지난 미션은 잠긴다.
  await setAllowLateMissions(db, organizer.id, false);
  await expect(chooseMission(db, members[2].id, b.id, b.options![0], nextDay)).rejects.toMatchObject({
    code: "MISSION_EXPIRED",
  });
});

test("지난 미션 허용: 내 임무에 expired가 없고 배지에 남는다", async () => {
  const { event, organizer, members } = await setup("daily");
  await setAllowLateMissions(db, organizer.id, true);
  const at = kst("2026-12-02T10:00");
  await advanceEvent(db, event.id, at);
  const me = members[1].id;
  const duty = (await getDuty(db, event.id, me, at))!;
  expect(duty.missions.map((m) => m.expired)).toEqual([false, false]);
  expect(await getDutyBadge(db, event.id, me, at)).toBe(2);
});

test("지난 미션 허용: 늦게 배달된 지난 슬롯도 알린다", async () => {
  const { event, organizer } = await setup("daily");
  await setAllowLateMissions(db, organizer.id, true);
  await advanceEvent(db, event.id, kst("2026-12-01T10:00"));
  const missionNotes = async () =>
    (await db.select().from(notifications).where(eq(notifications.eventId, event.id))).filter((n) => n.kind === "mission")
      .length;
  const before = await missionNotes();
  // 12/2 09:00 슬롯을 12/3 08:00에 배달한다. 아직 할 수 있으니 알린다.
  await advanceEvent(db, event.id, kst("2026-12-03T08:00"));
  expect((await missionNotes()) - before).toBe(4);
});

test("지난 미션 설정: 개설자만, 마감한 뒤에는 바꿀 수 없다", async () => {
  const { event, organizer, members } = await setup("daily");
  await expect(setAllowLateMissions(db, members[1].id, true)).rejects.toMatchObject({ code: "NOT_ORGANIZER" });
  // 준비 중에는 바꿀 수 있다.
  await setAllowLateMissions(db, organizer.id, true);
  expect((await load(event.id)).allowLateMissions).toBe(true);
  await advanceEvent(db, event.id, kst("2026-12-01T10:00"));
  await closeNow(db, organizer.id, kst("2026-12-01T11:00"));
  await expect(setAllowLateMissions(db, organizer.id, false)).rejects.toMatchObject({ code: "NOT_ADJUSTABLE" });
});
