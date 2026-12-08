import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_CAPACITY, SESSION_IDS } from "@/lib/applications/event";
import { REPOSITORY_GLOBAL_KEY } from "@/lib/applications/repository";

// 미리 찬 자리(D78)는 0으로 두고 실제 신청만 센다. 운영 값은 tests/prefilled-seats.test.ts에서 본다.
vi.mock("@/lib/applications/event", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/applications/event")>();
  return { ...actual, PREFILLED_SEATS: Object.fromEntries(actual.SESSION_IDS.map((id) => [id, 0])) };
});

// 실제 sessions/route.ts의 GET을 부르고, 신청과 취소 뒤 남은 자리가 바로 바뀌는지 확인한다(D67).
// connection()은 Next.js 요청 안에서만 도는 함수라 테스트에서는 가짜로 바꾸고, 불렸는지만 본다.
// 요청 때 값을 읽지 않는 GET은 빌드가 미리 그려 두어 값이 30에 굳는다(Next.js 문서 route-handlers.md, 12-07 빌드로 확인).
const connection = vi.fn(async () => {});
vi.mock("next/server", () => ({ connection }));

const kst = (text: string) => new Date(`${text}+09:00`);
const OPEN_TIME = kst("2026-12-20T18:00:00");

const application = {
  name: "김천지",
  email: "student@example.com",
  grade: "high2",
  sessionId: "2027-01-16",
  agreedToPrivacy: true,
  isAge14OrOver: true,
};

type Handler = (request: Request) => Promise<Response>;
let GET: () => Promise<Response>;
let applyPost: Handler;
let cancelPost: Handler;

beforeEach(async () => {
  Reflect.deleteProperty(globalThis, REPOSITORY_GLOBAL_KEY);
  vi.resetModules();
  connection.mockClear();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(OPEN_TIME);
  ({ GET } = await import("@/app/api/sessions/route"));
  ({ POST: applyPost } = await import("@/app/api/applications/route"));
  ({ POST: cancelPost } = await import("@/app/api/applications/cancel/route"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const post = (handler: Handler, url: string, body: unknown) =>
  handler(new Request(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));

// 응답 모양은 프론트엔드와 맞췄다(12-07). remaining은 countRemainingSeats()의 모양 그대로다.
type SessionsBody = { period: string; remaining: Record<string, number> };

async function readSessions(): Promise<SessionsBody> {
  const response = await GET();
  expect(response.status).toBe(200);
  return response.json();
}

const remainingOf = (body: SessionsBody, sessionId: string) => body.remaining[sessionId];

describe("GET /api/sessions", () => {
  it("200: 신청 기간 판정과 회차마다 남은 자리를 돌려준다", async () => {
    expect(await readSessions()).toEqual({
      period: "open",
      remaining: Object.fromEntries(SESSION_IDS.map((sessionId) => [sessionId, SESSION_CAPACITY])),
    });
  });

  it("신청하면 그 회차의 남은 자리만 바로 하나 줄어든다", async () => {
    expect((await post(applyPost, "http://localhost/api/applications", application)).status).toBe(201);
    const body = await readSessions();
    expect(remainingOf(body, "2027-01-16")).toBe(SESSION_CAPACITY - 1);
    expect(remainingOf(body, "2027-01-09")).toBe(SESSION_CAPACITY);
    expect(remainingOf(body, "2027-01-23")).toBe(SESSION_CAPACITY);
  });

  it("취소하면 그 자리가 바로 돌아온다(D35)", async () => {
    const applied = await (await post(applyPost, "http://localhost/api/applications", application)).json();
    const cancelled = await post(cancelPost, "http://localhost/api/applications/cancel", {
      applicationId: applied.applicationId,
      email: application.email,
    });
    expect(cancelled.status).toBe(200);
    expect(remainingOf(await readSessions(), "2027-01-16")).toBe(SESSION_CAPACITY);
  });

  it.each([
    ["신청 기간 전", "2026-11-30T23:59:59", "notStarted"],
    ["신청 기간 마지막 순간", "2027-01-06T23:59:59", "open"],
    ["신청 기간 뒤", "2027-01-07T00:00:00", "closed"],
  ])("%s(%s)이면 period가 %s", async (_, time, status) => {
    vi.setSystemTime(kst(time));
    expect((await readSessions()).period).toBe(status);
  });

  it("캐시하지 말라는 응답 헤더(Cache-Control: no-store)를 붙인다", async () => {
    expect((await GET()).headers.get("Cache-Control")).toBe("no-store");
  });

  it("남은 자리를 세기 전에 connection()을 기다린다(빌드가 미리 그려 값이 굳지 않게)", async () => {
    const { applicationService } = await import("@/lib/applications/service");
    const countSpy = vi.spyOn(applicationService, "countRemainingSeats");
    let countedBeforeConnection: boolean | undefined;
    connection.mockImplementationOnce(async () => {
      countedBeforeConnection = countSpy.mock.calls.length > 0;
    });
    await GET();
    expect(connection).toHaveBeenCalledTimes(1);
    expect(countedBeforeConnection).toBe(false);
    expect(countSpy).toHaveBeenCalledTimes(1);
  });

  it("500 INTERNAL_ERROR: 실제 오류 내용은 응답에 넣지 않는다", async () => {
    const { applicationService } = await import("@/lib/applications/service");
    vi.spyOn(applicationService, "countRemainingSeats").mockImplementation(() => {
      throw new Error("비밀 내부 오류");
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await GET();
    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error.code).toBe("INTERNAL_ERROR");
    expect(JSON.stringify(body)).not.toContain("비밀 내부 오류");
  });
});
