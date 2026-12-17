import { and, eq, inArray, isNotNull } from "drizzle-orm";
import type { Db } from "@/db/client";
import {
  assignments,
  comments,
  events,
  guesses,
  missionDeliveries,
  participants,
  reactions,
  records,
  secretDeeds,
  verdicts,
  type Event,
} from "@/db/schema";
import {
  BASE_TEMP,
  GUESS_BONUS,
  HIT_BONUS,
  MAX_TEMP,
  MISSION_POINTS,
  RECOGNIZED_BONUS,
  RECORD_DAILY_CAP,
  RECORD_POINTS,
  SECRET_DEED_BONUS,
  VERDICT_BONUS,
} from "./constants";

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** KST 기준 `YYYY-MM-DD`. */
export function kstDayKey(d: Date): string {
  return new Date(d.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

export type ScoreKey = "record" | "mission" | "hit" | "recognized" | "verdict" | "secretDeed" | "extraDeed" | "guess";

/** 점수가 어디서 나왔는지 한 줄. `skipped`는 하루 한도를 넘어 점수가 붙지 않은 기록 수다. */
export type ScoreLine = { key: ScoreKey; count: number; points: number; skipped?: number };

/** 화면에 보여 줄 항목 이름과 한 건의 점수. 순서가 곧 보여 주는 순서다. */
export const SCORE_RULES: { key: ScoreKey; label: string; each: number; final: boolean }[] = [
  { key: "record", label: "기록", each: RECORD_POINTS, final: false },
  { key: "mission", label: "미션 완료", each: MISSION_POINTS, final: false },
  { key: "hit", label: "알아챈 기록", each: HIT_BONUS, final: true },
  { key: "recognized", label: "알아봐 준 기록", each: RECOGNIZED_BONUS, final: true },
  { key: "verdict", label: "마니또 확인 참여", each: VERDICT_BONUS, final: true },
  { key: "secretDeed", label: "맡은 사람을 챙긴 날", each: SECRET_DEED_BONUS, final: true },
  { key: "extraDeed", label: "다른 사람을 챙긴 날", each: SECRET_DEED_BONUS, final: true },
  { key: "guess", label: "내 마니또 맞히기", each: GUESS_BONUS, final: true },
];

const legacyRules = SCORE_RULES.filter((r) => r.key !== "extraDeed").map((r) => {
  if (r.key === "mission") return { ...r, each: 10 };
  if (r.key === "guess") return { ...r, each: 50 };
  return r;
});

export const scoreRules = (version: number) => version === 1 ? legacyRules : SCORE_RULES;

/** 항목별로 독립된 하루 한도. 판정은 답변일이 아니라 원래 기록의 작성일을 사용한다. */
function dailyCounts(limit: number) {
  const days = new Map<string, number>();
  const byMember = new Map<string, { count: number; skipped: number }>();
  return {
    add(id: string, createdAt: Date) {
      const key = `${id}|${kstDayKey(createdAt)}`;
      const used = days.get(key) ?? 0;
      const value = byMember.get(id) ?? { count: 0, skipped: 0 };
      if (used < limit) value.count++;
      else value.skipped++;
      byMember.set(id, value);
      days.set(key, used + 1);
    },
    get: (id: string) => byMember.get(id) ?? { count: 0, skipped: 0 },
  };
}

/** 실시간 공개용 포인트(기록 + 미션)의 합. 내역은 `liveLines`. */
export async function livePoints(db: Db, eventId: string): Promise<Map<string, number>> {
  const lines = await liveLines(db, eventId);
  return new Map([...lines].map(([id, ls]) => [id, ls.reduce((sum, l) => sum + l.points, 0)]));
}

/**
 * 실시간 공개용 포인트의 내역(기록, 미션). 판정·배정 테이블은 읽지 않으므로 마니또 정보가 새지 않는다.
 * 기록은 KST 하루당 작성 시각이 빠른 RECORD_DAILY_CAP건까지만 점수를 받는다.
 * 해당이 없는 항목은 싣지 않는다.
 */
export async function liveLines(db: Db, eventId: string): Promise<Map<string, ScoreLine[]>> {
  return (await liveData(db, eventId)).lines;
}

async function liveData(db: Db, eventId: string) {
  const posts = dailyCounts(RECORD_DAILY_CAP);
  const missionCounts = new Map<string, number>();
  const members = await db
    .select({ id: participants.id, version: events.rulesVersion })
    .from(participants)
    .innerJoin(events, eq(events.id, participants.eventId))
    .where(eq(participants.eventId, eventId));
  const version = members[0]?.version ?? 2;
  const rules = scoreRules(version);
  const missionPoints = rules.find((r) => r.key === "mission")!.each;

  const recordRows = await db
    .select({ authorId: records.authorId, createdAt: records.createdAt })
    .from(records)
    .where(eq(records.eventId, eventId));
  for (const r of recordRows) posts.add(r.authorId, r.createdAt);

  const done = await db
    .select({ participantId: missionDeliveries.participantId })
    .from(missionDeliveries)
    .where(and(eq(missionDeliveries.eventId, eventId), isNotNull(missionDeliveries.completedAt)));
  for (const d of done) missionCounts.set(d.participantId, (missionCounts.get(d.participantId) ?? 0) + 1);

  const result = new Map<string, ScoreLine[]>();
  for (const { id } of members) {
    const lines: ScoreLine[] = [];
    const { count, skipped } = posts.get(id);
    if (count > 0) {
      lines.push({ key: "record", count, points: count * RECORD_POINTS, ...(skipped > 0 && { skipped }) });
    }
    const missions = missionCounts.get(id) ?? 0;
    if (missions > 0) lines.push({ key: "mission", count: missions, points: missions * missionPoints });
    result.set(id, lines);
  }
  return { lines: result, version, rules };
}

export type FinalScore = {
  live: number;
  hit: number;
  recognized: number;
  verdict: number;
  secretDeed: number;
  extraDeed: number;
  guess: number;
  total: number;
  /** 점수가 붙은 항목만, `SCORE_RULES` 순서로. 합이 total이다. */
  lines: ScoreLine[];
};

/** 종료 후 공개용 최종 점수. 판정·배정·추측 정보를 사용하므로 공개 단계에서만 호출한다. */
export async function finalScores(db: Db, eventId: string): Promise<Map<string, FinalScore>> {
  const { lines: liveByMember, version, rules } = await liveData(db, eventId);
  const ids = [...liveByMember.keys()];
  const result = new Map<string, FinalScore>();
  if (ids.length === 0) return result;

  const cap = version === 1 ? Infinity : RECORD_DAILY_CAP;
  const hits = dailyCounts(cap);
  const recognized = dailyCounts(cap);
  const verdictCounts = dailyCounts(cap);
  const deeds = dailyCounts(1);
  const extras = dailyCounts(1);
  const guessBonus = rules.find((r) => r.key === "guess")!.each;

  const [giverOf, verdictRows, deedRows, guessRows] = await Promise.all([
    db.select().from(assignments).where(eq(assignments.eventId, eventId)),
    db
      .select({ authorId: records.authorId, createdAt: records.createdAt, isMine: verdicts.isMine })
      .from(verdicts)
      .innerJoin(records, eq(records.id, verdicts.recordId))
      .where(eq(records.eventId, eventId)),
    db
      .select({ giverId: secretDeeds.giverId, createdAt: secretDeeds.createdAt, assigned: secretDeeds.assigned })
      .from(secretDeeds)
      .where(eq(secretDeeds.eventId, eventId)),
    db.select().from(guesses).where(inArray(guesses.participantId, ids)),
  ]);
  const giverByReceiver = new Map(giverOf.map((a) => [a.receiverId, a.giverId]));

  for (const v of verdictRows) {
    const judge = giverByReceiver.get(v.authorId);
    if (judge) verdictCounts.add(judge, v.createdAt);
    if (v.isMine) {
      hits.add(v.authorId, v.createdAt);
      if (judge) recognized.add(judge, v.createdAt);
    }
  }
  for (const d of deedRows) (d.assigned || version === 1 ? deeds : extras).add(d.giverId, d.createdAt);

  for (const id of ids) {
    const guess = guessRows.find((g) => g.participantId === id);
    const guessed = guess !== undefined && guess.guessedId === giverByReceiver.get(id);
    const lines: ScoreLine[] = [...(liveByMember.get(id) ?? [])];
    const add = (key: ScoreKey, count: number, each: number, skipped = 0) => {
      const points = count * each;
      if (count > 0) lines.push({ key, count, points, ...(skipped > 0 && { skipped }) });
      return points;
    };
    const parts = {
      live: lines.reduce((sum, l) => sum + l.points, 0),
      hit: add("hit", hits.get(id).count, HIT_BONUS, hits.get(id).skipped),
      recognized: add("recognized", recognized.get(id).count, RECOGNIZED_BONUS, recognized.get(id).skipped),
      verdict: add("verdict", verdictCounts.get(id).count, VERDICT_BONUS, verdictCounts.get(id).skipped),
      secretDeed: add("secretDeed", deeds.get(id).count, SECRET_DEED_BONUS),
      extraDeed: add("extraDeed", extras.get(id).count, SECRET_DEED_BONUS),
      guess: add("guess", guessed ? 1 : 0, guessBonus),
    };
    result.set(id, { ...parts, total: Object.values(parts).reduce((s, n) => s + n, 0), lines });
  }
  return result;
}

/** 모임 온도: 모두가 함께 만든 활동량으로 오른다. */
export async function temperature(db: Db, event: Event): Promise<number> {
  const [recordRows, reactionRows, commentRows, missionRows, verdictRows, deedRows, memberRows] = await Promise.all([
    db.select({ id: records.id }).from(records).where(eq(records.eventId, event.id)),
    db
      .select({ id: reactions.recordId })
      .from(reactions)
      .innerJoin(records, eq(records.id, reactions.recordId))
      .where(eq(records.eventId, event.id)),
    db
      .select({ id: comments.id })
      .from(comments)
      .innerJoin(records, eq(records.id, comments.recordId))
      .where(eq(records.eventId, event.id)),
    db
      .select({ id: missionDeliveries.id })
      .from(missionDeliveries)
      .where(and(eq(missionDeliveries.eventId, event.id), isNotNull(missionDeliveries.completedAt))),
    db
      .select({ id: verdicts.recordId })
      .from(verdicts)
      .innerJoin(records, eq(records.id, verdicts.recordId))
      .where(eq(records.eventId, event.id)),
    db.select({ giverId: secretDeeds.giverId, createdAt: secretDeeds.createdAt }).from(secretDeeds).where(eq(secretDeeds.eventId, event.id)),
    db.select({ id: participants.id }).from(participants).where(eq(participants.eventId, event.id)),
  ]);
  const deedActivity = event.rulesVersion === 1 ? deedRows.length :
    new Set(deedRows.map((d) => `${d.giverId}|${kstDayKey(d.createdAt)}`)).size;
  const activity =
    recordRows.length + reactionRows.length + commentRows.length + missionRows.length + verdictRows.length + deedActivity;
  const periodDays = Math.max(1, Math.ceil((event.endsAt.getTime() - event.startsAt.getTime()) / DAY_MS));
  const goal = memberRows.length * (periodDays * 2 + event.missionCount);
  if (goal <= 0) return BASE_TEMP;
  const raw = Math.min(MAX_TEMP, BASE_TEMP + ((MAX_TEMP - BASE_TEMP) * activity) / goal);
  return Math.round(raw * 10) / 10;
}
