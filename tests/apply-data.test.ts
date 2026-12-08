import { describe, expect, test } from "vitest";
import {
  INTERNAL_ERROR_MESSAGE,
  NOTICE_ALL_FULL,
  NOTICE_CLOSED,
  NOTICE_NOT_STARTED,
  applySlot,
  readApplied,
  readFormError,
  sessionOptions,
} from "@/app/_components/landing/apply-data";
import { sessionWithTime } from "@/app/_components/landing/schedule-data";

const OPEN_SEATS = { "2027-01-09": 8, "2027-01-16": 19, "2027-01-23": 30 } as const;
const ALL_FULL = { "2027-01-09": 0, "2027-01-16": 0, "2027-01-23": 0 } as const;

describe("6구역에 폼을 그릴지 안내를 그릴지(D28, D41)", () => {
  test("신청 기간 안이고 자리가 남은 회차가 있으면 폼", () => {
    expect(applySlot("open", OPEN_SEATS)).toEqual({ kind: "form" });
  });

  test("한 회차만 남아도 폼", () => {
    expect(applySlot("open", { ...ALL_FULL, "2027-01-23": 1 })).toEqual({ kind: "form" });
  });

  test("세 회차가 모두 마감이면 안내", () => {
    expect(applySlot("open", ALL_FULL)).toEqual({ kind: "notice", message: NOTICE_ALL_FULL });
  });

  test("시작 전과 끝난 뒤는 자리와 상관없이 기간 안내", () => {
    expect(applySlot("notStarted", OPEN_SEATS)).toEqual({ kind: "notice", message: NOTICE_NOT_STARTED });
    expect(applySlot("closed", ALL_FULL)).toEqual({ kind: "notice", message: NOTICE_CLOSED });
  });
});

describe("회차 보기", () => {
  test("남은 자리를 적고, 0이면 마감으로 적고 고를 수 없게 한다", () => {
    expect(sessionOptions({ ...OPEN_SEATS, "2027-01-09": 0 })).toEqual([
      { value: "2027-01-09", label: "1월 9일 (토) · 마감", full: true },
      { value: "2027-01-16", label: "1월 16일 (토) · 남은 자리 19", full: false },
      { value: "2027-01-23", label: "1월 23일 (토) · 남은 자리 30", full: false },
    ]);
  });

  test("완료 화면의 회차 이름", () => {
    expect(sessionWithTime("2027-01-09")).toBe("1월 9일 (토) 오전 10시");
  });
});

describe("응답 읽기", () => {
  test("201 본문에서 신청 번호와 회차를 읽는다", () => {
    expect(readApplied({ applicationId: "app_1", sessionId: "2027-01-16", createdAt: "x" })).toEqual({
      applicationId: "app_1",
      sessionId: "2027-01-16",
    });
  });

  test("201이라도 모양이 다르면 읽지 않는다", () => {
    expect(readApplied({ applicationId: "app_1", sessionId: "2027-02-01" })).toBeNull();
    expect(readApplied(null)).toBeNull();
  });

  test("표에 있는 코드는 서버 문구와 칸별 문구를 그대로 쓴다", () => {
    const error = readFormError({
      error: { code: "VALIDATION_FAILED", message: "서버 문구", fields: { email: "칸 문구" } },
    });
    expect(error).toEqual({
      message: "서버 문구",
      fields: { email: "칸 문구" },
      blocksButton: false,
      sessionFull: false,
    });
  });

  test("SESSION_FULL만 회차 마감 표시를 켠다(D68)", () => {
    const codes = ["INVALID_JSON", "VALIDATION_FAILED", "DUPLICATE_APPLICATION", "APPLICATION_CLOSED", "INTERNAL_ERROR"];
    for (const code of codes) {
      expect(readFormError({ error: { code, message: "m" } }).sessionFull).toBe(false);
    }
    expect(readFormError({ error: { code: "SESSION_FULL", message: "m" } }).sessionFull).toBe(true);
  });

  test("APPLICATION_CLOSED만 버튼을 막는다(D65)", () => {
    const codes = ["INVALID_JSON", "VALIDATION_FAILED", "DUPLICATE_APPLICATION", "SESSION_FULL", "INTERNAL_ERROR"];
    for (const code of codes) {
      expect(readFormError({ error: { code, message: "m" } }).blocksButton).toBe(false);
    }
    expect(readFormError({ error: { code: "APPLICATION_CLOSED", message: "m" } }).blocksButton).toBe(true);
  });

  test("표에 없는 코드나 모양이 다른 본문은 INTERNAL_ERROR 문구를 쓴다", () => {
    expect(readFormError({ error: { code: "SOMETHING_NEW", message: "모르는 문구" } }).message).toBe(
      INTERNAL_ERROR_MESSAGE,
    );
    expect(readFormError("본문이 이상함").message).toBe(INTERNAL_ERROR_MESSAGE);
  });
});
