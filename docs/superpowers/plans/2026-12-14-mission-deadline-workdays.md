# 미션 당일 마감과 워킹데이 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 미션을 도착한 날(KST)에만 고르고 완료하게 하고, 미션이 오는 요일을 개설자가 고르게 한다.

**Architecture:** 도착 규칙은 순수 함수 `slotTimes`(`src/domain/mission-plan.ts`)에, 마감은 `missions.ts`의 배달 확인과 `views.ts`의 표시 값에 둔다. 요일은 `events.mission_days` 비트마스크 열 하나.

**Tech Stack:** Next.js 16 App Router, Drizzle ORM + PostgreSQL(테스트는 PGlite), Vitest.

**Spec:** `docs/design/2026-12-14-mission-deadline-workdays-design.md`

## Global Constraints

- 날짜 계산은 항상 KST(UTC+9). 기존 `KST_OFFSET`, `kstDayKey` 재사용.
- 비트: bit 0 = 일요일 … bit 6 = 토요일. `ALL_DAYS = 127`, `WEEKDAYS_ONLY = 62`.
- 도메인에서 `missionDays`를 생략하면 127(기존 동작). 화면 기본값만 62.
- 오류 코드·문구: `MISSION_EXPIRED` "도착한 날이 지나서 할 수 없어요.", `BAD_MISSION_DAYS` "미션이 오는 요일을 하루 이상 골라 주세요.", `NO_WORKDAY_IN_PERIOD` "기간 안에 미션이 오는 요일이 없어요."
- 지난 미션 표시 문구: `지난 미션 · 하지 못했어요`.

## Review Focus

- 시작일이 쉬는 날(토)인 매일 방식: 첫 미션이 다음 워킹데이(월) 도착 시각에 온다. → Task 1 테스트.
- 23:59 KST에 완료는 되고 다음 날 00:00에는 `MISSION_EXPIRED`. UTC 자정과 혼동 금지. → Task 3 테스트.
- 직접 방식에서 마지막 슬롯이 주말이고 그 뒤 워킹데이가 종료 6시간 이내: 앞 워킹데이로 당겨져 개수가 유지된다. → Task 1 테스트.
- 기존 이벤트(열 기본값 127)는 도착 일정이 그대로. → 기존 `mission-plan.test.ts` 전부 통과.
- 늦게 배달된(도착일이 지난) 슬롯은 알림이 가지 않는다. → Task 3 테스트.

---

### Task 1: 요일 비트와 도착 규칙

**Files:**
- Modify: `src/domain/mission-plan.ts`
- Test: `src/domain/mission-plan.test.ts`

**Interfaces:**
- Produces: `ALL_DAYS = 127`, `WEEKDAYS_ONLY = 62`, `isMissionDays(v: unknown): v is number` (정수 1~127), `daysFromList(list: number[]): number`, `daysToList(mask: number): number[]`, `kstWeekday(d: Date): number`, `MissionPlan.missionDays?: number`(생략 시 127), `slotTimes`, `plannedMissionCount`.

- [ ] 테스트 추가(`plan()` 기본에 missionDays 없음 = 127로 기존 테스트 유지):
  - `매일·월~금: 토요일 시작이면 첫 미션은 월요일 도착 시각` — start 2026-12-05(토) 10:00, end 12-10 09:00, hour 9, days 62 → `["12-07T09:00","12-08T09:00","12-09T09:00"]`.
  - `매일·월~금: 주말은 건너뛴다` — start 12-04(금) 09:00, end 12-09 09:00 → `["12-04T09:00","12-07T09:00","12-08T09:00"]`.
  - `이틀·월~금: 워킹데이를 하나 걸러` — start 12-01(화) 09:00, end 12-10 09:00 → `["12-01T09:00","12-03T09:00","12-07T09:00","12-09T09:00"]`(화,목,월,수).
  - `직접·월~금: 쉬는 날 슬롯은 다음 워킹데이 도착 시각으로` — start 12-04(금) 09:00, end 12-08(화) 09:00, count 2 → 고르게 나누면 12-04 09:00, 12-06(일) 09:00 → `["12-04T09:00","12-07T09:00"]`.
  - `직접·월~금: 미루면 종료 6시간 전을 넘으면 앞 워킹데이로` — start 12-03(목) 09:00, end 12-07(월) 12:00, count 3 → 슬롯 12-03 09:00, 12-04 18:00(금), 12-06 03:00(일) → 일요일 슬롯은 월 09:00이 종료 6시간 전(06:00)을 넘으므로 금 09:00, 다만 정렬 → `["12-03T09:00","12-04T09:00","12-04T18:00"]`, 개수 3.
  - `기간에 워킹데이가 없으면 매일은 0개` — 토 10:00~일 22:00, days 62 → `[]`.
  - `isMissionDays`: 0, 128, 1.5 거부 / 1, 62, 127 허용. `daysToList(62)` = `[1,2,3,4,5]`, `daysFromList([1,5,1])` = 34.
- [ ] `yarn vitest run src/domain/mission-plan.test.ts` → 새 테스트 FAIL.
- [ ] 구현. 매일·이틀: 시작일부터 날짜를 하루씩 보며 워킹데이만 모은 목록에서 step(1/2)마다 고른다. 첫 후보일이 시작일이면 시각은 시작 시각, 아니면 `day*DAY + hour*HOUR - KST_OFFSET`. `t > end - LAST_MISSION_GAP_MS`인 날은 버리고 멈추되, 단 시작일 슬롯(시작 시각)은 기존처럼 항상 포함. 직접: 기존 고른 시각을 구한 뒤 쉬는 날이면 다음 워킹데이 도착 시각, 그게 `end - GAP`보다 늦으면 직전 워킹데이 도착 시각을 `max(start, …)`로, 결과를 정렬.
- [ ] 테스트 PASS 확인 후 커밋.

### Task 2: 저장과 검증

**Files:**
- Modify: `src/db/schema.ts`, `src/domain/events.ts`, `src/app/new/actions.ts`, `src/app/e/[code]/actions.ts`
- Create: `drizzle/0007_*.sql` (`yarn db:generate`)
- Test: `src/domain/mission-modes.test.ts`

**Interfaces:**
- Consumes: Task 1 전부.
- Produces: `events.missionDays: number`(열 `mission_days integer not null default 127`), `ScheduleInput.missionDays?: number`, `validateSchedule(...)`이 `{ missionMode, missionHour, missionDays, missionCount }`를 돌려줌. 폼 필드 이름 `missionDays`(체크박스 여러 개, 값 0~6).

- [ ] 테스트: `요일을 하나도 고르지 않으면 BAD_MISSION_DAYS`(missionDays 0), `직접 방식에서 기간에 워킹데이가 없는데 개수가 있으면 NO_WORKDAY_IN_PERIOD`, `월~금 매일 방식: 저장된 missionDays와 계산된 개수` (createEvent → event.missionDays 62, missionCount = plannedMissionCount).
- [ ] FAIL 확인 → 스키마 열 추가, `yarn db:generate`, `validateSchedule`·createEvent·updateSettings가 missionDays 저장. 액션은 `formData.getAll("missionDays")`가 비면 `undefined`가 아니라 폼에서 온 것이므로 `daysFromList([])` = 0 전달(→ BAD_MISSION_DAYS). 단 폼에 필드가 없는 경로는 없음.
- [ ] `yarn vitest run` 전체 PASS, 커밋.

### Task 3: 당일 마감과 알림

**Files:**
- Modify: `src/domain/missions.ts`, `src/domain/views.ts`, 호출부(`src/app/e/[code]/duty/page.tsx`, `layout.tsx` 등 `getDuty`/`getDutyBadge` 사용처), `src/dev/demo-seed.ts`(필요 시)
- Test: `src/domain/mission-modes.test.ts`, `src/domain/views.test.ts`

**Interfaces:**
- Produces: `isMissionOpen(deliveredAt: Date, now: Date): boolean`(`missions.ts`, `kstDayKey` 비교), `getDuty(db, eventId, viewerId, now: Date)`, `getDutyBadge(db, eventId, viewerId, now: Date)`, `Duty.missions[].expired: boolean`.

- [ ] 테스트: `도착한 날 23:59에는 완료되고 다음 날 0시에는 MISSION_EXPIRED`(choose도 동일), `내 임무: 지난 미션은 expired true, 배지에서 빠진다`, `도착일이 지난 슬롯을 늦게 배달하면 mission 알림이 없다`.
- [ ] FAIL 확인 → `loadMyDelivery`에서 active 확인 뒤 `isMissionOpen` 아니면 `MISSION_EXPIRED`. 배지 쿼리 결과를 `deliveredAt`으로 거른다. `deliverDueMissions` 알림 대상은 `isMissionOpen(times[slotIndex], now)`인 슬롯만.
- [ ] 기존 테스트 중 다른 날 완료하는 것은 같은 날 시각으로 고친다. 데모 시드가 지난날 미션을 완료하면 그 날 안 시각으로.
- [ ] 전체 테스트 PASS, 커밋.

### Task 4: 화면과 문서

**Files:**
- Modify: `src/app/_components/MissionPlanFields.tsx`, `src/app/new/CreateEventForm.tsx`, `src/app/e/[code]/_components/SettingsForm.tsx`, `src/app/e/[code]/settings/page.tsx`, `src/app/e/[code]/_components/MissionList.tsx`, `docs/USER_GUIDE.md`, `CHANGELOG.md`

**Interfaces:**
- Consumes: `daysToList`, `WEEKDAYS_ONLY`, `Duty.missions[].expired`.

- [ ] `MissionPlanFields`에 `defaultDays: number` prop, 월화수목금토일 순 토글(체크박스 `name="missionDays"`), 미리 보기 계산에 missionDays 포함, 하나도 안 고르면 안내 문구. 개설 기본 `WEEKDAYS_ONLY`, 설정은 저장값. 개설 폼 오류 후 값 유지(KEPT_FIELDS)에 요일 포함.
- [ ] `MissionList`: `expired`면 흐린 카드, 본문(있으면) + `지난 미션 · 하지 못했어요`, 완료한 것은 기존 표시 유지.
- [ ] USER_GUIDE와 CHANGELOG(Unreleased: 기능 2줄, 업데이트할 때: 기존 이벤트는 모든 요일) 갱신.
- [ ] `yarn lint`, `yarn tsc --noEmit`, `yarn test`, `yarn build` 통과. 커밋.

### Task 5: 로컬 Docker 배포와 확인
- [ ] Docker Desktop 확인(없으면 사용자 승인 후 설치). `.env` 작성(로컬용 비밀값), `docker compose up -d --build`, `http://localhost:3000` 응답 확인.
- [ ] Chrome 새 탭으로 열고, 이벤트를 만들어 요일 토글·미리 보기, 미션 목록을 함께 확인. 탭은 사용자가 닫으라고 할 때까지 유지.
