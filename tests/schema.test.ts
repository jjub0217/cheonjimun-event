import { describe, expect, it } from "vitest";
import { parseApplicationInput, parseCancelInput } from "@/lib/applications/schema";

// 오류 문구 글자는 확인하지 않는다. 문구는 랜딩 기획 세션이 따로 정한다(12-06 사용자 결정).
// 대신 "어느 칸이 틀렸는지"(fields의 키)만 확인한다.

const valid = {
  name: "김천지",
  email: "student@example.com",
  grade: "high2",
  sessionId: "2027-01-09",
  agreedToPrivacy: true,
  isAge14OrOver: true,
  agreedToMarketing: false,
  agreedToAdvertising: false,
};

// 실패한 칸 이름만 골라 정렬해 돌려준다
function failedFields(input: unknown): string[] {
  const result = parseApplicationInput(input);
  if (result.ok) return [];
  return Object.keys(result.fields).sort();
}

// email 칸 오류 문구를 돌려준다. 통과하면 undefined
function emailMessage(result: { ok: true } | { ok: false; fields: Record<string, string> }) {
  return result.ok ? undefined : result.fields.email;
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

    // 비었을 때와 형식이 틀렸을 때는 다른 문구다(design-landing.md 3장 칸 문구 표).
    // 문구 글자는 확인하지 않고(D43), 빈칸과 공백만인 값이 "칸이 없을 때"와 같은 문구를 쓰는지만 본다.
    it.each([
      ["빈칸", ""],
      ["공백만", "   "],
    ])("%s이면 칸이 없을 때와 같은 '비었을 때' 문구를 쓴다", (_, email) => {
      const missing = emailMessage(parseApplicationInput({ ...valid, email: undefined }));
      expect(emailMessage(parseApplicationInput({ ...valid, email }))).toBe(missing);
      expect(emailMessage(parseApplicationInput({ ...valid, email: "student" }))).not.toBe(missing);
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

  describe("만 14세 이상 확인(D75)", () => {
    it.each([
      ["false", false],
      ["글자 true", "true"],
      ["없음", undefined],
    ])("%s이면 isAge14OrOver 칸 오류", (_, isAge14OrOver) => {
      expect(failedFields({ ...valid, isAge14OrOver })).toEqual(["isAge14OrOver"]);
    });

    it("개인정보 동의와 따로 검사한다", () => {
      expect(failedFields({ ...valid, agreedToPrivacy: false, isAge14OrOver: false })).toEqual([
        "agreedToPrivacy",
        "isAge14OrOver",
      ]);
    });
  });

  describe("광고 메일 수신 동의", () => {
    it("보내지 않으면 false로 본다", () => {
      const withoutMarketing: Partial<typeof valid> = { ...valid };
      delete withoutMarketing.agreedToMarketing;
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

  describe("광고성 정보 수신 동의(D80)", () => {
    it("보내지 않으면 false로 본다", () => {
      const withoutAdvertising: Partial<typeof valid> = { ...valid };
      delete withoutAdvertising.agreedToAdvertising;
      const result = parseApplicationInput(withoutAdvertising);
      expect(result.ok && result.data.agreedToAdvertising).toBe(false);
    });

    it("참거짓 값이 아니면 agreedToAdvertising 칸 오류", () => {
      expect(failedFields({ ...valid, agreedToAdvertising: "yes" })).toEqual(["agreedToAdvertising"]);
    });

    // 마케팅 목적 개인정보 이용 동의(agreedToMarketing)와 광고성 정보 수신 동의는 따로 받는다(D80)
    it.each([
      [true, false],
      [false, true],
      [true, true],
    ])("마케팅 목적 이용 %s, 광고성 정보 수신 %s를 서로 묶지 않고 그대로 받는다", (agreedToMarketing, agreedToAdvertising) => {
      const result = parseApplicationInput({ ...valid, agreedToMarketing, agreedToAdvertising });
      expect(result.ok && [result.data.agreedToMarketing, result.data.agreedToAdvertising]).toEqual([
        agreedToMarketing,
        agreedToAdvertising,
      ]);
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

describe("취소 입력값 규칙", () => {
  const applicationId = "app_0b9c1f42-7a3e-4d58-9f61-2c8ab5e4d017";
  const validCancel = { applicationId, email: "student@example.com" };

  function failedCancelFields(input: unknown): string[] {
    const result = parseCancelInput(input);
    if (result.ok) return [];
    return Object.keys(result.fields).sort();
  }

  it("올바른 입력을 통과시킨다", () => {
    expect(parseCancelInput(validCancel)).toEqual({ ok: true, data: validCancel });
  });

  it("신청 번호와 이메일 둘 다 앞뒤 공백을 먼저 제거한다(design.md 4장)", () => {
    const result = parseCancelInput({ applicationId: `  ${applicationId}\n`, email: " Student@Example.COM " });
    expect(result).toEqual({ ok: true, data: validCancel });
  });

  it("신청 번호의 UUID 부분은 대소문자를 바꾸지 않고 그대로 받는다(design.md 5장). 찾을 때 글자 그대로 비교해 404가 된다", () => {
    const upper = applicationId.toUpperCase().replace("APP_", "app_");
    const result = parseCancelInput({ ...validCancel, applicationId: upper });
    expect(result.ok && result.data.applicationId).toBe(upper);
  });

  it.each([
    ["빈칸", ""],
    ["공백만", "   "],
    ["app_ 없음", "0b9c1f42-7a3e-4d58-9f61-2c8ab5e4d017"],
    ["다른 접두어", "apx_0b9c1f42-7a3e-4d58-9f61-2c8ab5e4d017"],
    ["대문자 접두어 APP_", "APP_0b9c1f42-7a3e-4d58-9f61-2c8ab5e4d017"],
    ["UUID가 아님", "app_hello"],
    ["UUID 한 글자 모자람", "app_0b9c1f42-7a3e-4d58-9f61-2c8ab5e4d01"],
    ["글자가 아님", 123],
    ["없음", undefined],
  ])("신청 번호가 %s이면 applicationId 칸 오류", (_, value) => {
    expect(failedCancelFields({ ...validCancel, applicationId: value })).toEqual(["applicationId"]);
  });

  it.each([
    ["빈칸", ""],
    ["형식이 아님", "student"],
    ["없음", undefined],
  ])("이메일이 %s이면 email 칸 오류", (_, email) => {
    expect(failedCancelFields({ ...validCancel, email })).toEqual(["email"]);
  });

  it.each([
    ["빈칸", ""],
    ["공백만", "   "],
  ])("이메일이 %s이면 칸이 없을 때와 같은 '비었을 때' 문구를 쓴다", (_, email) => {
    const missing = emailMessage(parseCancelInput({ ...validCancel, email: undefined }));
    expect(emailMessage(parseCancelInput({ ...validCancel, email }))).toBe(missing);
  });

  it("둘 다 틀리면 둘 다 알려 준다", () => {
    expect(failedCancelFields({})).toEqual(["applicationId", "email"]);
  });

  it("설계에 없는 칸은 버린다", () => {
    expect(parseCancelInput({ ...validCancel, name: "김천지" })).toEqual({ ok: true, data: validCancel });
  });

  it.each([
    ["null", null],
    ["배열", [validCancel]],
  ])("본문이 객체가 아니면(%s) 실패한다", (_, input) => {
    expect(parseCancelInput(input).ok).toBe(false);
  });
});
