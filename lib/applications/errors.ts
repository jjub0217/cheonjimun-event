import { APPLICATION_PERIOD, formatKoreanDate } from "./event";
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

// 응답 전체에 붙는 문구다. 칸별 문구는 schema.ts에 있다.
// 문구는 docs/design-landing.md 3장 "6구역 오류 문구" 표 그대로다(D44). 바꿀 때는 그 표를 먼저 고친다.
// 테스트는 문구 글자를 확인하지 않는다(D43). 다만 APPLICATION_CLOSED 문구의 날짜가 event.ts 설정에서 오는지는 확인한다(tests/event.test.ts).
const MESSAGES: Record<ErrorCode, string> = {
  INVALID_JSON: "신청 내용을 보내지 못했어요. 페이지를 새로 고친 뒤 다시 신청해 주세요.",
  VALIDATION_FAILED: "적은 내용을 다시 확인해 주세요.",
  DUPLICATE_APPLICATION: "이 이메일로 이미 신청했어요. 이메일 하나로 한 번만 신청할 수 있어요.",
  SESSION_FULL: "고른 회차의 자리가 방금 다 찼어요. 다른 회차를 골라 주세요.",
  // 날짜는 event.ts의 신청 기간에서 만든다. 기간을 바꾸면 문구도 함께 바뀐다.
  APPLICATION_CLOSED: `지금은 신청을 받지 않아요. 신청 기간은 ${formatKoreanDate(APPLICATION_PERIOD.start)}부터 ${formatKoreanDate(APPLICATION_PERIOD.end)}까지예요.`,
  INTERNAL_ERROR: "신청을 처리하지 못했어요. 잠시 뒤 다시 신청해 주세요.",
};

// fields는 가리킬 칸이 있을 때만 싣는다. 본문이 객체가 아니면(null, 배열) 틀린 칸이 없어서 빈 fields 대신 message만 보낸다.
export function errorResponse(status: number, code: ErrorCode, fields?: FieldErrors): Response {
  const hasFields = fields !== undefined && Object.keys(fields).length > 0;
  return Response.json({ error: { code, message: MESSAGES[code], ...(hasFields && { fields }) } }, { status });
}
