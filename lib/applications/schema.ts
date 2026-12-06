import type { SessionId } from "./event";

export const GRADES = ["high1", "high2", "high3"] as const;
export type Grade = (typeof GRADES)[number];

export type ApplicationInput = {
  name: string;
  email: string;
  grade: Grade;
  sessionId: SessionId;
  agreedToPrivacy: true;
  agreedToMarketing: boolean;
};

// 칸 이름 → 사용자에게 보여 줄 오류 문장
export type FieldErrors = Record<string, string>;

export type ParseResult<T> = { ok: true; data: T } | { ok: false; fields: FieldErrors };

export function parseApplicationInput(input: unknown): ParseResult<ApplicationInput> {
  void input;
  throw new Error("아직 구현 안 함");
}
