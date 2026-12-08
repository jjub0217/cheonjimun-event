import { SESSION_IDS, type SessionId } from "@/lib/applications/event";
import type { ErrorCode } from "@/lib/applications/errors";
import type { Grade } from "@/lib/applications/schema";
import type { PeriodStatus } from "@/lib/applications/service";
import { sessionDay } from "./schedule-data";

// 6구역 신청 폼에 쓰는 값과 규칙(design-landing.md 3장 6구역, plan.md 3-6).
// 서버 코드를 부르지 않아서 브라우저와 서버 양쪽에서 쓸 수 있다.

// 학년 보기. 화면 글자는 천지문 앱 가입 화면과 같다(D30).
export const GRADE_OPTIONS: { value: Grade; label: string }[] = [
  { value: "high1", label: "고1" },
  { value: "high2", label: "고2" },
  { value: "high3", label: "고3" },
];

export type SessionOption = { value: SessionId; label: string; full: boolean };

// 회차 보기. 남은 자리가 0이면 "마감"으로 적고 고를 수 없게 한다(D27).
export function sessionOptions(remaining: Record<SessionId, number>): SessionOption[] {
  return SESSION_IDS.map((id) => {
    const full = remaining[id] <= 0;
    const seats = full ? "마감" : `남은 자리 ${remaining[id]}`;
    return { value: id, label: `${sessionDay(id)} · ${seats}`, full };
  });
}

// 6구역에 폼을 그릴지, 폼 대신 안내 한 줄을 그릴지(D28, D41)
export type ApplySlot = { kind: "form" } | { kind: "notice"; message: string };

// 6구역의 이름이 되는 제목 id. 폼 위 제목, 기간 밖 안내 제목, 신청 완료 제목이 함께 쓴다(이슈 #178).
export const APPLY_HEADING_ID = "apply-heading";

export const NOTICE_NOT_STARTED = "1월 진단 신청은 2026년 12월 1일부터 받아요.";
export const NOTICE_CLOSED = "1월 진단 신청은 2027년 1월 6일에 마감했어요.";
export const NOTICE_ALL_FULL = "1월 세 회차가 모두 마감됐어요.";

export function applySlot(period: PeriodStatus, remaining: Record<SessionId, number>): ApplySlot {
  if (period === "notStarted") return { kind: "notice", message: NOTICE_NOT_STARTED };
  if (period === "closed") return { kind: "notice", message: NOTICE_CLOSED };
  if (SESSION_IDS.every((id) => remaining[id] <= 0)) return { kind: "notice", message: NOTICE_ALL_FULL };
  return { kind: "form" };
}

// 서버 오류 응답을 화면에 보여 줄 모양으로 바꾼다(design.md 5장, design-landing.md 3장 "6구역 오류 문구").

// 표에 있는 오류 코드. 이 코드면 서버가 보낸 message를 그대로 보여 준다.
// satisfies와 아래 타입 검사로 errors.ts의 ErrorCode와 빠짐없이 같은지 본다(#124 AI 리뷰).
const KNOWN_CODES = [
  "INVALID_JSON",
  "VALIDATION_FAILED",
  "DUPLICATE_APPLICATION",
  "SESSION_FULL",
  "APPLICATION_CLOSED",
  "INTERNAL_ERROR",
] as const satisfies readonly ErrorCode[];
const ALL_CODES_LISTED: Exclude<ErrorCode, (typeof KNOWN_CODES)[number]> extends never ? true : false = true;
void ALL_CODES_LISTED;

// 표에 없는 오류 코드가 오면 INTERNAL_ERROR 문구를 쓴다. 문구는 lib/applications/errors.ts와 같다.
// 그 파일은 문구를 밖으로 내보내지 않아서 여기에 한 번 더 적고, tests/screen-messages.test.ts가 둘이 같은지 본다.
export const INTERNAL_ERROR_MESSAGE = "신청을 처리하지 못했어요. 잠시 뒤 다시 신청해 주세요.";

// 응답을 받지 못했을 때는 서버 문구가 아니라 화면이 정한 문구를 쓴다(D49).
// 이미 저장됐을 수 있어서 "처리하지 못했어요"라고 하지 않는다.
export const NO_RESPONSE_MESSAGE = "신청 결과를 받지 못했어요. 이미 신청됐을 수 있어요. 잠시 뒤 다시 신청해 주세요.";

export type FormError = {
  message: string;
  // 칸 이름 → 칸 아래 문구
  fields: Record<string, string>;
  // 신청 버튼을 못 누르게 할지(D65). APPLICATION_CLOSED 하나뿐이다.
  blocksButton: boolean;
  // SESSION_FULL인지. 맞으면 폼이 그 회차를 마감으로 바꾼다(D68).
  sessionFull: boolean;
};

export function noResponseError(): FormError {
  return { message: NO_RESPONSE_MESSAGE, fields: {}, blocksButton: false, sessionFull: false };
}

// 성공 응답(201)의 본문. 신청 번호와 회차를 돌려준다.
export type Applied = { applicationId: string; sessionId: SessionId };

export function readApplied(body: unknown): Applied | null {
  if (typeof body !== "object" || body === null) return null;
  const { applicationId, sessionId } = body as Record<string, unknown>;
  if (typeof applicationId !== "string" || !SESSION_IDS.includes(sessionId as SessionId)) return null;
  return { applicationId, sessionId: sessionId as SessionId };
}

// 실패 응답 { error: { code, message, fields? } }를 읽는다. 모양이 다르면 표에 없는 코드로 본다.
export function readFormError(body: unknown): FormError {
  const error = typeof body === "object" && body !== null ? (body as { error?: unknown }).error : undefined;
  const { code, message, fields } = (typeof error === "object" && error !== null ? error : {}) as Record<
    string,
    unknown
  >;

  const known = KNOWN_CODES.includes(code as (typeof KNOWN_CODES)[number]);
  return {
    message: known && typeof message === "string" ? message : INTERNAL_ERROR_MESSAGE,
    fields: readFields(fields),
    blocksButton: code === "APPLICATION_CLOSED",
    sessionFull: code === "SESSION_FULL",
  };
}

function readFields(fields: unknown): Record<string, string> {
  if (typeof fields !== "object" || fields === null) return {};
  return Object.fromEntries(Object.entries(fields).filter(([, text]) => typeof text === "string"));
}
