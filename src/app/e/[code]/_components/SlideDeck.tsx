"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import { finishPresentationAction } from "../actions";
import type { Slide } from "./slides";
import { Answer, Awards, Opening, Question } from "./StorySlides";
import { HeartMap } from "./HeartMap";
import { ScoreRace } from "./ScoreRace";
import css from "./presentation.module.css";

const sections = {
  summary: "우리의 시간", question: "마니또 추리", answer: "마니또 공개", map: "마음 지도",
  awards: "시상식", podium: "최종 점수", end: "마무리",
};

export function SlideDeck({ code, slides, initialIndex }: { code: string; slides: Slide[]; initialIndex: number }) {
  const [index, setIndex] = useState(initialIndex);
  const [fullscreen, setFullscreen] = useState(false);
  const [screenError, setScreenError] = useState(false);
  const last = slides.length - 1;
  const slide = slides[index];

  const go = useCallback((next: number) => {
    const clamped = Math.min(last, Math.max(0, next));
    setIndex(clamped);
    window.history.replaceState(null, "", `?s=${clamped}`);
  }, [last]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      if (e.key === " " && e.target instanceof Element && e.target.closest("button,a")) return;
      if (["ArrowRight", " ", "PageDown"].includes(e.key)) {
        e.preventDefault();
        go(index + 1);
      } else if (["ArrowLeft", "PageUp"].includes(e.key)) {
        e.preventDefault();
        go(index - 1);
      }
    }
    const update = () => setFullscreen(!!document.fullscreenElement);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", update);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", update);
    };
  }, [go, index]);

  async function toggleScreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.getElementById("presentation")!.requestFullscreen();
    } catch {
      setScreenError(true);
    }
  }

  return (
    <div id="presentation" className={`${css.deck} theme-light`}>
      <header className={css.controls}>
        <p><span className="text-sun">♥</span> {sections[slide.kind]}
          {"turn" in slide && <span className="ml-3 text-white/80">{slide.turn} / {slide.people}명</span>}
        </p>
        {screenError ? <span role="status">전체 화면을 지원하지 않아요</span> : (
          <button type="button" onClick={toggleScreen} aria-pressed={fullscreen}>{fullscreen ? "전체 화면 닫기" : "⛶ 전체 화면"}</button>
        )}
      </header>
      <main className={css.stage} onClick={() => go(index + 1)} key={index}>
        <div className={css.content}>
          <SlideBody slide={slide} code={code} />
        </div>
      </main>
      <footer className={css.controls}>
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0}>← 이전</button>
        <div className="flex flex-col items-center gap-1 sm:flex-row sm:gap-5">
          <span aria-live="polite" aria-label={`${slides.length}장 중 ${index + 1}장`}>{index + 1} / {slides.length}</span>
          <Link href={`/e/${code}/settings?s=${index}`} className="text-[0.8em] text-white/75 underline underline-offset-4">발표 화면 나가기</Link>
        </div>
        <button type="button" onClick={() => go(index + 1)} disabled={index === last}>다음 →</button>
      </footer>
      <div className={css.progress} style={{ width: `${(index + 1) / slides.length * 100}%` }} />
    </div>
  );
}

function SlideBody({ slide, code }: { slide: Slide; code: string }) {
  switch (slide.kind) {
    case "summary": return <Opening summary={slide.summary} />;
    case "question": return <Question slide={slide} />;
    case "answer": return <Answer entry={slide.entry} />;
    case "map": return <HeartMap connections={slide.connections} />;
    case "awards": return <Awards awards={slide.awards} />;
    case "podium": return <ScoreRace slide={slide} />;
    case "end": return <EndSlide code={code} />;
  }
}

function EndSlide({ code }: { code: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function finish() {
    setError(null);
    startTransition(async () => {
      const result = await finishPresentationAction(code);
      if (result.ok) router.push(`/e/${code}/result`);
      else setError(result.error);
    });
  }

  return (
    <>
      <h1 className={css.title}>몰래 챙겨 준 마음,<br /><span className="text-sun">모두 고마웠어요</span></h1>
      <p>발표를 끝내면 각자의 기기에서 모든 이야기와 점수 내역을 볼 수 있어요.</p>
      {error && <p role="alert" className="rounded-field bg-danger-tint px-5 py-3 text-danger">{error}</p>}
      <button type="button" disabled={pending} onClick={(e) => { e.stopPropagation(); finish(); }}
        className="rounded-pill bg-sun px-10 py-4 font-display text-sun-ink shadow-glow disabled:opacity-60">
        {pending ? "마무리하는 중…" : "발표 끝내기"}
      </button>
    </>
  );
}
