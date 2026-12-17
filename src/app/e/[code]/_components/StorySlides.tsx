import { useEffect, useState } from "react";
import { BASE_TEMP, MAX_TEMP } from "@/domain/constants";
import type { Award, RevealData } from "@/domain/reveal";
import { formatTemp } from "@/lib/format";
import { awardText, resultLabel, type Slide } from "./slides";
import css from "./presentation.module.css";

export function Opening({ summary: s }: { summary: RevealData["summary"] }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let frame: number;
    function tick(now: number) {
      const t = reduced ? 1 : Math.max(0, Math.min(1, (now - start) / 1400));
      setProgress(1 - (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);
  const temp = BASE_TEMP + progress * (s.temperature - BASE_TEMP);
  const stats = [
    { label: "받은 마음 기록", number: s.recordCount, icon: "✎" },
    { label: "완료한 미션", number: s.missionsCompleted, icon: "✓" },
    { label: "몰래 한 일", number: s.deeds, icon: "♥" },
  ];
  return (
    <>
      <h1 className={css.subtitle}>{s.people}명이 함께한 {s.days}일</h1>
      <div className={css.temperature} aria-label={`모임 온도 ${formatTemp(s.temperature)}`}>{formatTemp(temp)}</div>
      <div className={css.meter}><div style={{ width: `${(temp - BASE_TEMP) / (MAX_TEMP - BASE_TEMP) * 100}%` }} /></div>
      <ul className={css.stats}>
        {stats.map((stat) => (
          <li key={stat.label}>
            <strong>{Math.round(stat.number * progress)}</strong>
            <span><span aria-hidden="true" className="text-sun">{stat.icon}</span> {stat.label}</span>
          </li>
        ))}
      </ul>
      {s.extraDeeds > 0 && <p>맡은 사람 외에도 <strong className="text-sun">{s.extraDeeds}번</strong>의 마음이 오갔어요.</p>}
    </>
  );
}

export function Question({ slide }: { slide: Extract<Slide, { kind: "question" }> }) {
  return (
    <>
      <h1 className={css.title} style={{ fontSize: `min(3em, ${78 / (slide.receiverName.length + 9)}vw)` }}>
        <span className="text-sun">{slide.receiverName}</span>의 마니또는…?
      </h1>
      {slide.guess && <p className={css.prediction}>추측한 사람 <strong>{slide.guess}</strong></p>}
      {slide.clues.length > 0 && (
        <div className={css.clues}>
          <h2>발견한 단서들 {slide.remaining > 0 && `· 이 밖에 ${slide.remaining}건`}</h2>
          {slide.clues.map((body, i) => <p key={i}><span className="line-clamp-2">“{body}”</span></p>)}
        </div>
      )}
      <p className="font-bold text-sun">{slide.guess ? "과연 맞혔을까요?" : "누가 몰래 챙겨 줬을까요?"}</p>
    </>
  );
}

export function Answer({ entry }: { entry: RevealData["chain"][number] }) {
  const { giver, receiver, records, unnoticedDeeds, extraDeeds, guess } = entry;
  // 추측한 사람이 보낸 메모와 서로 다른 작성자부터 보여 준다. 받은 기록과 자동으로 짝짓지 않는다.
  const sorted = [...extraDeeds].sort((a, b) => Number(b.guessed) - Number(a.guessed));
  const visitors = new Map<string, typeof sorted[number]>();
  for (const d of sorted) if (!visitors.has(d.giver.id)) visitors.set(d.giver.id, d);
  const highlights = Array.from(visitors.values()).slice(0, 2);
  const max = highlights.length ? 2 : 3;
  const nameSize = `min(2.6em, ${37 / Math.max(giver.name.length, receiver.name.length)}vw)`;
  return (
    <>
      <h1 className={css.pair} aria-label={`${receiver.name}의 마니또는 ${giver.name}`}>
        <span><small>마니또</small><b className="text-sun" style={{ fontSize: nameSize }}>{giver.name}</b></span>
        <span aria-hidden="true" className={css.arrow}>─ ♥ →</span>
        <span><small>받은 사람</small><b style={{ fontSize: nameSize }}>{receiver.name}</b></span>
      </h1>
      {guess && <p className="line-clamp-1">추측은 <strong>{guess.name}</strong> · {guess.correct ? "딱 맞혔어요!" : "아쉬웠어요"}</p>}
      {(records.length > 0 || unnoticedDeeds.length > 0) && (
        <div className={css.stories}>
          {records.length > 0 && (
            <section>
              <h2>받은 마음 <small>총 {records.length}건{records.length > max && ` 중 ${max}건`}</small></h2>
              {records.slice(0, max).map((r, i) => (
                <p key={i}><span className="line-clamp-2"><b>{resultLabel(r.result)}</b> {r.body}</span></p>
              ))}
            </section>
          )}
          {unnoticedDeeds.length > 0 && (
            <section>
              <h2>마니또가 몰래 한 일 <small>총 {unnoticedDeeds.length}건{unnoticedDeeds.length > max && ` 중 ${max}건`}</small></h2>
              {unnoticedDeeds.slice(0, max).map((d, i) => <p key={i}><span className="line-clamp-2">{d.body}</span></p>)}
            </section>
          )}
        </div>
      )}
      {highlights.length > 0 && (
        <section className={css.surprise}>
          <h2>{highlights[0].guessed ? "그런데, 추측한 사람도 챙겨 줬어요!" : "이런 마음도 도착했어요!"}
            {extraDeeds.length > highlights.length && <small>외 {extraDeeds.length - highlights.length}건</small>}
          </h2>
          <div>{highlights.map((d) => (
            <p key={d.giver.id}><span className="line-clamp-2"><b>{d.giver.name}</b> {d.body}</span></p>
          ))}</div>
        </section>
      )}
    </>
  );
}

export function Awards({ awards }: { awards: Award[] }) {
  return (
    <>
      <h1 className={css.title}>시상식</h1>
      {awards.length === 0 && <p>이번에는 수상자가 없어요</p>}
      <ul className={css.awards}>
        {awards.map((a, i) => {
          const info = awardText(a);
          return (
            <li key={a.key} style={{ animationDelay: `${i * 420}ms` }}>
              <span className={css.medal} aria-hidden="true">{info.icon}</span>
              <h2>{info.title}</h2>
              <strong style={{ fontSize: `min(2.3em, ${47 / a.winner.length}vw)` }}>{a.winner}</strong>
              <b>{info.value}</b>
              <p>{info.desc}</p>
              {a.recipients && <p className="line-clamp-2 text-[0.86em]">{a.recipients.join(" · ")}</p>}
            </li>
          );
        })}
      </ul>
    </>
  );
}
