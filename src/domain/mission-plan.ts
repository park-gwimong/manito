/**
 * 미션이 언제 도착하는지 정하는 규칙. DB를 쓰지 않는 순수 계산이라 화면(미리 보기)에서도 그대로 쓴다.
 *
 * - daily: 첫 미션은 시작 시각에, 그 뒤로는 매일 정해진 시각(한국 시간)에 하나씩.
 * - alternate: 첫 미션은 시작 시각에, 그 뒤로는 이틀에 하나씩.
 * - custom: 정한 개수를 기간에 고르게 나눈다.
 *
 * 워킹데이(`missionDays`)를 정하면 매일·이틀 방식은 그 요일에만 보내고, custom은 쉬는 날에 걸린 미션을
 * 다음 워킹데이의 도착 시각으로 미룬다(종료 6시간 전을 넘으면 직전 워킹데이로 당긴다).
 */
export const MISSION_MODES = ["daily", "alternate", "custom"] as const;
export type MissionMode = (typeof MISSION_MODES)[number];

export const DEFAULT_MISSION_MODE: MissionMode = "daily";
export const DEFAULT_MISSION_HOUR = 9;
/** daily 방식에서 한 번에 보여 주는 미션 안의 수. 받은 사람이 이 중 하나를 고른다. */
export const MISSION_CHOICES = 3;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const KST_OFFSET = 9 * HOUR; // 한국은 서머타임이 없어 항상 UTC+9다.
/** 종료까지 이만큼도 남지 않은 날에는 미션을 보내지 않는다. 할 시간이 없기 때문이다. */
export const LAST_MISSION_GAP_MS = 6 * HOUR;

/** 요일 비트. bit 0 = 일요일 … bit 6 = 토요일. */
export const ALL_DAYS = 0b1111111;
/** 월~금. 새 이벤트 화면의 기본값. */
export const WEEKDAYS_ONLY = 0b0111110;

export type MissionPlan = {
  startsAt: Date;
  endsAt: Date;
  missionMode: MissionMode;
  /** 0~23. 매일·이틀 방식에서 미션이 도착하는 시각(한국 시간). */
  missionHour: number;
  /** custom 방식에서 쓰는 개수. 다른 방식에서는 일정에서 계산한 값을 저장해 둔다. */
  missionCount: number;
  /** 미션이 오는 요일 비트. 생략하면 모든 요일. */
  missionDays?: number;
};

export function isMissionMode(value: unknown): value is MissionMode {
  return (MISSION_MODES as readonly unknown[]).includes(value);
}

export function isMissionHour(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= 23;
}

export function isMissionDays(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= ALL_DAYS;
}

/** 요일 번호(0=일 … 6=토) 목록을 비트로. 범위를 벗어난 값은 버린다. */
export function daysFromList(list: number[]): number {
  return list.filter((day) => Number.isInteger(day) && day >= 0 && day <= 6).reduce((mask, day) => mask | (1 << day), 0);
}

/** 비트를 요일 번호(0=일 … 6=토) 목록으로. */
export function daysToList(mask: number): number[] {
  return [0, 1, 2, 3, 4, 5, 6].filter((day) => (mask & (1 << day)) !== 0);
}

/** 한국 날짜 번호(1970-01-01부터 센 날). */
const kstDayOf = (ms: number) => Math.floor((ms + KST_OFFSET) / DAY);
/** 날짜 번호의 요일. 1970-01-01은 목요일(4)이다. */
const weekdayOf = (day: number) => (day + 4) % 7;
const isWorkday = (mask: number, day: number) => (mask & (1 << weekdayOf(day))) !== 0;
/** 그 날의 도착 시각. */
const arrivalOn = (day: number, hour: number) => day * DAY + hour * HOUR - KST_OFFSET;

/** 기간 [시작, 종료)에 걸치는 날 중 워킹데이가 하루라도 있는지. */
export function hasWorkdayInPeriod(plan: Pick<MissionPlan, "startsAt" | "endsAt" | "missionDays">): boolean {
  const mask = plan.missionDays ?? ALL_DAYS;
  const start = plan.startsAt.getTime();
  const end = plan.endsAt.getTime();
  for (let day = kstDayOf(start); day * DAY - KST_OFFSET < end; day++) {
    if (isWorkday(mask, day)) return true;
  }
  return false;
}

/** 미션이 도착하는 시각을 순서대로. 0번은 항상 시작 시각이다(custom에서 0개면 빈 배열). */
export function slotTimes(plan: MissionPlan): Date[] {
  const start = plan.startsAt.getTime();
  const end = plan.endsAt.getTime();
  const mask = plan.missionDays ?? ALL_DAYS;
  const startDay = kstDayOf(start);
  const lastArrival = end - LAST_MISSION_GAP_MS;

  if (plan.missionMode === "custom") {
    const span = end - start;
    const times = Array.from({ length: Math.max(0, plan.missionCount) }, (_, i) => {
      const t = start + Math.floor((i * span) / plan.missionCount);
      const day = kstDayOf(t);
      if (isWorkday(mask, day)) return t;
      for (let next = day + 1; next <= day + 7; next++) {
        if (!isWorkday(mask, next)) continue;
        if (arrivalOn(next, plan.missionHour) <= lastArrival) return arrivalOn(next, plan.missionHour);
        break;
      }
      for (let prev = day - 1; prev >= startDay; prev--) {
        if (isWorkday(mask, prev)) return Math.max(start, arrivalOn(prev, plan.missionHour));
      }
      return t; // 기간에 워킹데이가 없다. 개설할 때 막는다.
    });
    return times.sort((a, b) => a - b).map((t) => new Date(t));
  }

  const step = plan.missionMode === "daily" ? 1 : 2;
  const times: Date[] = [];
  let nth = 0;
  for (let day = startDay; day <= kstDayOf(end); day++) {
    if (!isWorkday(mask, day)) continue;
    if (nth++ % step !== 0) continue;
    // 시작한 날의 미션은 시작 시각에 온다. 짧은 이벤트도 하나는 받도록 종료 간격을 보지 않는다.
    if (day === startDay) {
      times.push(new Date(start));
      continue;
    }
    const t = arrivalOn(day, plan.missionHour);
    if (t > lastArrival) break;
    times.push(new Date(t));
  }
  return times;
}

/** 이 일정으로 한 사람이 받게 되는 미션 수. */
export function plannedMissionCount(plan: MissionPlan): number {
  return plan.missionMode === "custom" ? plan.missionCount : slotTimes(plan).length;
}
