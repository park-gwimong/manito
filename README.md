# 마니또 (manito)

**한국어** | [English](README.en.md)

5~10명 모임이 며칠 동안 서로를 몰래 챙기는 마니또 놀이를 위한 웹 서비스입니다. 각자 한 사람을 맡고, 다른 참가자에게도 깜짝 선행을 할 수 있습니다. 받은 사람은 피드에 단서를 남기고, 챙긴 사람은 비밀 메모를 씁니다. 마지막 날에는 큰 화면에서 누가 누구를 챙겼는지 함께 확인합니다.

직접 서버에 올려 쓰는 셀프 호스팅 방식이고, Docker가 도는 서버 한 대면 충분합니다.

**[데모 둘러보기](https://manito.pabloair.com/dev)** · [사용 설명서](docs/USER_GUIDE.md) · [설치 및 배포](#배포) · [변경 기록](CHANGELOG.md)

데모에서는 PIN 없이 참가자를 바꿔 가며 둘러볼 수 있습니다. 발표를 직접 진행하려면 **마감** 샘플에서 개설자 **민지**로 들어가 `설정 → 결과 발표 시작`을 누르세요. 결과만 보려면 **발표 완료** 샘플에서 아무 이름이나 고르면 됩니다.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## 목차

- [무엇을 할 수 있나요](#무엇을-할-수-있나요)
- [진행 흐름](#진행-흐름)
- [점수와 시상](#점수와-시상)
- [결과 발표](#결과-발표)
- [기술 구성](#기술-구성)
- [빠른 시작](#빠른-시작)
- [환경변수](#환경변수)
- [배포](#배포)
- [프로젝트 구조](#프로젝트-구조)
- [기여하기](#기여하기)
- [보안](#보안)
- [라이선스](#라이선스)

## 무엇을 할 수 있나요

- **비밀 배정** — 시작할 때 서버가 전원을 하나의 고리(A→B→C→…→A)로 무작위 배정합니다. 개설자를 포함해 각자 `내 임무`에서 자신이 맡은 사람만 확인할 수 있습니다.
- **받은 사람이 쓰는 기록** — "책상에 커피가 놓여 있었어요" 같은 글을 받은 사람이 올리면 전원의 피드에 보입니다. 글에는 이모지 반응과 익명 댓글을 달 수 있습니다. 댓글 쓴 사람의 이름은 발표가 끝나면 공개됩니다.
- **마니또의 몰래 판정** — 글쓴이에게 배정된 마니또만 `내 임무`에서 `맞아요 / 제가 아니에요`로 답합니다. 피드에는 답변 여부만 표시되고, 발표 전까지 답의 내용은 답한 사람만 볼 수 있습니다.
- **몰래 한 일** — `내 임무 → 몰래 한 일`에서 `내가 맡은 사람` 또는 `다른 사람`을 선택해 메모를 남깁니다. 상대에게 알림이 가지 않고, 발표 전까지 작성자만 볼 수 있습니다. 다른 사람을 챙겨도 배정과 판정 권한은 바뀌지 않습니다.
- **자동 미션** — 개설자는 시작 전에 기본 미션 60개를 편집할 수 있습니다. `매일 1개`는 최대 3개 중 하나를 고르고, `이틀에 1개`와 `개수 직접 정하기`는 하나씩 지정해 보냅니다. 기본 요일은 월~금입니다. 미션은 도착한 날에만 할 수 있지만 개설자가 `설정 → 지난 미션`에서 마감까지 허용할 수 있습니다.
- **포인트와 모임 온도** — 순위에서 개인별 참여 포인트를, 홈에서 모임 전체의 활동량을 확인합니다. 판정과 메모에 따른 개인 보너스는 발표 때 공개합니다.
- **알림** — 미션 도착, 내 대상의 새 기록, 내 기록의 새 댓글, 마감과 발표를 웹 푸시로 알려 줍니다. 알림 글귀에는 사람 이름이 들어가지 않습니다. VAPID 키를 설정했을 때만 켜집니다.
- **개설자 도구** — 인원이 모이면 시작 시각 전에 바로 시작하고, 진행 중에 종료 일시를 바꾸거나 바로 마감할 수 있습니다. 진행 중에 빠진 사람을 내보내면 그 사람의 마니또가 대상을 이어받아 고리가 유지됩니다.
- **발표와 시상** — 한 사람씩 마니또를 공개하고, 마음 지도와 세 부문의 수상 이유, 최종 점수를 함께 봅니다.
- **샘플 둘러보기** — `DEMO_MODE=1`이면 누구나 샘플 이벤트로 기능을 미리 써 볼 수 있습니다. 실제 이벤트에는 닿지 않습니다.
- **앱 안 사용 설명서** — `/guide`에서 [사용 설명서](docs/USER_GUIDE.md)를 그대로 보여 줍니다.
- **휴대폰에 맞춘 화면** — 아래 탭 메뉴, 밝은·어두운 모드(기기 설정을 따름), 홈 화면에 추가해 앱처럼 쓰기를 지원합니다.

회원가입은 없습니다. 초대 링크로 들어와 이름과 4자리 PIN을 정하면 됩니다. 기기나 브라우저를 바꿔도 같은 이름과 PIN으로 다시 들어오면 이어집니다. 화면은 한국어, 시간대는 Asia/Seoul 고정이고 휴대폰 화면을 기준으로 만들었습니다(발표 화면만 큰 화면 기준).

## 진행 흐름

`준비 → 진행 → 마감 → 발표 완료`

| 단계 | 넘어가는 조건 | 할 수 있는 것 |
| --- | --- | --- |
| 준비 | 이벤트 개설 | 초대 링크로 입장, 개설자가 일정·미션 보내는 방식·미션 목록 수정 |
| 진행 | 시작 일시 도달 (자동) 또는 개설자의 `지금 시작하기` | 기록, 반응, 익명 댓글, 판정, 미션, 대상별 비밀 메모 |
| 마감 | 종료 일시 도달 (자동) 또는 개설자의 `지금 마감하기` | 내 마니또 추측. 개설자가 발표를 시작하면 추측이 잠기고 발표 화면이 열림 |
| 발표 완료 | 개설자가 `발표 끝내기`를 누름 | 전원이 관계 표, 사람별 이야기, 시상, 미션 목록, 점수 내역 열람 |

- 이벤트 개설(`/new`)은 서버에 설정한 관리 비밀번호(`ADMIN_PASSWORD`)를 아는 사람만 할 수 있습니다.
- 단계 전환, 미션 배달, 알림 발송은 서버가 1분마다 점검해 처리하므로, 아무도 접속하지 않아도 제때 넘어갑니다.
- 시작할 때 그때까지 입장한 사람으로 명단이 확정됩니다. 최소 인원은 4명이고, 모자라면 시작하지 않고 준비 단계에 머뭅니다.
- 한 서버에서 이벤트 여러 개를 동시에 운영할 수 있습니다.

화면별 사용법과 세부 규칙은 [사용 설명서](docs/USER_GUIDE.md)에서 확인하세요. 앱의 `/guide` 화면도 빌드할 때 이 문서로 만듭니다.

## 점수와 시상

**진행 중에는 기록과 미션만 개인 순위에 반영합니다.** 발표 때 나머지 보너스를 더해 최종 점수를 계산합니다.

| 공개 시점 | 활동 | 점수 | 받는 사람 |
| --- | --- | --- | --- |
| 진행 중 | 받은 마음 기록 | 건당 10점, 하루 3건까지 | 글쓴이 |
| 진행 중 | 미션 완료 | 건당 15점 | 미션을 완료한 사람 |
| 발표 때 | 마니또가 `맞아요`라고 답한 기록 | 건당 각 20점, 하루 3건까지 | 글쓴이와 마니또 각각 |
| 발표 때 | 기록에 `맞아요` 또는 `제가 아니에요`로 답하기 | 건당 5점, 하루 3건까지 | 답한 마니또 |
| 발표 때 | 몰래 한 일 메모 | 맡은 사람 하루 5점 + 다른 사람 하루 5점 | 메모 작성자 |
| 발표 때 | 내 마니또 맞히기 | 30점 | 배정된 마니또를 맞힌 사람 |

하루는 한국 시간 자정에 바뀝니다. 기록 관련 한도는 **답한 날이 아니라 글을 쓴 날**을 기준으로 항목별로 따로 계산합니다. 예를 들어 그날 첫 기록에 마니또가 `맞아요`라고 답하면 글쓴이는 30점(기록 10 + 적중 20), 마니또는 25점(인정 20 + 답변 5)을 받습니다.

**모임 온도**는 36.5℃에서 시작해 최대 100℃까지 오릅니다. 기록, 반응, 댓글, 완료한 미션, 마니또의 답변과 메모를 합산합니다. 메모는 누구를 몇 명 챙겼든 작성자별 하루 한 번만 온도에 반영합니다.

### 시상 기준

| 부문 | 선정 기준 | 동점일 때 먼저 보는 기준 |
| --- | --- | --- |
| 눈치왕 | 마니또가 `맞아요`라고 답한 기록을 가장 많이 쓴 사람 | 내 마니또 추측 성공 → 적중한 날짜 수 |
| 모두의 마니또 | 메모에 남긴 배정 외 대상 수가 가장 많은 사람 | 다른 사람을 챙긴 날짜 수 |
| 미션왕 | 미션을 가장 많이 완료한 사람 | 받은 미션 중 완료한 비율 |

예를 들어 하루에 맡은 사람과 다른 세 명을 챙겨 메모를 남기면 **개인 점수는 10점, 모임 온도는 활동 1회, 모두의 마니또는 3명**으로 집계합니다. 같은 사람을 여러 날 챙겨도 시상 인원은 한 명입니다.

표 순서대로 해당자가 있는 부문마다 한 명을 뽑습니다. 그래도 동점이면 아직 상을 받지 않은 사람, 해당 수에 먼저 도달한 사람, 먼저 참가한 사람 순입니다. 시상에는 점수의 하루 한도를 적용하지 않으며, 수상 자체에 추가 점수는 없습니다.

## 결과 발표

마감 후 개설자가 큰 화면에서 `설정 → 결과 발표 시작`을 누릅니다. 참가자가 모두 추측을 마쳤는지 먼저 확인하세요. **발표를 시작하면 추측을 바꿀 수 없습니다.**

1. **우리의 시간** — 모임 온도와 기록, 완료한 미션, 몰래 한 일의 수를 확인합니다.
2. **마니또 추리와 공개** — 받은 기록과 추측을 먼저 보고, 다음 장에서 실제 마니또와 메모를 공개합니다. 추측은 틀렸지만 그 사람도 몰래 챙겨 줬다면 따로 알려 줍니다.
3. **마음 지도** — 실선은 배정, 점선은 배정 외 선행입니다. 이름을 누르면 그 사람이 챙긴 상대를 확인할 수 있습니다. 13명부터는 목록으로 표시합니다.
4. **시상과 점수 합산** — 수상 이유를 보여 준 뒤 참여 → 마음 주고받기 → 몰래 한 일 → 추측 순으로 점수를 더합니다. 최종 상위 3명과 3위 동점자를 함께 보여 줍니다.
5. **발표 끝내기** — 참가자 각자의 기기에서 관계 표, 전체 기록과 메모, 미션 목록, 개인별 점수 내역이 열립니다.

오른쪽 위에서 `전체 화면`으로 전환할 수 있습니다. 본문 클릭, 방향키, 스페이스바 또는 화면 아래 버튼으로 장을 넘깁니다. `발표 화면 나가기`를 누르면 설정에서 보던 장부터 이어 갈 수 있습니다.

## 기술 구성

- [Next.js](https://nextjs.org/) 16 (App Router, Server Actions), React 19, Tailwind CSS 4
- PostgreSQL 16, [Drizzle ORM](https://orm.drizzle.team/)
- 알림: Web Push([web-push](https://github.com/web-push-libs/web-push))와 서비스 워커
- 글꼴: [Pretendard](https://github.com/orioncactus/pretendard). 설명서 화면은 [marked](https://marked.js.org/)로 Markdown을 변환
- 테스트: Vitest + [PGlite](https://pglite.dev/) (별도 DB 없이 실행)
- 배포: Docker Compose, 리버스 프록시는 Caddy 권장

## 빠른 시작

Node.js 24 이상과 Yarn 1.x만 있으면 됩니다. Docker도 PostgreSQL도 필요 없습니다.

```bash
git clone https://github.com/park-gwimong/manito.git
cd manito
yarn install
yarn dev
```

http://localhost:3000/dev 를 엽니다.

개발 서버는 `DATABASE_URL`이 없으면 내장 DB([PGlite](https://pglite.dev/))를 `.local/pgdata`에 만들어 쓰고, 처음 켤 때 단계별 샘플 이벤트 4개를 넣어 둡니다. `.env` 없이도 동작합니다(관리 비밀번호는 `admin`, 세션 키는 개발용 기본값).

### 둘러보기 화면 (`/dev`)

개발 서버의 `/dev`는 **연결된 DB의 모든 이벤트**에서 배정표를 보여 주고 PIN 없이 입장할 수 있게 합니다. 개발용 DB만 연결하세요. 운영에서는 기본으로 404이고, `DEMO_MODE=1`을 넣으면 샘플 이벤트만 다룹니다([운영에서 둘러보기 켜기](#운영에서-둘러보기-켜기)).

- 준비, 진행, 마감, 발표 완료 단계의 샘플 이벤트가 하나씩 있고, 6명(민지 · 준호 · 서연 · 도윤 · 하은 · 지우)이 참여하고 있습니다. 민지가 개설자입니다.
- 이름을 누르면 PIN 없이 그 사람으로 들어갑니다. 여러 사람의 화면을 번갈아 볼 수 있습니다. 로그인 화면을 직접 써 보려면 PIN은 모두 `0000`입니다.
- 판정 버튼은 글쓴이의 마니또에게만 보이므로, 누구로 들어가야 하는지 배정표에서 확인합니다.

| 샘플 단계 | 확인해 보기 |
| --- | --- |
| 준비 | 민지로 들어가 미션 요일과 지난 미션 허용 여부를 바꿔 봅니다. |
| 진행 | `내 임무 → 몰래 한 일 → 다른 사람`에서 메모를 남기고, 상대방으로 들어가 발표 전에는 메모가 보이지 않는지 확인합니다. |
| 마감 | 민지로 발표를 시작해 추측한 사람이 실제로도 챙겨 준 사례를 보고, 마음 지도에서 이름을 눌러 봅니다. |
| 발표 완료 | 관계 표에서 배정(●)과 추가 선행(♥)을 비교하고, 시상 근거와 점수 내역을 확인합니다. |

개발용 샘플은 시간이 지나면 다음 단계로 넘어갑니다. 내장 DB를 초기화하려면 개발 서버를 끄고 아래 명령을 실행한 뒤 다시 켜세요. **`yarn dev:reset`은 샘플뿐 아니라 직접 만든 로컬 이벤트와 개발용 알림 키를 포함한 `.local/` 전체를 삭제합니다.** 외부 PostgreSQL은 초기화하지 않습니다.

```bash
yarn dev:reset
```

### 운영에서 둘러보기 켜기

서버의 `.env`에 `DEMO_MODE=1`을 넣고 앱을 다시 띄우면 운영에서도 `/dev`가 열리고, 첫 화면에 둘러보기 링크가 생깁니다.

- 샘플 이벤트 4개를 서버가 직접 만들고, 하루에 한 번 지우고 다시 만듭니다. 샘플에는 표시(`events.demo_seeded_at`)가 붙습니다.
- 표시가 있는 이벤트만 화면에 나오고, PIN 없이 들어가기도 그 이벤트에만 됩니다. 실제 이벤트의 배정은 보이지 않습니다.
- 주소를 아는 사람은 누구나 샘플에 들어가 글을 쓸 수 있습니다. 쓴 글은 다음에 새로 만들 때 사라집니다.
- 관리 비밀번호는 이 화면에 나오지 않습니다.
- 끄려면 `DEMO_MODE`를 지우고 다시 띄웁니다. 남은 샘플 이벤트는 초대 링크로만 열립니다.

### PostgreSQL로 개발하기

내장 DB 대신 별도의 개발용 PostgreSQL을 쓰는 방법입니다. `.env`에 `DATABASE_URL`을 넣으면 개발 서버가 그 DB에 마이그레이션을 적용하고, 이벤트가 하나도 없으면 같은 샘플을 넣습니다(`DEV_SEED=0`이면 넣지 않습니다).

배포용 `docker-compose.yml`은 DB 포트를 호스트에 열지 않으므로 로컬용 파일을 하나 만들어 함께 씁니다.

```yaml
# docker-compose.local.yml (커밋하지 마세요)
services:
  db:
    ports:
      - "127.0.0.1:5432:5432"
```

```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.local.yml up db -d
yarn dev
```

샘플 이벤트를 더 만들려면 `yarn seed:demo <preparing|active|closed|revealed>`를 실행합니다. `DATABASE_URL`의 DB에 이벤트 하나를 추가하고 초대 링크 경로를 출력합니다.

### 테스트와 검사

```bash
yarn lint
yarn test            # 규칙, 마이그레이션, 화면 로직 테스트 (PGlite, 별도 DB 불필요)
yarn build
yarn tsc --noEmit
```

`PageProps`, `LayoutProps` 같은 라우트 타입은 `yarn next typegen`(또는 빌드)이 만들어 줍니다. 새로 clone한 직후에 `tsc`만 실행하면 이 타입을 찾지 못해 실패합니다.

## 환경변수

| 이름 | 설명 |
| --- | --- |
| `DATABASE_URL` | 앱이 접속할 PostgreSQL 주소. Docker Compose에서는 `POSTGRES_*` 값으로 자동 구성되어 이 값을 덮어씁니다. 개발 서버에서는 비워 두면 내장 DB를 씁니다. |
| `SESSION_SECRET` | 세션 쿠키 서명 키. 길고 무작위인 문자열이어야 합니다(`openssl rand -base64 48`). 바꾸면 모든 사용자가 로그아웃됩니다. |
| `ADMIN_PASSWORD` | 이벤트 개설(`/new`)과 개설자 PIN 초기화에 쓰는 관리 비밀번호 |
| `POSTGRES_USER` / `POSTGRES_PASSWORD` / `POSTGRES_DB` | Compose가 만드는 DB 설정. 비밀번호는 URL에 들어가므로 영문·숫자만 쓰세요(`openssl rand -hex 24`). |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | 웹 푸시 알림용 키 한 쌍(`npx web-push generate-vapid-keys`). 둘 다 있어야 알림 기능이 켜지고, 없으면 알림 칸이 화면에 나오지 않습니다. 개발 서버는 없으면 `.local/vapid.json`에 만들어 씁니다. 바꾸면 기존에 알림을 켠 기기는 다시 켜야 합니다. |
| `VAPID_SUBJECT` | 푸시 서비스가 운영자에게 연락할 주소. `mailto:you@example.com` 또는 `https://` 주소. 알림을 쓴다면 실제 연락처로 설정하세요. |
| `APP_PORT` | 앱을 공개할 호스트 포트(기본 `3000`). 루프백(`127.0.0.1`)에만 열립니다. |
| `DEMO_MODE` | `1`이면 운영에서도 샘플 둘러보기(`/dev`)를 엽니다. 샘플 이벤트만 다루며 하루에 한 번 새로 만듭니다. 기본은 꺼짐. |
| `DEV_SEED` | 개발 서버 전용. `0`이면 샘플 이벤트를 넣지 않습니다. |

## 배포

Docker가 설치된 리눅스 서버 한 대와 그 서버를 가리키는 도메인이 필요합니다. 클라우드 종류는 가리지 않습니다. 메모리 2GB 정도면 실행에는 충분하지만, 서버에서 직접 이미지를 빌드하려면 디스크 여유가 5GB 이상 있어야 합니다.

**반드시 HTTPS로 서비스해야 합니다.** 운영 환경에서는 세션 쿠키에 `secure` 속성이 붙기 때문에, 일반 HTTP로 접속하면 브라우저가 쿠키를 저장하지 않아 로그인이 오류 없이 조용히 실패합니다.

1. **방화벽** — 인바운드 TCP 80, 443을 엽니다. SSH(22)는 관리하는 IP로 제한하고, 3000과 5432는 열지 않습니다.

2. **Docker 설치** — Docker Engine과 Compose 플러그인을 설치합니다. ([공식 설치 문서](https://docs.docker.com/engine/install/))

3. **`.env` 작성** — 저장소를 clone하고 비밀값 세 개를 새로 만들어 넣습니다. 서비스가 인터넷에 공개되고 `ADMIN_PASSWORD`가 이벤트 개설을 지키므로, `change-me` 같은 예시 값을 그대로 쓰면 안 됩니다. (`POSTGRES_PASSWORD`는 비어 있는 경우만 compose가 막으므로 `change-me`도 통과해 버립니다.)

   ```bash
   git clone https://github.com/park-gwimong/manito.git && cd manito
   cp .env.example .env && chmod 600 .env
   sed -i "s|^SESSION_SECRET=.*|SESSION_SECRET=$(openssl rand -base64 48)|" .env
   sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 24)|" .env
   sed -i "s|^ADMIN_PASSWORD=.*|ADMIN_PASSWORD=$(openssl rand -hex 12)|" .env
   grep -n "change-me" .env | grep -v DATABASE_URL    # 아무것도 나오지 않아야 합니다
   grep ADMIN_PASSWORD .env    # 개설할 때 쓸 비밀번호이니 따로 적어 두세요
   ```

   `DATABASE_URL`은 compose가 `POSTGRES_*`로 다시 만들므로 운영에서는 쓰이지 않습니다(그래서 위 확인 명령은 이 줄을 빼고 봅니다).

4. **실행** — 아래 두 방법 중 하나를 고릅니다. 어느 쪽이든 앱은 시작할 때 마이그레이션을 먼저 적용하고, 실패하면 서버가 뜨지 않습니다(`docker compose logs app`으로 확인).

   **방법 A: 서버에서 빌드**

   ```bash
   docker compose up -d --build
   ```

   **방법 B: 다른 PC에서 빌드해 이미지만 전송** — 서버 디스크나 메모리가 작을 때 씁니다. 빌드하는 PC에서:

   ```bash
   TAG=$(git rev-parse --short HEAD)
   docker build --platform linux/amd64 -t manito:$TAG .
   docker save manito:$TAG | gzip | ssh <사용자>@<서버> 'gunzip | docker load'
   ```

   서버의 저장소 폴더에 `docker-compose.override.yml`을 만들어 그 이미지를 쓰게 합니다(`<TAG>`는 위에서 만든 태그).

   ```yaml
   services:
     app:
       image: manito:<TAG>
       pull_policy: never
   ```

   ```bash
   docker compose up -d --no-build
   ```

   DB는 이름 있는 볼륨(`pgdata`)에 저장되며 외부로 포트를 공개하지 않습니다. 앱은 호스트의 루프백 주소 `127.0.0.1:3000`으로만 열리므로, 바깥에서는 아래 리버스 프록시를 통해서만 접속할 수 있습니다.

5. **리버스 프록시와 HTTPS** — Caddy를 권장합니다. 설치하고(`apt install caddy`) `/etc/caddy/Caddyfile`을 다음처럼 작성하면 인증서를 자동으로 발급·갱신합니다.

   ```caddyfile
   manito.example.com {
       reverse_proxy localhost:3000
   }
   ```

   ```bash
   sudo systemctl reload caddy
   ```

### 업데이트

앱이 시작할 때 새 마이그레이션을 자동으로 적용합니다. 업데이트 전에 [변경 기록](CHANGELOG.md)을 확인하고 DB를 [백업](#백업)하세요.

- **방법 A(서버에서 빌드)**: 서버의 저장소 폴더에서 `git fetch origin && bash scripts/deploy.sh`를 실행합니다. 스크립트가 DB를 백업한 뒤 `origin/main`으로 코드를 갱신하고 앱만 다시 빌드합니다.
- **방법 B(이미지 전송)**: 새 태그로 이미지를 빌드해 전송하고, `docker-compose.override.yml`의 태그를 바꾼 뒤 `docker compose up -d --no-build`를 실행합니다.

> **모두의 마니또 도입 시점의 기존 이벤트**: [마이그레이션 0009](drizzle/0009_everyone_manito.sql)는 기존 메모에 당시 맡은 사람을 수신자로 채웁니다. 준비·진행 중인 이벤트에는 새 규칙을 적용합니다. 이미 마감했거나 발표한 이벤트는 이전 점수·시상·온도 규칙을 유지합니다.

> **저장소 이름이 `manito-web`에서 `manito`로 바뀌었습니다.** 예전 이름으로 clone한 서버도 GitHub가 새 주소로 이어 주지만, `git remote set-url origin https://github.com/park-gwimong/manito.git`으로 바꿔 두세요. 서버의 저장소 폴더(`manito-web`) 이름은 **바꾸지 마세요.** Compose는 폴더 이름으로 볼륨 이름(`manito-web_pgdata`)을 정하므로, 폴더 이름을 바꾸면 빈 DB가 새로 만들어집니다. 꼭 바꿔야 한다면 `.env`에 `COMPOSE_PROJECT_NAME=manito-web`을 넣어 예전 볼륨을 계속 쓰게 하세요.

방법 B를 쓰면 이전 이미지가 서버에 쌓입니다. 되돌릴 때 쓸 바로 이전 것만 남기고 `docker rmi manito:<옛 태그>`로 지워 주세요.

### 배포 파이프라인 (GitHub Actions)

> **현재 검사와 배포는 자동으로 실행되지 않습니다.** 검사는 Actions 탭의 **검사 → Run workflow**로 실행할 수 있습니다. PR과 `main` 푸시 때 자동 검사하려면 `ci.yml`의 `on:`에 `pull_request:`와 `push:`를 되살리세요. 배포 워크플로는 비활성 상태입니다. 사용하려면 **배포 → Enable workflow**를 누르거나 `gh workflow enable deploy.yml`을 실행하세요.

방법 A로 설치한 서버라면 GitHub에서 버튼으로 배포할 수 있습니다. Actions 탭의 **배포 → Run workflow**를 누르면 `.github/workflows/deploy.yml`이 `main`의 최신 커밋을 검사(lint·테스트·빌드·타입)하고, 승인을 받은 뒤 SSH로 서버에 접속해 `scripts/deploy.sh`를 실행합니다. 아래 Secrets를 등록한 저장소에서만 동작하며, 등록하지 않았다면 쓰지 않아도 됩니다. 이 스크립트는 다음 순서로 동작합니다.

1. DB를 저장소 폴더의 `backups/`에 백업합니다(최근 14개 보관). 백업이 실패하면 배포하지 않습니다.
2. 검사를 통과한 커밋으로 `git merge --ff-only` 합니다.
3. `app` 서비스만 다시 빌드해 띄웁니다. DB 컨테이너와 `pgdata` 볼륨은 건드리지 않습니다.
4. `127.0.0.1:$APP_PORT`가 2분 안에 응답하는지 확인합니다. 응답이 없으면 로그와 되돌리는 명령을 출력하고 실패로 끝납니다. 자동으로 되돌리지는 않습니다.

**설정 방법**

1. **배포 전용 키 만들기** — 내 PC에서 만들고, 공개 키를 서버 사용자의 `~/.ssh/authorized_keys`에 넣습니다. 이 사용자는 저장소 폴더에 쓸 수 있고 `docker` 그룹에 속해 있어야 합니다.

   ```bash
   ssh-keygen -t ed25519 -N "" -C manito-deploy -f manito-deploy
   ssh-copy-id -i manito-deploy.pub <사용자>@<서버>
   ```

2. **호스트 키 확인** — 서버의 공개 호스트 키를 받아 둡니다. 서버에서 `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`로 본 지문과 같은지 확인하세요.

   ```bash
   ssh-keyscan -p 22 <서버> > known_hosts && ssh-keygen -lf known_hosts
   ```

3. **Secrets 등록** — GitHub 저장소의 Settings → Secrets and variables → Actions에 넣습니다.

   | 이름 | 값 |
   |---|---|
   | `DEPLOY_HOST` | 서버 주소 |
   | `DEPLOY_USER` | SSH 사용자 |
   | `DEPLOY_SSH_KEY` | `manito-deploy` 파일 내용(개인 키) |
   | `DEPLOY_KNOWN_HOSTS` | `known_hosts` 파일 내용 |
   | `DEPLOY_PATH` | 서버의 저장소 폴더 절대 경로 (예: `/home/ubuntu/manito`) |
   | `DEPLOY_PORT` | SSH 포트. 22면 넣지 않아도 됩니다 |

   등록한 뒤 내 PC의 `manito-deploy` 개인 키는 지워도 됩니다.

4. **승인 버튼 켜기** — Settings → Environments → `production`(첫 실행 뒤 자동으로 생기며, 미리 만들어도 됩니다)에서 **Required reviewers**에 본인을 넣습니다. 그러면 검사가 끝난 뒤 Actions 화면에서 **Review deployments → Approve**를 눌러야 배포가 시작됩니다. 이벤트 진행 중에 실수로 배포되는 것을 막아 줍니다.

### 백업

```bash
# 백업
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' > manito-$(date +%F).sql
# 복원 (빈 DB에)
docker compose exec -T db sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"' < manito-2026-01-01.sql
```

이벤트 기간에는 cron으로 매일 실행하고 서버 밖에 사본을 보관하세요.

## 프로젝트 구조

```
src/
  app/              화면과 Server Action (Next.js App Router)
    _components/    여러 화면이 함께 쓰는 부품 (버튼, 입력 칸, 미션 보내는 방식 고르기)
    new/            이벤트 개설
    dev/            둘러보기 화면 (개발 서버, 또는 운영에서 DEMO_MODE=1일 때)
    guide/          앱 안 사용 설명서
    e/[code]/       이벤트 홈(피드), duty(내 임무), rank(순위),
                    settings(개설자 설정), present(발표), result(결과)
      _components/  발표 진행(SlideDeck), 개인별 공개(StorySlides),
                    마음 지도(HeartMap), 점수 합산(ScoreRace), 전체 결과(ResultView)
    manifest.ts     홈 화면에 추가할 때 쓰는 앱 정보
  domain/           규칙이 모여 있는 곳: 배정, 기록, 판정, 미션, 포인트, 발표
    views.ts        "보는 사람 기준" 조회. 화면에 내려가는 데이터는 여기서 걸러집니다
    records.ts      받은 기록, 반응, 댓글, 마니또 판정, 대상별 비밀 메모
    reveal.ts       공개 권한 확인, 사람별 이야기, 관계 표와 시상 근거 집계
    mission-plan.ts 미션이 언제 도착하는지 (매일, 이틀, 개수 직접 정하기)
    scoring.ts      참여 포인트, 최종 점수와 그 내역, 모임 온도
    awards.ts       시상 부문과 동점일 때 한 명을 정하는 순서
    notifications.ts  보낼 알림을 쌓고 꺼내는 곳
    constants.ts    포인트, 온도, PIN 잠금 같은 조정 가능한 값
  db/               Drizzle 스키마와 DB 연결
  dev/              내장 DB 준비(개발 서버 전용), 샘플 데이터, 둘러보기 화면 데이터
  lib/              세션, 액션 래퍼, 표시 형식, 알림 발송(push.ts), 1분마다 도는 점검(scheduler.ts)
  instrumentation.ts  서버 시작 시 마이그레이션 적용과 점검 시작 (개발 서버에서는 샘플 준비)
public/             서비스 워커(sw.js)와 앱 아이콘
drizzle/            마이그레이션 SQL
scripts/            샘플 이벤트 추가, 운영 서버 배포(deploy.sh)
.github/workflows/  검사(ci.yml, 수동 실행)와 배포(deploy.yml, 비활성)
docs/               사용 설명서(USER_GUIDE.md), 설계 기록(design/)
```

화면(`src/app`)은 DB 스키마를 직접 읽지 않고 `src/domain`의 함수만 호출합니다. 비밀 정보가 화면으로 새지 않게 하는 경계이므로 유지해 주세요.

## 기여하기

이슈와 Pull Request를 환영합니다. 개발 환경, PR 전에 확인할 것, 커밋 규칙은 [CONTRIBUTING.md](CONTRIBUTING.md)에 있습니다. 참여하는 모든 분은 [행동 강령](CODE_OF_CONDUCT.md)을 따릅니다.

이 서비스에서 가장 중요한 것은 **발표 전에 배정과 판정 결과가 새지 않는 것**입니다. 화면, 응답 데이터, 오류 메시지, 점수가 오르는 시점 어느 쪽으로도 드러나지 않는지 살펴 주세요.

## 보안

배정이나 판정 결과가 노출되는 문제, 인증 우회 같은 취약점은 공개 이슈로 올리지 말고 GitHub의 [비공개 취약점 신고](https://github.com/park-gwimong/manito/security/advisories/new)로 알려 주세요. 자세한 내용은 [SECURITY.md](SECURITY.md)에 있습니다.

## 라이선스

[MIT](LICENSE)
