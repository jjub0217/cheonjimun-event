import { describe, expect, it } from "vitest";
import { parseApplicationInput } from "@/lib/applications/schema";

// 오류 문구 글자는 확인하지 않는다. 문구는 랜딩 기획 세션이 따로 정한다(12-06 사용자 결정).
// 대신 "어느 칸이 틀렸는지"(fields의 키)만 확인한다.

const valid = {
  name: "김천지",
  email: "student@example.com",
  grade: "high2",
  sessionId: "2027-01-09",
  agreedToPrivacy: true,
  agreedToMarketing: false,
};

// 실패한 칸 이름만 골라 정렬해 돌려준다
function failedFields(input: unknown): string[] {
  const result = parseApplicationInput(input);
  if (result.ok) return [];
  return Object.keys(result.fields).sort();
}

describe("신청 입력값 규칙", () => {
  it("올바른 입력을 통과시킨다", () => {
    const result = parseApplicationInput(valid);
    expect(result).toEqual({ ok: true, data: valid });
  });

  describe("이름", () => {
    it("앞뒤 공백을 제거한다", () => {
      const result = parseApplicationInput({ ...valid, name: "  김천지 " });
      expect(result.ok && result.data.name).toBe("김천지");
    });

    it("20자까지 받는다", () => {
      expect(failedFields({ ...valid, name: "가".repeat(20) })).toEqual([]);
    });

    it.each([
      ["빈칸", ""],
      ["공백만", "   "],
      ["21자", "가".repeat(21)],
      ["글자가 아님", 123],
      ["없음", undefined],
    ])("%s이면 name 칸 오류", (_, name) => {
      expect(failedFields({ ...valid, name })).toEqual(["name"]);
    });
  });

  describe("이메일", () => {
    it("앞뒤 공백을 제거하고 소문자로 바꾼다", () => {
      const result = parseApplicationInput({ ...valid, email: "  Student@Example.COM " });
      expect(result.ok && result.data.email).toBe("student@example.com");
    });

    it.each([
      ["빈칸", ""],
      ["형식이 아님", "student"],
      ["@ 뒤가 없음", "student@"],
      ["없음", undefined],
    ])("%s이면 email 칸 오류", (_, email) => {
      expect(failedFields({ ...valid, email })).toEqual(["email"]);
    });
  });

  describe("학년", () => {
    it.each(["high1", "high2", "high3"])("%s를 받는다", (grade) => {
      expect(failedFields({ ...valid, grade })).toEqual([]);
    });

    it.each(["high4", "고1", "", undefined])("%s이면 grade 칸 오류", (grade) => {
      expect(failedFields({ ...valid, grade })).toEqual(["grade"]);
    });
  });

  describe("진단 회차", () => {
    it.each(["2027-01-09", "2027-01-16", "2027-01-23"])("%s를 받는다", (sessionId) => {
      expect(failedFields({ ...valid, sessionId })).toEqual([]);
    });

    it.each(["2027-01-02", "2027-01-30", "", undefined])("%s이면 sessionId 칸 오류", (sessionId) => {
      expect(failedFields({ ...valid, sessionId })).toEqual(["sessionId"]);
    });
  });

  describe("개인정보 동의", () => {
    it.each([
      ["false", false],
      ["글자 true", "true"],
      ["없음", undefined],
    ])("%s이면 agreedToPrivacy 칸 오류", (_, agreedToPrivacy) => {
      expect(failedFields({ ...valid, agreedToPrivacy })).toEqual(["agreedToPrivacy"]);
    });
  });

  describe("광고 메일 수신 동의", () => {
    it("보내지 않으면 false로 본다", () => {
      const { agreedToMarketing: _omit, ...withoutMarketing } = valid;
      const result = parseApplicationInput(withoutMarketing);
      expect(result.ok && result.data.agreedToMarketing).toBe(false);
    });

    it("true를 받는다", () => {
      const result = parseApplicationInput({ ...valid, agreedToMarketing: true });
      expect(result.ok && result.data.agreedToMarketing).toBe(true);
    });

    it("참거짓 값이 아니면 agreedToMarketing 칸 오류", () => {
      expect(failedFields({ ...valid, agreedToMarketing: "yes" })).toEqual(["agreedToMarketing"]);
    });
  });

  it("여러 칸이 틀리면 틀린 칸을 모두 알려 준다", () => {
    expect(failedFields({ ...valid, name: "", email: "bad", agreedToPrivacy: false })).toEqual([
      "agreedToPrivacy",
      "email",
      "name",
    ]);
  });

  it("설계에 없는 칸은 버린다", () => {
    const result = parseApplicationInput({ ...valid, isAdmin: true });
    expect(result).toEqual({ ok: true, data: valid });
  });

  it.each([
    ["null", null],
    ["배열", [valid]],
    ["글자", "hello"],
  ])("본문이 객체가 아니면(%s) 실패한다", (_, input) => {
    expect(parseApplicationInput(input).ok).toBe(false);
  });
});
