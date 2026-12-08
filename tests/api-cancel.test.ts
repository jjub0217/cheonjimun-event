import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { REPOSITORY_GLOBAL_KEY } from "@/lib/applications/repository";

// 미리 찬 자리(D78)는 0으로 두고 실제 신청만 센다. 운영 값은 tests/prefilled-seats.test.ts에서 본다.
vi.mock("@/lib/applications/event", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/applications/event")>();
  return { ...actual, PREFILLED_SEATS: Object.fromEntries(actual.SESSION_IDS.map((id) => [id, 0])) };
});

// 실제 cancel/route.ts의 POST에 실제 Request를 넣고, design.md 5장 취소 응답 표의 상태 코드와 오류 코드를 확인한다.
// 오류 문구 글자는 확인하지 않는다(D43). 404 두 경우의 본문이 같은지만 글자까지 비교한다(D35).

const kst = (text: string) => new Date(`${text}+09:00`);
const APPLY_TIME = kst("2026-12-20T18:00:00");
const CANCEL_TIME = kst("2026-12-21T14:00:00");

const application = {
  name: "김천지",
  email: "student@example.com",
  grade: "high2",
  sessionId: "2027-01-09",
  agreedToPrivacy: true,
  isAge14OrOver: true,
};

type PostHandler = (request: Request) => Promise<Response>;
let applyPost: PostHandler;
let cancelPost: PostHandler;

beforeEach(async () => {
  Reflect.deleteProperty(globalThis, REPOSITORY_GLOBAL_KEY);
  vi.resetModules();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(APPLY_TIME);
  ({ POST: applyPost } = await import("@/app/api/applications/route"));
  ({ POST: cancelPost } = await import("@/app/api/applications/cancel/route"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function request(url: string, body: string) {
  return new Request(url, { method: "POST", headers: { "Content-Type": "application/json" }, body });
}

const cancelRaw = (body: string) => cancelPost(request("http://localhost/api/applications/cancel", body));
const cancel = (body: unknown) => cancelRaw(JSON.stringify(body));

// 신청 API로 신청하고 신청 번호를 돌려준다
async function apply(overrides: Record<string, unknown> = {}): Promise<string> {
  const response = await applyPost(
    request("http://localhost/api/applications", JSON.stringify({ ...application, ...overrides })),
  );
  expect(response.status).toBe(201);
  return (await response.json()).applicationId;
}

async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  const body = await response.json();
  expect(body.error.code).toBe(code);
  expect(typeof body.error.message).toBe("string");
  expect(body.error.message.length).toBeGreaterThan(0);
  return body.error;
}

describe("POST /api/applications/cancel", () => {
  it("200: 취소한 신청 번호, 회차, 취소 시각만 돌려준다", async () => {
    const applicationId = await apply();
    vi.setSystemTime(CANCEL_TIME);

    const response = await cancel({ applicationId, email: application.email });

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual({
      applicationId,
      sessionId: "2027-01-09",
      cancelledAt: CANCEL_TIME.toISOString(),
    });
  });

  it("200: 번호 앞뒤 공백은 지우고, 이메일은 공백과 대소문자를 가리지 않는다", async () => {
    const applicationId = await apply();
    const response = await cancel({ applicationId: ` ${applicationId}\n`, email: " Student@Example.com " });
    expect(response.status).toBe(200);
  });

  it("404: 번호의 UUID 부분에 대문자가 섞이면 다른 번호로 본다. 번호는 글자 그대로 비교한다(design.md 5장)", async () => {
    const applicationId = await apply();
    const upper = `app_${applicationId.slice(4).toUpperCase()}`;
    await expectError(await cancel({ applicationId: upper, email: application.email }), 404, "APPLICATION_NOT_FOUND");
  });

  it("신청 라우트와 따로 불린 취소 라우트도 같은 저장소를 본다(design.md 6장)", async () => {
    // Next.js가 라우트를 따로 묶어 repository.ts가 두 번 불리는 상황을 흉내 낸다.
    // 저장소는 지우지 않고 모듈만 새로 불러온다.
    const applicationId = await apply();
    vi.resetModules();
    const { POST: freshCancel } = await import("@/app/api/applications/cancel/route");

    const response = await freshCancel(
      request("http://localhost/api/applications/cancel", JSON.stringify({ applicationId, email: application.email })),
    );

    expect(response.status).toBe(200);
  });

  it("취소한 뒤 같은 이메일로 다시 신청할 수 있다", async () => {
    const applicationId = await apply();
    await cancel({ applicationId, email: application.email });
    await apply({ sessionId: "2027-01-16" });
  });

  describe("400 INVALID_JSON", () => {
    it.each([
      ["JSON이 아닌 글", "{applicationId: app_"],
      ["빈 본문", ""],
    ])("%s", async (_, body) => {
      await expectError(await cancelRaw(body), 400, "INVALID_JSON");
    });
  });

  describe("400 VALIDATION_FAILED", () => {
    it("빈칸이면 두 칸 모두 fields에 담는다", async () => {
      const error = await expectError(await cancel({}), 400, "VALIDATION_FAILED");
      expect(Object.keys(error.fields).sort()).toEqual(["applicationId", "email"]);
    });

    it("신청 번호 형식이 틀리면 applicationId 칸 오류", async () => {
      const error = await expectError(
        await cancel({ applicationId: "app_hello", email: application.email }),
        400,
        "VALIDATION_FAILED",
      );
      expect(Object.keys(error.fields)).toEqual(["applicationId"]);
    });

    it("이메일 형식이 틀리면 email 칸 오류", async () => {
      const applicationId = await apply();
      const error = await expectError(await cancel({ applicationId, email: "student" }), 400, "VALIDATION_FAILED");
      expect(Object.keys(error.fields)).toEqual(["email"]);
    });

    it("JSON이지만 객체가 아니면 fields 없이 VALIDATION_FAILED", async () => {
      const error = await expectError(await cancel(null), 400, "VALIDATION_FAILED");
      expect(error).not.toHaveProperty("fields");
    });
  });

  describe("404 APPLICATION_NOT_FOUND", () => {
    it("번호가 없을 때와 이메일이 틀릴 때 응답 본문이 글자까지 같다(D35)", async () => {
      const applicationId = await apply();

      const missing = await cancel({ applicationId: `app_${crypto.randomUUID()}`, email: application.email });
      const wrongEmail = await cancel({ applicationId, email: "other@example.com" });

      expect(missing.status).toBe(404);
      expect(wrongEmail.status).toBe(404);
      const missingText = await missing.text();
      expect(JSON.parse(missingText).error.code).toBe("APPLICATION_NOT_FOUND");
      expect(await wrongEmail.text()).toBe(missingText);
    });

    it("이미 취소한 신청이라도 이메일이 틀리면 404", async () => {
      const applicationId = await apply();
      await cancel({ applicationId, email: application.email });
      await expectError(await cancel({ applicationId, email: "other@example.com" }), 404, "APPLICATION_NOT_FOUND");
    });
  });

  it("409 ALREADY_CANCELLED: 이미 취소한 신청", async () => {
    const applicationId = await apply();
    await cancel({ applicationId, email: application.email });
    await expectError(await cancel({ applicationId, email: application.email }), 409, "ALREADY_CANCELLED");
  });

  describe("신청 기간 밖(design.md 7장)", () => {
    it("형식이 맞는 번호는 409 APPLICATION_CLOSED", async () => {
      const applicationId = await apply();
      vi.setSystemTime(kst("2027-01-07T00:00:00"));
      await expectError(await cancel({ applicationId, email: application.email }), 409, "APPLICATION_CLOSED");
    });

    it("형식이 틀린 번호는 400 VALIDATION_FAILED. 입력값 검사가 기간 확인보다 먼저다", async () => {
      vi.setSystemTime(kst("2027-01-07T00:00:00"));
      await expectError(await cancel({ applicationId: "app_hello", email: application.email }), 400, "VALIDATION_FAILED");
    });
  });

  it("409 APPLICATION_CLOSED 문구는 신청 API의 같은 코드 문구와 다르다(취소를 받지 않는다는 뜻이어야 한다)", async () => {
    vi.setSystemTime(kst("2027-01-07T00:00:00"));
    const cancelError = await expectError(
      await cancel({ applicationId: `app_${crypto.randomUUID()}`, email: application.email }),
      409,
      "APPLICATION_CLOSED",
    );
    const applyError = await expectError(
      await applyPost(request("http://localhost/api/applications", JSON.stringify(application))),
      409,
      "APPLICATION_CLOSED",
    );
    expect(cancelError.message).not.toBe(applyError.message);
  });

  it("500 INTERNAL_ERROR: 실제 오류 내용은 응답에 넣지 않는다", async () => {
    const applicationId = await apply();
    const { applicationService } = await import("@/lib/applications/service");
    vi.spyOn(applicationService, "cancel").mockImplementation(() => {
      throw new Error("비밀스러운 내부 오류");
    });
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await cancel({ applicationId, email: application.email });

    await expectError(response.clone(), 500, "INTERNAL_ERROR");
    expect(await response.text()).not.toContain("비밀스러운 내부 오류");
    expect(logged).toHaveBeenCalled();
  });
});
