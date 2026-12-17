import { useEffect, useState } from "react";
import { PODIUM_PAGE_SIZE, SCORE_GROUPS, podium, type Slide } from "./slides";
import css from "./presentation.module.css";

const colors = ["#ffcf4a", "#fff4e0", "#f19aca", "#85e2d1"];

export function ScoreRace({ slide }: { slide: Extract<Slide, { kind: "podium" }> }) {
  const { scores, page, pages } = slide;
  const last = SCORE_GROUPS.length;
  const [stage, setStage] = useState(page === 0 ? 1 : last);
  useEffect(() => {
    if (stage === last) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setStage(reduced ? last : stage + 1), reduced ? 0 : 1150);
    return () => clearTimeout(timer);
  }, [stage, last]);
  const order = podium(scores, stage);
  const start = page * PODIUM_PAGE_SIZE;
  const shown = order.slice(start, start + PODIUM_PAGE_SIZE);
  const max = Math.max(1, ...scores.map((row) => row.parts.reduce((a, b) => a + b, 0)));
  const finished = stage === last;
  return (
    <>
      <h1 className={css.subtitle}>{finished ? "가장 빛난 사람들" : `${SCORE_GROUPS[stage - 1]} 점수 합산 중`}</h1>
      <div className={css.legend}>
        {SCORE_GROUPS.map((label, i) => (
          <span key={label} style={{ opacity: i < stage ? 1 : 0.55 }}><i style={{ background: colors[i] }} />{label}</span>
        ))}
      </div>
      <div className={css.race} style={{ height: `${Math.min(shown.length, 5) * 10}dvh` }}>
        {shown.map((row, index) => (
          <div className={css.runner} key={row.id} style={{ height: `${100 / shown.length}%`, transform: `translateY(${index * 100}%)` }}>
            <strong className="truncate" title={row.name}>{row.name}</strong>
            <div className={css.bar}>
              {row.parts.map((points, i) => {
                const width = i < stage ? points / max * 100 : 0;
                return <span key={SCORE_GROUPS[i]} style={{ background: colors[i], width: `${width}%` }}>
                  {width >= 10 && points}
                </span>;
              })}
            </div>
            <b className={finished && row.total === order[0].total ? "text-sun" : ""}>{row.total}점</b>
            <span className="sr-only">{row.parts.slice(0, stage).map((p, i) => `${SCORE_GROUPS[i]} ${p}점`).join(", ")}</span>
          </div>
        ))}
      </div>
      {finished ? (
        <p>상위 3명과 동점자 · 항목별 내역은 발표 후 결과에서 확인해요{pages > 1 && ` (${page + 1}/${pages})`}</p>
      ) : (
        <button type="button" className="underline underline-offset-4" onClick={(e) => { e.stopPropagation(); setStage(last); }}>합산 건너뛰기</button>
      )}
    </>
  );
}
