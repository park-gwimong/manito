"use client";

import { useState, useTransition } from "react";
import { Card, ErrorText } from "../../../_components/ui";
import { setLateMissionsAction } from "../actions";

const OPTIONS: { value: boolean; label: string; desc: string }[] = [
  {
    value: false,
    label: "도착한 날에만 할 수 있어요",
    desc: "밤 12시(한국 시간)가 지나면 지난 미션은 잠기고 \"하지 못했어요\"로 남아요.",
  },
  {
    value: true,
    label: "지난 미션도 할 수 있어요",
    desc: "놓친 미션도 이벤트가 끝날 때까지 고르고 완료할 수 있어요.",
  },
];

/** 개설자 설정: 도착한 날이 지난 미션을 잠글지, 끝날 때까지 할 수 있게 둘지. 고르면 바로 저장된다. */
export function LateMissionsSetting({ code, allow }: { code: string; allow: boolean }) {
  const [value, setValue] = useState(allow);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function choose(next: boolean) {
    if (next === value) return;
    const previous = value;
    setValue(next);
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const result = await setLateMissionsAction(code, next);
      if (result.ok) {
        setNotice(next ? "이제 지난 미션도 할 수 있어요." : "이제 지난 미션은 잠겨요.");
      } else {
        setValue(previous);
        setError(result.error);
      }
    });
  }

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="font-display text-xl">지난 미션</h2>
      <fieldset className="flex flex-col gap-2" disabled={pending}>
        <legend className="mb-1.5 text-sm leading-relaxed text-ink-soft">
          도착한 날이 지난 미션을 어떻게 할까요? 바꾸면 이미 받은 미션에도 바로 적용돼요.
        </legend>
        {OPTIONS.map((o) => (
          <label
            key={String(o.value)}
            className={`flex min-h-13 cursor-pointer items-start gap-3 rounded-field border px-4 py-3 transition ${
              value === o.value ? "border-berry bg-berry-tint" : "border-line bg-card"
            }`}
          >
            <input
              type="radio"
              name="allowLateMissions"
              value={String(o.value)}
              checked={value === o.value}
              onChange={() => choose(o.value)}
              className="mt-1 h-4 w-4 shrink-0 accent-berry"
            />
            <span className="flex flex-col gap-0.5">
              <span className="font-semibold text-ink">{o.label}</span>
              <span className="text-xs leading-relaxed text-ink-soft">{o.desc}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {notice && (
        <p role="status" className="rounded-field bg-sun-tint px-4 py-3 text-sm font-medium">
          {notice}
        </p>
      )}
      <ErrorText>{error}</ErrorText>
    </Card>
  );
}
