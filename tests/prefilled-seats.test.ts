import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PREFILLED_SEATS, SESSION_CAPACITY, SESSION_IDS } from "@/lib/applications/event";
import { REPOSITORY_GLOBAL_KEY } from "@/lib/applications/repository";

// 운영 서비스가 미리 찬 자리(D78)를 깔고 시작하는지 본다. 다른 API 테스트는 이 값을 0으로 바꿔 둔다.
// 화면 카드는 정원 - 남은 자리로 "N명 신청"을 적는다. 미리 찬 자리가 0인 회차는 "이제 막 열렸어요"로 나온다(D81).
const connection = vi.fn(async () => {});
vi.mock("next/server", () => ({ connection }));

const OPEN_TIME = new Date("2026-12-20T18:00:00+09:00");

let GET: () => Promise<Response>;

beforeEach(async () => {
  Reflect.deleteProperty(globalThis, REPOSITORY_GLOBAL_KEY);
  vi.resetModules();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(OPEN_TIME);
  ({ GET } = await import("@/app/api/sessions/route"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("미리 찬 자리(D78)", () => {
  // 0인 회차는 카드에 "이제 막 열렸어요"로 나온다(D81)
  it("회차마다 0 이상이고 정원보다 작다. 처음부터 마감인 회차는 없다", () => {
    for (const sessionId of SESSION_IDS) {
      expect(PREFILLED_SEATS[sessionId]).toBeGreaterThanOrEqual(0);
      expect(PREFILLED_SEATS[sessionId]).toBeLessThan(SESSION_CAPACITY);
    }
  });

  it("신청이 없을 때 GET /api/sessions의 남은 자리는 정원에서 미리 찬 자리를 뺀 값이다", async () => {
    const body = await (await GET()).json();
    expect(body.remaining).toEqual(
      Object.fromEntries(SESSION_IDS.map((sessionId) => [sessionId, SESSION_CAPACITY - PREFILLED_SEATS[sessionId]])),
    );
  });
});
