import { useState } from "react";
import type { Connection } from "@/domain/reveal";
import css from "./presentation.module.css";

type Point = { x: number; y: number };

/** 노드 바깥에서 화살표를 끝내고, 양방향 선은 반대편으로 휜다. */
function pathBetween(a: Point, b: Point, extra: boolean) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const bend = extra ? 0.16 : 0;
  const mid = { x: (a.x + b.x) / 2 - dy * bend, y: (a.y + b.y) / 2 + dx * bend };
  const edge = (p: Point) => {
    const x = mid.x - p.x;
    const y = mid.y - p.y;
    const scale = 1 / Math.hypot(x / 69, y / 39);
    return `${p.x + x * scale} ${p.y + y * scale}`;
  };
  return `M ${edge(a)} Q ${mid.x} ${mid.y} ${edge(b)}`;
}

export function HeartMap({ connections }: { connections: Connection[] }) {
  const [focus, setFocus] = useState<string | null>(null);
  const rows = [...connections].reverse();
  const selected = rows.find((r) => r.giver.id === focus);
  const total = rows.reduce((sum, c) => sum + c.others.length, 0);
  const most = Math.max(0, ...rows.map((c) => c.others.length));
  const points = new Map(rows.map(({ giver }, i) => {
    const angle = 2 * Math.PI * i / rows.length;
    return [giver.id, { x: 400 + Math.sin(angle) * 322, y: 320 - Math.cos(angle) * 270 }];
  }));
  const edges = rows.flatMap(({ giver, receiver, others }) => [
    { from: giver.id, to: receiver.id, extra: false },
    ...others.map((other) => ({ from: giver.id, to: other.id, extra: true })),
  ]);
  return (
    <div className={css.map}>
      {rows.length <= 12 && (
        <svg role="img" aria-label="마니또에서 받은 사람 쪽으로 이어지는 마음 지도" viewBox="0 0 800 640">
          <defs>
            {["official", "extra"].map((id, i) => (
              <marker key={id} id={id} markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse">
                <path d="M0 0L12 6L0 12Z" fill={i ? "#ffcf4a" : "white"} />
              </marker>
            ))}
          </defs>
          {edges.map(({ from, to, extra }) => (
            <path key={`${from}-${to}-${extra}`} d={pathBetween(points.get(from)!, points.get(to)!, extra)}
              className={extra ? css.extraLine : css.linkLine} opacity={focus && focus !== from ? 0.08 : 1}
              fill="none" stroke={extra ? "#ffcf4a" : "white"} strokeWidth={extra ? 3 : 4}
              strokeDasharray={extra ? "8 9" : undefined} markerEnd={`url(#${extra ? "extra" : "official"})`} />
          ))}
          {rows.map(({ giver, others }) => {
            const p = points.get(giver.id)!;
            const lit = selected ? focus === giver.id : most > 0 && others.length === most;
            const name = Array.from(giver.name);
            return (
              <g key={giver.id} transform={`translate(${p.x},${p.y})`}>
                <title>{giver.name}</title>
                <rect x="-59" y="-29" width="118" height="58" rx="29" fill={lit ? "#ffcf4a" : "white"} />
                <text y="9" textAnchor="middle" fontSize={name.length > 3 ? 21 : 27} fontWeight="800" fill="#541c47">
                  {name.length > 5 ? `${name.slice(0, 4).join("")}…` : giver.name}
                </text>
              </g>
            );
          })}
        </svg>
      )}
      <section>
        <h1 className={css.subtitle}>우리들의 마음 지도</h1>
        <p>──▶ 맡은 사람　<span className="text-sun">┄┄▶ 배정 외 {total}쌍</span></p>
        <p className="text-[0.82em] text-white/80">이름을 눌러 누구를 챙겨 줬는지 확인해 보세요.</p>
        <div className={css.mapList} data-dense={rows.length > 8}>
          {rows.map(({ giver, receiver, others }) => (
            <button key={giver.id} type="button" aria-pressed={focus === giver.id}
              onClick={(e) => { e.stopPropagation(); setFocus(focus === giver.id ? null : giver.id); }}>
              <span className="truncate" title={`${giver.name} → ${receiver.name}`}>{giver.name} → {receiver.name}</span>
              {others.length > 0 && <b>♥ {others.length}명</b>}
            </button>
          ))}
        </div>
        {selected && (
          <p className={css.mapDetail} aria-live="polite">
            {selected.giver.name} → {selected.receiver.name}<br />
            배정 외 · {selected.others.map((p) => p.name).join(", ") || "없어요"}
          </p>
        )}
      </section>
    </div>
  );
}
