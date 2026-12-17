"use client";

import { useState, useTransition } from "react";
import { BODY_MAX } from "@/domain/constants";
import type { Duty } from "@/domain/views";
import { formatKst } from "@/lib/format";
import { Button, ErrorText } from "../../../_components/ui";
import { addSecretDeedAction, deleteSecretDeedAction } from "../actions";
import { useTargetPrivacy } from "./TargetPrivacy";

export function SecretDeeds({
  code,
  target,
  targets,
  deeds,
  readOnly = false,
}: {
  code: string;
  target: Duty["target"];
  targets: Duty["deedTargets"];
  deeds: Duty["secretDeeds"];
  readOnly?: boolean;
}) {
  const [body, setBody] = useState("");
  const { shown, setShown } = useTargetPrivacy();
  const [receiverId, setReceiverId] = useState(target.id);
  const assigned = receiverId === target.id;
  const names = new Map(targets.map((m) => [m.id, m.name]));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await addSecretDeedAction(code, body, receiverId);
      if (result.ok) {
        setBody("");
        setReceiverId(target.id);
      } else setError(result.error);
    });
  }

  function remove(id: string) {
    setError(null);
    startTransition(async () => {
      const result = await deleteSecretDeedAction(code, id);
      if (!result.ok) setError(result.error);
    });
  }

  if (!shown) {
    return (
      <button type="button" onClick={() => setShown(true)}
        className="rounded-field border border-dashed border-line px-4 py-5 text-left text-sm text-ink-soft">
        챙긴 사람과 메모를 가려 두었어요. 눌러서 {readOnly ? "확인하기" : "확인하거나 메모 남기기"}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {!readOnly && (
      <form onSubmit={add} className="flex flex-col gap-3">
        <fieldset disabled={pending} className="flex min-w-0 flex-col gap-2">
          <legend className="mb-2 font-semibold">누구를 챙겨 줬나요?</legend>
          <div className="grid grid-cols-2 gap-2">
            {([true, false] as const).map((mine) => (
              <label key={String(mine)} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-field border border-line px-3 text-sm has-checked:border-berry has-checked:bg-berry-tint">
                <input type="radio" name="recipient" className="accent-berry" checked={mine === assigned}
                  onChange={() => setReceiverId(mine ? target.id : "")} />
                {mine ? "내가 맡은 사람" : "다른 사람"}
              </label>
            ))}
          </div>
          {assigned ? (
            <p className="break-all text-sm font-semibold text-berry-deep">{target.name}님에게</p>
          ) : (
            <select aria-label="챙긴 사람" required value={names.has(receiverId) ? receiverId : ""}
              onChange={(e) => setReceiverId(e.target.value)} className="min-h-12 rounded-field border border-line bg-card px-3">
              <option value="" disabled>챙긴 사람을 골라 주세요</option>
              {targets.filter((m) => m.id !== target.id).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          )}
          <p className="text-sm leading-relaxed text-ink-soft">발표 전에는 나만 볼 수 있어요. 맡은 사람과 다른 사람을 챙긴 날마다 각각 5점씩 받아요.</p>
        </fieldset>
        <textarea
          disabled={pending}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={BODY_MAX}
          rows={2}
          aria-label="몰래 한 일"
          placeholder="상대가 모르게 챙겨 준 일을 적어 두세요"
          className="rounded-field border border-line bg-card px-4 py-3 text-base text-ink placeholder:text-ink-soft/60 focus:border-berry focus:ring-4 focus:ring-berry/15 focus:outline-none"
        />
        <Button type="submit" variant="soft" disabled={pending || body.trim() === "" || !names.has(receiverId)}>
          메모 남기기
        </Button>
      </form>
      )}
      <ErrorText>{error}</ErrorText>
      {deeds.length > 0 && (
        <ul className="flex flex-col gap-2">
          {deeds.map((d) => (
            <li key={d.id} className="flex items-start justify-between gap-3 rounded-field bg-paper px-4 py-3">
              <div className="flex min-w-0 flex-col gap-0.5 [overflow-wrap:anywhere]">
                <span className="text-sm font-semibold text-berry-deep">{names.get(d.receiverId)}님에게 · {d.assigned ? "맡은 사람" : "다른 사람"}</span>
                <span className="whitespace-pre-wrap text-base text-ink">{d.body}</span>
                <span className="text-xs text-ink-soft">{formatKst(d.createdAt)}</span>
              </div>
              {!readOnly && (
              <button
                type="button"
                disabled={pending}
                onClick={() => remove(d.id)}
                className="-my-2 -mr-2 min-h-11 min-w-11 shrink-0 text-sm font-semibold text-danger underline underline-offset-4 disabled:opacity-50"
              >
                삭제
              </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
