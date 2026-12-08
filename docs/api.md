# API 명세서

신청 기능의 API 세 개를 호출하는 쪽(화면, 다른 서비스)이 알아야 할 규격만 모은 문서입니다. 이 규격으로 정한 이유는 [design.md](./design.md) 5장과 [결정 기록](./decisions.md)의 D 번호에 있습니다. 어떤 요구사항을 맡는지는 [요구사항 정의서](./requirements.md)의 FR 번호로 적었습니다.

## 목차

1. [공통 사항](#1-공통-사항)
2. [값 목록](#2-값-목록)
3. [신청 `POST /api/applications`](#3-신청-post-apiapplications)
4. [취소 `POST /api/applications/cancel`](#4-취소-post-apiapplicationscancel)
5. [남은 자리 조회 `GET /api/sessions`](#5-남은-자리-조회-get-apisessions)
6. [호출 흐름](#6-호출-흐름)

## 1. 공통 사항

### 기본 주소

```
https://cheonjimun-event-three.vercel.app
```

### 요청

| 항목 | 값 |
|---|---|
| 본문 형식 | JSON. `Content-Type: application/json` |
| 인증 | 없음. 신청 취소는 신청 번호와 이메일 둘 다 맞아야 하는 것으로 본인을 확인합니다 |
| 개인정보 | 신청 번호와 이메일은 주소(쿼리)가 아니라 본문에 담습니다. 주소는 서버 접속 기록에 남기 때문입니다(D35) |

### 실패 응답 형식

실패 응답은 세 API 모두 한 가지 형식입니다(D6).

```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "적은 내용을 다시 확인해 주세요.",
    "fields": { "email": "이메일 형식이 올바르지 않아요." }
  }
}
```

| 칸 | 늘 있음 | 뜻 |
|---|---|---|
| `code` | 예 | 상황을 구분하는 오류 코드. 화면은 상태 코드가 아니라 이 값으로 분기합니다 |
| `message` | 예 | 사용자에게 그대로 보여 줄 수 있는 문장 |
| `fields` | 아니오 | 칸 이름과 그 칸의 오류 문장. `VALIDATION_FAILED`에서 가리킬 칸이 있을 때만 붙습니다 |

- 상태 코드는 입력이 틀리면 400, 입력은 맞지만 규칙에 걸리면 409, 찾는 신청이 없으면 404, 서버 오류는 500입니다.
- 서버 오류의 실제 내용은 서버 기록에만 남기고 응답에는 넣지 않습니다.
- 오류 문장은 [design-landing.md](./design-landing.md) 3장의 오류 문구 표가 원본입니다. 코드에서는 `lib/applications/errors.ts`와 `lib/applications/schema.ts`에 있습니다.

## 2. 값 목록

### 학년 `grade`

| 값 | 뜻 |
|---|---|
| `high1` | 2027년 3월 기준 고1 |
| `high2` | 2027년 3월 기준 고2 |
| `high3` | 2027년 3월 기준 고3 |

### 회차 `sessionId`

회차 날짜를 그대로 회차 ID로 씁니다. 회차마다 정원은 30명입니다.

| 값 | 진단 날짜 |
|---|---|
| `2027-01-09` | 2027년 1월 9일 (토) |
| `2027-01-16` | 2027년 1월 16일 (토) |
| `2027-01-23` | 2027년 1월 23일 (토) |

### 신청 기간 판정 `period`

신청 기간은 한국 시간 2026-12-01 0시부터 2027-01-06 23:59:59까지입니다(D29).

| 값 | 뜻 |
|---|---|
| `notStarted` | 신청 기간 전 |
| `open` | 신청 기간 안 |
| `closed` | 신청 기간 뒤 |

### 오류 코드

| 코드 | 상태 | 신청 | 취소 | 뜻 |
|---|---|---|---|---|
| `INVALID_JSON` | 400 | O | O | 본문이 JSON이 아님 |
| `VALIDATION_FAILED` | 400 | O | O | 칸 규칙 위반. `fields`에 칸별 문장 |
| `APPLICATION_NOT_FOUND` | 404 | | O | 신청 번호가 없거나 이메일이 맞지 않음. 두 경우의 응답이 글자까지 같습니다 |
| `DUPLICATE_APPLICATION` | 409 | O | | 같은 이메일로 이미 신청함 |
| `SESSION_FULL` | 409 | O | | 고른 회차의 정원이 다 참 |
| `ALREADY_CANCELLED` | 409 | | O | 이미 취소한 신청 |
| `APPLICATION_CLOSED` | 409 | O | O | 신청 기간이 아님. 신청과 취소의 문장은 다릅니다 |
| `INTERNAL_ERROR` | 500 | O | O | 예상하지 못한 서버 오류. 남은 자리 조회도 이 코드를 씁니다 |

## 3. 신청 `POST /api/applications`

신청 하나를 만듭니다. FR-11~FR-16을 맡고, 신청 폼 화면의 FR-17~FR-19가 이 응답을 받아 씁니다.

### 요청 본문

| 칸 | 형식 | 필수 | 규칙 |
|---|---|---|---|
| `name` | 문자열 | 예 | 앞뒤 공백을 지운 뒤 1~20자 |
| `email` | 문자열 | 예 | 앞뒤 공백을 지우고 소문자로 바꾼 뒤 이메일 형식 |
| `grade` | 문자열 | 예 | 값 목록의 학년 셋 중 하나 |
| `sessionId` | 문자열 | 예 | 값 목록의 회차 셋 중 하나 |
| `agreedToPrivacy` | 참거짓 | 예 | `true`만 받음. 개인정보 수집, 이용 동의 |
| `isAge14OrOver` | 참거짓 | 예 | `true`만 받음. 만 14세 이상 확인(D75) |
| `agreedToMarketing` | 참거짓 | 아니오 | 보내지 않으면 `false`. 마케팅 목적 개인정보 수집, 이용 동의(D80) |
| `agreedToAdvertising` | 참거짓 | 아니오 | 보내지 않으면 `false`. 광고성 정보 수신 동의(D80) |

표에 없는 칸은 버립니다.

```json
{
  "name": "김천지",
  "email": "student@example.com",
  "grade": "high2",
  "sessionId": "2027-01-09",
  "agreedToPrivacy": true,
  "isAge14OrOver": true,
  "agreedToMarketing": false,
  "agreedToAdvertising": false
}
```

### 성공 응답 `201 Created`

| 칸 | 형식 | 뜻 |
|---|---|---|
| `applicationId` | 문자열 | 신청 번호. `app_` 뒤에 UUID가 붙습니다. 취소할 때 씁니다 |
| `sessionId` | 문자열 | 신청한 회차 |
| `createdAt` | 문자열 | 신청 시각(ISO 8601, UTC) |

```json
{
  "applicationId": "app_0b9c1f42-7a3e-4d58-9f61-2c8ab5e4d017",
  "sessionId": "2027-01-09",
  "createdAt": "2026-12-20T09:00:00.000Z"
}
```

이름과 이메일은 응답에 다시 싣지 않습니다.

### 실패 응답

| 상황 | 상태 | 코드 |
|---|---|---|
| 본문이 JSON이 아님 | 400 | `INVALID_JSON` |
| 칸 규칙 위반 | 400 | `VALIDATION_FAILED` |
| 신청 기간이 아님 | 409 | `APPLICATION_CLOSED` |
| 같은 이메일로 이미 신청함(회차가 달라도, 취소한 신청은 빼고 셈) | 409 | `DUPLICATE_APPLICATION` |
| 고른 회차 정원이 다 참 | 409 | `SESSION_FULL` |
| 서버 오류 | 500 | `INTERNAL_ERROR` |

### 확인 순서

409에 여러 개가 함께 걸리면 아래 순서에서 처음 걸린 것 하나를 돌려줍니다.

```
JSON 읽기 → 칸 규칙 → 신청 기간 → 중복 → 정원 → 저장
  400         400        409        409    409    201
```

마지막 한 자리에 동시에 요청이 와도 한 건만 201이고 나머지는 `SESSION_FULL`입니다(D52).

## 4. 취소 `POST /api/applications/cancel`

신청 하나를 취소합니다. FR-21~FR-23을 맡습니다. 신청 번호를 주소에 넣는 `DELETE /api/applications/{번호}` 모양을 쓰지 않은 이유는 이 문서 1장 "요청" 표의 "개인정보" 줄과 같습니다.

### 요청 본문

| 칸 | 형식 | 필수 | 규칙 |
|---|---|---|---|
| `applicationId` | 문자열 | 예 | 앞뒤 공백을 지운 뒤 `app_` + UUID 모양. 대소문자는 바꾸지 않고 저장된 번호와 글자 그대로 비교합니다 |
| `email` | 문자열 | 예 | 신청 때와 같은 규칙 |

```json
{ "applicationId": "app_0b9c1f42-7a3e-4d58-9f61-2c8ab5e4d017", "email": "student@example.com" }
```

### 성공 응답 `200 OK`

| 칸 | 형식 | 뜻 |
|---|---|---|
| `applicationId` | 문자열 | 취소한 신청 번호 |
| `sessionId` | 문자열 | 취소한 회차 |
| `cancelledAt` | 문자열 | 취소 시각(ISO 8601, UTC) |

```json
{
  "applicationId": "app_0b9c1f42-7a3e-4d58-9f61-2c8ab5e4d017",
  "sessionId": "2027-01-09",
  "cancelledAt": "2026-12-21T05:00:00.000Z"
}
```

취소한 신청은 지우지 않고 취소 시각만 적습니다. 자리는 그 회차에 돌아오고, 같은 이메일로 다시 신청할 수 있습니다.

### 실패 응답

| 상황 | 상태 | 코드 |
|---|---|---|
| 본문이 JSON이 아님 | 400 | `INVALID_JSON` |
| 칸 규칙 위반 | 400 | `VALIDATION_FAILED` |
| 신청 기간이 아님 | 409 | `APPLICATION_CLOSED` |
| 신청 번호가 없거나 이메일이 맞지 않음 | 404 | `APPLICATION_NOT_FOUND` |
| 이미 취소한 신청 | 409 | `ALREADY_CANCELLED` |
| 서버 오류 | 500 | `INTERNAL_ERROR` |

### 확인 순서

```
JSON 읽기 → 칸 규칙 → 신청 기간 → 번호와 이메일로 찾기 → 이미 취소됐는지 → 취소 표시
  400         400        409          404                   409              200
```

신청 기간을 번호보다 먼저 봅니다. 그래서 기간이 지난 뒤에는 어떤 번호를 보내도 번호가 있는지 알 수 없습니다.

## 5. 남은 자리 조회 `GET /api/sessions`

회차마다 남은 자리와 신청 기간 판정을 돌려줍니다. FR-04, FR-25를 맡습니다. 요청 본문은 없습니다.

### 성공 응답 `200 OK`

| 칸 | 형식 | 뜻 |
|---|---|---|
| `period` | 문자열 | 값 목록의 신청 기간 판정 |
| `remaining` | 객체 | 회차 ID마다 남은 자리 수. 취소한 신청은 빼고 셉니다 |

```json
{ "period": "open", "remaining": { "2027-01-09": 8, "2027-01-16": 19, "2027-01-23": 30 } }
```

- 응답 머리글에 `Cache-Control: no-store`가 붙어, 브라우저와 Vercel이 응답을 저장하지 않습니다(D67).
- 정원(30)은 응답에 없습니다. 화면은 `lib/applications/event.ts`의 `SESSION_CAPACITY`를 씁니다.
- 실패는 500 `INTERNAL_ERROR` 하나입니다. 화면은 조회가 실패하면 오류를 띄우지 않고 서버가 처음 그린 값을 그대로 둡니다(FR-04).

## 6. 호출 흐름

신청 폼 화면이 세 API를 부르는 순서입니다.

```mermaid
sequenceDiagram
    actor 학생
    participant 화면 as 신청 폼 (브라우저)
    participant API as 서버 API
    participant 저장소 as 서버 메모리 저장소

    학생->>화면: 페이지 열기
    화면->>API: GET /api/sessions
    API->>저장소: 회차마다 신청 수 세기
    API-->>화면: 200 period, remaining
    화면-->>학생: 남은 자리와 마감 회차 표시

    학생->>화면: 칸을 채우고 신청하기
    화면->>화면: 같은 Zod 규칙으로 먼저 검사
    alt 칸이 틀림
        화면-->>학생: 칸 아래 문구, 첫 오류 칸으로 초점 이동
    else 칸이 맞음
        화면->>API: POST /api/applications
        API->>API: 칸 규칙, 기간, 중복, 정원 확인
        alt 통과
            API->>저장소: 신청 저장
            API-->>화면: 201 applicationId
            화면-->>학생: 신청 완료 화면과 신청 번호
        else SESSION_FULL
            API-->>화면: 409 SESSION_FULL
            화면-->>학생: 그 회차를 바로 마감으로 바꾸고 다른 회차 안내
            화면->>API: GET /api/sessions 한 번 더
            API-->>화면: 200 remaining
            화면-->>학생: 다른 회차의 남은 자리를 맞춤(그 회차는 마감 그대로)
        else 그 밖의 오류
            API-->>화면: 400, 409, 500
            화면-->>학생: 오류 문구
        end
    end
```
