import { describe, expect, it } from "vitest";
import { APPLICATION_PERIOD, formatKoreanDate } from "@/lib/applications/event";
import { cancelErrorResponse, errorResponse } from "@/lib/applications/errors";

describe("한국 날짜 글자 만들기", () => {
  it("한국 시간 기준으로 '2027년 1월 6일' 모양을 만든다", () => {
    expect(formatKoreanDate(new Date("2027-01-06T23:59:59+09:00"))).toBe("2027년 1월 6일");
  });

  it("UTC로는 전날인 시각도 한국 날짜로 적는다", () => {
    // 2026-12-01T00:00:00+09:00은 UTC로 11월 30일 15시다(D29)
    expect(formatKoreanDate(new Date("2026-12-01T00:00:00+09:00"))).toBe("2026년 12월 1일");
  });
});

describe("신청 기간 안내 문구", () => {
  // 문구 글자 자체는 확인하지 않는다(D43). 날짜가 event.ts의 설정에서 오는지만 확인한다.
  it("APPLICATION_CLOSED 문구의 날짜가 event.ts의 신청 기간과 같다", async () => {
    const body = await errorResponse(409, "APPLICATION_CLOSED").json();
    expect(body.error.message).toContain(formatKoreanDate(APPLICATION_PERIOD.start));
    expect(body.error.message).toContain(formatKoreanDate(APPLICATION_PERIOD.end));
  });

  it("취소 API의 APPLICATION_CLOSED 문구도 날짜가 event.ts의 신청 기간과 같다", async () => {
    const body = await cancelErrorResponse(409, "APPLICATION_CLOSED").json();
    expect(body.error.message).toContain(formatKoreanDate(APPLICATION_PERIOD.start));
    expect(body.error.message).toContain(formatKoreanDate(APPLICATION_PERIOD.end));
  });
});
