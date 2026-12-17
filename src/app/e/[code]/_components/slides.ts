import type { Award, RevealData } from "@/domain/reveal";

type Entry = RevealData["chain"][number];
type Turn = { turn: number; people: number };

export type Slide =
  | { kind: "summary"; summary: RevealData["summary"] }
  | ({ kind: "question"; receiverName: string; guess: string | null; clues: string[]; remaining: number } & Turn)
  | ({ kind: "answer"; entry: Entry } & Turn)
  | { kind: "map"; connections: RevealData["connections"] }
  | { kind: "awards"; awards: Award[] }
  | { kind: "podium"; scores: RaceRow[]; page: number; pages: number }
  | { kind: "end" };

export const SCORE_GROUPS = ["참여", "마음 주고받기", "몰래 한 일", "추측"];
export type RaceRow = { id: string; name: string; parts: number[] };

/** 합산 단계마다 다시 정렬한다. 마지막 한 자리와 동점인 사람도 모두 공개한다. */
export function podium(rows: RaceRow[], stage: number) {
  const sorted = rows.map((row) => ({ ...row, total: row.parts.slice(0, stage).reduce((a, b) => a + b, 0) }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "ko"));
  return sorted.filter((row) => row.total >= (sorted[2]?.total ?? 0));
}

export const PODIUM_PAGE_SIZE = 6;

export function buildSlides(data: RevealData): Slide[] {
  const scores = data.scores.map(({ id, name, score: s }) => ({
    id, name, parts: [s.live, s.hit + s.recognized + s.verdict, s.secretDeed + s.extraDeed, s.guess],
  }));
  const pages = Math.max(1, Math.ceil(podium(scores, SCORE_GROUPS.length).length / PODIUM_PAGE_SIZE));
  return [
    { kind: "summary", summary: data.summary },
    ...data.chain.flatMap((entry, i): Slide[] => {
      const turn = { turn: i + 1, people: data.chain.length };
      return [
        {
          kind: "question", ...turn, receiverName: entry.receiver.name, guess: entry.guess?.name ?? null,
          clues: entry.records.slice(0, 3).map((r) => r.body), remaining: Math.max(0, entry.records.length - 3),
        },
        { kind: "answer", ...turn, entry },
      ];
    }),
    { kind: "map", connections: data.connections },
    { kind: "awards", awards: data.awards },
    ...Array.from({ length: pages }, (_, page): Slide => ({ kind: "podium", scores, page, pages })),
    { kind: "end" },
  ];
}

/** 발표와 결과 화면이 같은 수상 근거를 보여 준다. 이전 부문은 이미 마감된 모임 전용이다. */
export function awardText(a: Award) {
  switch (a.key) {
    case "nunchi": return { title: "눈치왕", value: `${a.count}건`, desc: "마니또의 마음을 알아챘어요", icon: "✦" };
    case "everyone": return { title: "모두의 마니또", value: `${a.count}명`, desc: `배정 외에 ${a.deedCount}번 챙겨 줬어요`, icon: "♥" };
    case "mission": return { title: "미션왕", value: `${a.count} / ${a.delivered}`, desc: "받은 미션을 해냈어요", icon: "★" };
    case "heotdari": return { title: "헛다리왕", value: `${a.count}건`, desc: "엉뚱한 곳에서 마음을 찾았어요", icon: "?" };
  }
}

export function resultLabel(result: boolean | null): string {
  return result === true ? "✓ 마니또가 한 일" : result === false ? "? 마니또는 아니에요" : "미확인";
}
