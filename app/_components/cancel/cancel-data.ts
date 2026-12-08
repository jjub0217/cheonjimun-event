import { SESSION_IDS, type SessionId } from "@/lib/applications/event";
import type { CancelErrorCode } from "@/lib/applications/errors";
import type { PeriodStatus } from "@/lib/applications/service";

// 신청 취소 화면(/cancel)에 쓰는 값과 규칙(design-landing.md 3장 "신청 취소 화면", plan.md 3-9).
// 서버 코드를 부르지 않아서 브라우저와 서버 양쪽에서 쓸 수 있다.

// 표에 있는 오류 코드. 이 코드면 서버가 보낸 message를 그대로 보여 준다.
// satisfies와 아래 타입 검사로 errors.ts의 CancelErrorCode와 빠짐없이 같은지 본다(#124 AI 리뷰).
const KNOWN_CODES = [
  "INVALID_JSON",
  "VALIDATION_FAILED",
  "APPLICATION_NOT_FOUND",
  "ALREADY_CANCELLED",
  "APPLICATION_CLOSED",
  "INTERNAL_ERROR",
] as const satisfies readonly CancelErrorCode[];
const ALL_CODES_LISTED: Exclude<CancelErrorCode, (typeof KNOWN_CODES)[number]> extends never ? true : false = true;
void ALL_CODES_LISTED;

// 다시 눌러도 같은 오류가 나는 넷. "신청 취소하기"를 못 누르게 한다(D54, D61, plan.md 3-9 표).
const BLOCKING_CODES: readonly string[] = ["ALREADY_CANCELLED", "APPLICATION_CLOSED", "VALIDATION_FAILED", "INVALID_JSON"];

// 표에 없는 오류 코드가 오면 INTERNAL_ERROR 문구를 쓴다. 문구는 lib/applications/errors.ts와 같다.
// 그 파일이 문구를 내보내지 않아 한 번 더 적고, tests/screen-messages.test.ts가 둘이 같은지 본다.
export const CANCEL_INTERNAL_ERROR_MESSAGE = "취소를 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.";

// 응답을 받지 못했을 때는 화면이 정한 문구를 쓴다. 이미 취소됐을 수 있어서 "처리하지 못했어요"라고 하지 않는다(D49).
export const CANCEL_NO_RESPONSE_MESSAGE =
  "취소 결과를 받지 못했어요. 이미 취소됐을 수 있어요. 잠시 뒤 다시 시도하면 결과를 알 수 있어요.";

export type CancelError = { message: string; blocksButton: boolean };

export function cancelNoResponseError(): CancelError {
  return { message: CANCEL_NO_RESPONSE_MESSAGE, blocksButton: false };
}

// 실패 응답 { error: { code, message } }를 읽는다. 확인 화면에는 칸이 없어서 fields는 쓰지 않는다(D61).
export function readCancelError(body: unknown): CancelError {
  const error = typeof body === "object" && body !== null ? (body as { error?: unknown }).error : undefined;
  const { code, message } = (typeof error === "object" && error !== null ? error : {}) as Record<string, unknown>;
  const known = KNOWN_CODES.includes(code as (typeof KNOWN_CODES)[number]);
  return {
    message: known && typeof message === "string" ? message : CANCEL_INTERNAL_ERROR_MESSAGE,
    blocksButton: known && BLOCKING_CODES.includes(code as string),
  };
}

// 성공 응답(200)에서 취소한 회차를 읽는다
export function readCancelledSession(body: unknown): SessionId | null {
  if (typeof body !== "object" || body === null) return null;
  const { sessionId } = body as Record<string, unknown>;
  return SESSION_IDS.includes(sessionId as SessionId) ? (sessionId as SessionId) : null;
}

// 신청 기간 밖이면 폼 대신 보여 줄 안내. 제목, 안내, 버튼 세 줄로 같은 틀이다(D28, D55).
// 글자는 design-landing.md 3장 표 그대로다. 버튼은 둘 다 "신청 페이지 보기"라 여기 두지 않는다.
// 안내는 뜻 단위로 나눈 줄의 목록이다. 화면은 한 문단 안에서 줄을 바꿔 보여 준다(12-08 사용자 요청).
export type CancelPeriodNotice = { title: string; lines: readonly string[] };

export function cancelPeriodNotice(period: PeriodStatus): CancelPeriodNotice | null {
  if (period === "closed") {
    return {
      title: "신청 기간이 끝났어요",
      lines: [
        "1월 진단 신청은 2027년 1월 6일에 마감했어요. 지금은 취소도 받지 않아요.",
        "이미 신청한 회차는 바뀌지 않아요. 신청한 날짜에 천지문 앱에서 진단을 받아 주세요.",
      ],
    };
  }
  if (period === "notStarted") {
    return {
      title: "아직 신청 기간이 아니에요",
      lines: ["1월 진단 신청은 2026년 12월 1일부터 받아요. 아직 취소할 신청이 없어요."],
    };
  }
  return null;
}
