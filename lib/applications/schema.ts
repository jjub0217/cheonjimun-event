import { z } from "zod";
import { SESSION_IDS } from "./event";

// 신청 입력값 규칙. 화면 검사와 서버 검사가 함께 쓴다(D3, design.md 4장).
// 칸별 오류 문구는 "이메일 형식이 올바르지 않아요."만 design.md 5장에 정해져 있고 나머지는 임시다.
// 랜딩 기획 세션이 다듬어 정하면 바꾼다(12-06 사용자 결정). 응답 전체에 붙는 문구는 errors.ts에 있다.

export const GRADES = ["high1", "high2", "high3"] as const;
export type Grade = (typeof GRADES)[number];

// 이메일: 공백 제거와 소문자 변환을 먼저 하고 형식을 검사한다.
// z.email().trim()으로 쓰면 형식 검사가 공백 제거보다 먼저 돌아 " a@b.com "이 실패한다(12-06 직접 확인).
export const emailSchema = z
  .string({ error: "이메일을 적어 주세요." })
  .trim()
  .toLowerCase()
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
  agreedToPrivacy: z.literal(true, { error: "개인정보 수집, 이용에 동의해 주세요." }),
  agreedToMarketing: z.boolean({ error: "광고 메일 수신 동의 값이 올바르지 않아요." }).default(false),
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
