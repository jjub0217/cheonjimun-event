import type { FieldErrors } from "./schema";

// API 오류 응답. 형식은 모두 { error: { code, message, fields? } }다(design.md 5장).
// 화면은 code로 상황을 구분하고, message와 fields는 사용자에게 그대로 보여 준다.

export type ErrorCode =
  | "INVALID_JSON"
  | "VALIDATION_FAILED"
  | "DUPLICATE_APPLICATION"
  | "SESSION_FULL"
  | "APPLICATION_CLOSED"
  | "INTERNAL_ERROR";

// 임시 문구다. "입력값을 확인해 주세요."만 design.md 5장에 정해져 있고,
// 나머지는 랜딩 기획 세션이 다듬어 정하면 바꾼다(12-06 사용자 결정).
const MESSAGES: Record<ErrorCode, string> = {
  INVALID_JSON: "요청 형식이 올바르지 않아요.",
  VALIDATION_FAILED: "입력값을 확인해 주세요.",
  DUPLICATE_APPLICATION: "이 이메일로 이미 신청했어요.",
  SESSION_FULL: "고른 회차는 자리가 다 찼어요. 다른 회차를 골라 주세요.",
  APPLICATION_CLOSED: "지금은 신청 기간이 아니에요.",
  INTERNAL_ERROR: "잠시 후 다시 시도해 주세요.",
};

export function errorResponse(status: number, code: ErrorCode, fields?: FieldErrors): Response {
  return Response.json({ error: { code, message: MESSAGES[code], ...(fields && { fields }) } }, { status });
}
