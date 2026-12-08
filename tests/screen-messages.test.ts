import { describe, expect, test } from "vitest";
import { CANCEL_INTERNAL_ERROR_MESSAGE, cancelPeriodNotice } from "@/app/_components/cancel/cancel-data";
import { INTERNAL_ERROR_MESSAGE } from "@/app/_components/landing/apply-data";
import { cancelErrorResponse, errorResponse } from "@/lib/applications/errors";

// 화면이 따로 적어 둔 문구가 서버 문구와 같은지 본다(#124 AI 리뷰).
// errors.ts는 문구를 내보내지 않아서, 서버가 실제로 만드는 응답에서 문구를 꺼내 견준다.
async function messageOf(response: Response): Promise<string> {
  const body = (await response.json()) as { error: { message: string } };
  return body.error.message;
}

describe("표에 없는 코드에 쓰는 문구가 서버의 INTERNAL_ERROR 문구와 같다", () => {
  test("신청", async () => {
    expect(INTERNAL_ERROR_MESSAGE).toBe(await messageOf(errorResponse(500, "INTERNAL_ERROR")));
  });

  test("취소", async () => {
    expect(CANCEL_INTERNAL_ERROR_MESSAGE).toBe(await messageOf(cancelErrorResponse(500, "INTERNAL_ERROR")));
  });
});

describe("취소 화면의 기간 밖 안내(D28, D55)", () => {
  test("기간 안이면 안내 없이 폼을 그린다", () => {
    expect(cancelPeriodNotice("open")).toBeNull();
  });

  test("끝난 뒤와 시작 전은 제목, 안내, 버튼 세 줄", () => {
    expect(cancelPeriodNotice("closed")?.title).toBe("신청 기간이 끝났어요");
    // 뜻 단위로 두 줄: 마감 사실, 이미 신청한 사람이 할 일(12-08 사용자 요청)
    expect(cancelPeriodNotice("closed")?.lines).toHaveLength(2);
    expect(cancelPeriodNotice("notStarted")?.title).toBe("아직 신청 기간이 아니에요");
  });
});
