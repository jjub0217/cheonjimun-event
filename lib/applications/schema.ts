import { z } from "zod";
import { SESSION_IDS } from "./event";

// 신청 입력값 규칙. 화면 검사와 서버 검사가 함께 쓴다(D3, design.md 4장).
// 칸별 오류 문구는 docs/design-landing.md 3장 "6구역 오류 문구" 표 그대로다(D44). 바꿀 때는 그 표를 먼저 고친다.
// 응답 전체에 붙는 문구는 errors.ts에 있다. 테스트는 문구 글자를 확인하지 않는다(D43).

export const GRADES = ["high1", "high2", "high3"] as const;
export type Grade = (typeof GRADES)[number];

// 이메일: 공백 제거와 소문자 변환을 먼저 하고 형식을 검사한다.
// z.email().trim()으로 쓰면 형식 검사가 공백 제거보다 먼저 돌아 " a@b.com "이 실패한다(12-06 직접 확인).
// 빈 값은 형식 검사 전에 걸러 "비었을 때" 문구를 쓴다. 없으면 ""와 "   "가 형식 오류 문구로 나온다(이슈 #122).
export const emailSchema = z
  .string({ error: "이메일을 적어 주세요." })
  .trim()
  .toLowerCase()
  .min(1, { error: "이메일을 적어 주세요." })
  .pipe(z.email({ error: "이메일 형식이 올바르지 않아요." }));

export const applicationSchema = z.object({
  name: z
    .string({ error: "이름을 적어 주세요." })
    .trim()
    .min(1, { error: "이름을 적어 주세요." })
    .max(20, { error: "이름은 20자까지 적을 수 있어요." }),
  email: emailSchema,
  grade: z.enum(GRADES, { error: "학년을 골라 주세요." }),
  sessionId: z.enum(SESSION_IDS, { error: "진단 회차를 골라 주세요." }),
  agreedToPrivacy: z.literal(true, { error: "개인정보 수집·이용에 동의해야 신청할 수 있어요." }),
  // 만 14세 이상 확인(D75). 보호자 동의 기능이 없어서 받는다. 개인정보 동의와 따로 검사한다.
  // 문구는 사용자가 12-08에 정했다. design-landing.md 3장 "6구역 오류 문구" 표에는 랜딩 세션의 이슈 #169 문서 PR로 들어간다.
  isAge14OrOver: z.literal(true, { error: "만 14세 이상만 신청할 수 있어요." }),
  // 선택 동의 두 개는 서로 묶지 않고 따로 받는다(D80). 개인정보 보호법 제22조 제1항 제7호,
  // 한국인터넷진흥원 "불법스팸 방지를 위한 정보통신망법 안내서"(2026.11) 15쪽.
  // 오류 문구는 화면에는 나오지 않고 API를 직접 부를 때만 나온다.
  // agreedToMarketing: 마케팅 목적 개인정보 수집·이용 동의
  agreedToMarketing: z
    .boolean({ error: "마케팅 목적 개인정보 수집·이용 항목을 다시 확인해 주세요." })
    .default(false),
  // agreedToAdvertising: 천지문의 광고성 정보 수신 동의
  agreedToAdvertising: z.boolean({ error: "광고성 정보 수신 항목을 다시 확인해 주세요." }).default(false),
});

export type ApplicationInput = z.output<typeof applicationSchema>;

// 칸 이름 → 사용자에게 보여 줄 오류 문장
export type FieldErrors = Record<string, string>;

export type ParseResult<T> = { ok: true; data: T } | { ok: false; fields: FieldErrors };

// Zod 검사 결과를 API 응답에 쓰기 좋은 모양으로 바꾼다. 한 칸에 오류가 여럿이면 첫 문장만 쓴다.
export function parseWith<T>(schema: z.ZodType<T>, input: unknown): ParseResult<T> {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };

  const fields: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0];
    if (typeof field === "string" && !(field in fields)) fields[field] = issue.message;
  }
  return { ok: false, fields };
}

export function parseApplicationInput(input: unknown): ParseResult<ApplicationInput> {
  return parseWith(applicationSchema, input);
}

// 취소 입력값 규칙(design.md 4장, 5장).
// 신청 번호는 "app_" 뒤에 UUID가 붙은 모양이다. 앞뒤 공백을 먼저 제거하고 형식을 본다.
// 대소문자는 바꾸지 않는다. 저장된 번호와 글자 그대로 비교한다.
// 칸별 문구는 docs/design-landing.md 3장 "취소 오류 문구" 표 그대로다(D44). 이메일 칸 문구는 신청과 같다.
// 앞의 "app_"은 소문자 그대로만 받는다(design.md 4장 "app_으로 시작"). 뒤의 UUID는 대소문자를 가리지 않는 UUID 형식대로 받고,
// 찾을 때 저장된 번호와 글자 그대로 비교한다. 그래서 대문자가 섞인 UUID는 형식은 통과하고 404가 된다.
const APPLICATION_ID_PATTERN = /^app_[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

export const cancelSchema = z.object({
  applicationId: z
    .string({ error: "신청 번호를 적어 주세요." })
    .trim()
    .min(1, { error: "신청 번호를 적어 주세요." })
    .regex(APPLICATION_ID_PATTERN, {
      error: "신청 번호 형식이 올바르지 않아요. 신청 완료 화면에 나온 번호를 그대로 적어 주세요.",
    }),
  email: emailSchema,
});

export type CancelInput = z.output<typeof cancelSchema>;

export function parseCancelInput(input: unknown): ParseResult<CancelInput> {
  return parseWith(cancelSchema, input);
}
