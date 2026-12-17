import { describe, expect, test } from "vitest";
import type { RevealData } from "@/domain/reveal";
import { buildSlides, podium as leaders } from "./slides";

const zeroScore = { hit: 0, recognized: 0, verdict: 0, secretDeed: 0, extraDeed: 0, guess: 0 };

function fixture(totals: number[]): RevealData {
  const people = totals.map((total, i) => ({ id: `p${i}`, name: `사람${i}`, total }));
  return {
    summary: { temperature: 40, recordCount: 3, missionsCompleted: 2, days: 7, people: totals.length, deeds: 0, extraDeeds: 0 },
    connections: [],
    chain: people.map((p, i) => ({
      receiver: { id: p.id, name: p.name },
      giver: { id: people[(i + 1) % people.length].id, name: people[(i + 1) % people.length].name },
      records: [],
      unnoticedDeeds: [],
      extraDeeds: [],
      guess: null,
    })),
    scores: [...people]
      .sort((a, b) => b.total - a.total)
      .map((p) => ({ id: p.id, name: p.name, score: { ...zeroScore, live: p.total, total: p.total, lines: [] } })),
    missions: [],
    awards: [],
  };
}

describe("buildSlides", () => {
  test("전원 공개 후에만 마음 지도와 시상이 나온다", () => {
    const slides = buildSlides(fixture([50, 40, 30, 20, 10]));
    expect(slides).toHaveLength(15);
    expect(slides[0].kind).toBe("summary");
    for (let i = 0; i < 5; i++) {
      expect(slides[1 + 2 * i].kind).toBe("question");
      expect(slides[2 + 2 * i].kind).toBe("answer");
    }
    expect(slides.slice(11).map((s) => s.kind)).toEqual(["map", "awards", "podium", "end"]);
  });

  test("question 다음 장은 같은 receiver의 answer다", () => {
    const data = fixture([50, 40, 30, 20, 10]);
    const slides = buildSlides(data);
    for (let i = 0; i < data.chain.length; i++) {
      const q = slides[1 + 2 * i];
      const a = slides[2 + 2 * i];
      if (q.kind !== "question" || a.kind !== "answer") throw new Error("순서가 틀렸어요");
      expect(q.receiverName).toBe(data.chain[i].receiver.name);
      expect(a.entry).toBe(data.chain[i]);
    }
  });

  test("podium: 3위 동점이면 4명", () => {
    const podium = buildSlides(fixture([50, 40, 30, 30, 10])).find((s) => s.kind === "podium");
    expect(podium && leaders(podium.scores, 4).map((t) => t.total)).toEqual([50, 40, 30, 30]);
  });

  test("podium: 참가자가 4명이어도 상위 3명만", () => {
    const podium = buildSlides(fixture([50, 40, 30, 20])).find((s) => s.kind === "podium");
    expect(podium && leaders(podium.scores, 4).map((t) => t.total)).toEqual([50, 40, 30]);
  });
});

test("질문 장은 단서와 추측만, 정답과 판정은 다음 장에서", () => {
  const data = fixture([0, 0, 0, 0]);
  data.chain[0].records = [{ body: "커피", createdAt: new Date(), result: true }];
  data.chain[0].guess = { name: "사람2", correct: false };
  expect(buildSlides(data)[1]).toEqual({
    kind: "question", turn: 1, people: 4, receiverName: "사람0", guess: "사람2", clues: ["커피"], remaining: 0,
  });
});

test("참여 → 판정 → 메모 → 추측 순으로 역전하고 3위 동점자가 많으면 페이지를 늘린다", () => {
  const data = fixture([40, 30, 20, 10]);
  Object.assign(data.scores[3].score, { hit: 20, recognized: 20, verdict: 5, secretDeed: 5, extraDeed: 5, guess: 30, total: 95 });
  const slide = buildSlides(data).find((s) => s.kind === "podium")!;
  expect(leaders(slide.scores, 1)[0].name).toBe("사람0");
  expect([2, 3, 4].map((n) => leaders(slide.scores, n)[0].total)).toEqual([55, 65, 95]);
  expect(buildSlides(fixture([40, 30, 20, 20, 20, 20, 20])).filter((s) => s.kind === "podium")).toHaveLength(2);
});
