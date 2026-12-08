import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SESSION_CAPACITY } from "@/lib/applications/event";
import { REPOSITORY_GLOBAL_KEY } from "@/lib/applications/repository";

// 미리 찬 자리(D78)는 0으로 두고 실제 신청만 센다. 운영 값은 tests/prefilled-seats.test.ts에서 본다.
vi.mock("@/lib/applications/event", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/applications/event")>();
  return { ...actual, PREFILLED_SEATS: Object.fromEntries(actual.SESSION_IDS.map((id) => [id, 0])) };
});

// 실제 route.ts의 POST에 실제 Request를 만들어 넣고, 상태 코드와 응답 형식을 확인한다(design.md 7장).
// 오류 문구 글자는 확인하지 않는다. code와 틀린 칸 이름만 확인한다(12-06 사용자 결정).

const kst = (text: string) => new Date(`${text}+09:00`);
const OPEN_TIME = kst("2026-12-20T18:00:00");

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

type PostHandler = (request: Request) => Promise<Response>;
let POST: PostHandler;

// 테스트마다 저장소를 지우고 모듈을 새로 불러 빈 저장소로 시작한다.
// 저장소는 globalThis에 있어서 모듈을 새로 부르는 것만으로는 비워지지 않는다(repository.ts).
beforeEach(async () => {
  Reflect.deleteProperty(globalThis, REPOSITORY_GLOBAL_KEY);
  vi.resetModules();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(OPEN_TIME);
  ({ POST } = await import("@/app/api/applications/route"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function request(body: string) {
  return new Request("http://localhost/api/applications", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
}

const post = (body: unknown) => POST(request(JSON.stringify(body)));

// 실패 응답이 { error: { code, message } } 형식인지 확인하고 code를 돌려준다
async function expectError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  const body = await response.json();
  expect(body.error.code).toBe(code);
  expect(typeof body.error.message).toBe("string");
  expect(body.error.message.length).toBeGreaterThan(0);
  return body.error;
}

describe("POST /api/applications", () => {
  it("201: 신청 번호, 회차, 신청 시각을 돌려준다", async () => {
    const response = await post(valid);

    expect(response.status).toBe(201);
    expect(response.headers.get("content-type")).toContain("application/json");
    const body = await response.json();
    expect(body).toEqual({
      applicationId: expect.stringMatching(/^app_[0-9a-f-]{36}$/),
      sessionId: "2027-01-09",
      createdAt: OPEN_TIME.toISOString(),
    });
  });

  it("201: 응답에 이름과 이메일 같은 개인정보를 다시 싣지 않는다", async () => {
    const body = await (await post(valid)).json();
    expect(Object.keys(body).sort()).toEqual(["applicationId", "createdAt", "sessionId"]);
  });

  describe("400 INVALID_JSON", () => {
    it.each([
      ["JSON이 아닌 글", "{name: 김천지"],
      ["빈 본문", ""],
    ])("%s", async (_, body) => {
      await expectError(await POST(request(body)), 400, "INVALID_JSON");
    });
  });

  describe("400 VALIDATION_FAILED", () => {
    it("틀린 칸을 fields에 담는다", async () => {
      const error = await expectError(await post({ ...valid, email: "bad", grade: "high9" }), 400, "VALIDATION_FAILED");
      expect(Object.keys(error.fields).sort()).toEqual(["email", "grade"]);
      expect(typeof error.fields.email).toBe("string");
    });

    it("개인정보 동의를 하지 않으면 agreedToPrivacy 칸 오류", async () => {
      const error = await expectError(await post({ ...valid, agreedToPrivacy: false }), 400, "VALIDATION_FAILED");
      expect(Object.keys(error.fields)).toEqual(["agreedToPrivacy"]);
    });

    it.each([
      ["false", false],
      ["없음", undefined],
    ])("만 14세 이상 확인이 %s이면 isAge14OrOver 칸 오류(D75)", async (_, isAge14OrOver) => {
      const error = await expectError(await post({ ...valid, isAge14OrOver }), 400, "VALIDATION_FAILED");
      expect(Object.keys(error.fields)).toEqual(["isAge14OrOver"]);
      expect(typeof error.fields.isAge14OrOver).toBe("string");
    });

    it("광고성 정보 수신 동의가 참거짓 값이 아니면 agreedToAdvertising 칸 오류(D80)", async () => {
      const error = await expectError(await post({ ...valid, agreedToAdvertising: "yes" }), 400, "VALIDATION_FAILED");
      expect(Object.keys(error.fields)).toEqual(["agreedToAdvertising"]);
    });

    it("없는 회차는 sessionId 칸 오류", async () => {
      const error = await expectError(await post({ ...valid, sessionId: "2027-01-02" }), 400, "VALIDATION_FAILED");
      expect(Object.keys(error.fields)).toEqual(["sessionId"]);
    });

    it.each([
      ["null", null],
      ["배열", [valid]],
    ])("JSON이지만 객체가 아니면(%s) fields 없이 VALIDATION_FAILED", async (_, body) => {
      const error = await expectError(await post(body), 400, "VALIDATION_FAILED");
      // 틀린 칸을 가리킬 수 없으므로 빈 fields를 보내지 않고 message만 보낸다
      expect(error).not.toHaveProperty("fields");
    });

    it("신청 기간이 지났어도 입력값이 틀리면 400이 먼저 나간다(design.md 5장 처리 순서)", async () => {
      vi.setSystemTime(kst("2027-01-07T00:00:00"));
      await expectError(await post({ ...valid, email: "bad" }), 400, "VALIDATION_FAILED");
    });
  });

  describe("409", () => {
    it("같은 이메일로 이미 신청함 → DUPLICATE_APPLICATION", async () => {
      await post(valid);
      await expectError(
        await post({ ...valid, email: " STUDENT@example.com", sessionId: "2027-01-16" }),
        409,
        "DUPLICATE_APPLICATION",
      );
    });

    it("고른 회차 정원이 다 참 → SESSION_FULL", async () => {
      for (let i = 0; i < SESSION_CAPACITY; i++) {
        expect((await post({ ...valid, email: `fill-${i}@example.com` })).status).toBe(201);
      }
      await expectError(await post(valid), 409, "SESSION_FULL");
    });

    // 정원 확인과 저장 사이에 await가 없어서 같은 서버 안의 다른 요청이 끼어들지 못한다(repository.ts 주석).
    // 저장소를 비동기로 바꾸거나 그 사이에 await를 넣으면 다섯 요청이 모두 201을 받아 이 테스트가 실패한다(12-07 확인).
    it("마지막 한 자리에 동시에 다섯 요청이 오면 하나만 201, 나머지는 SESSION_FULL", async () => {
      for (let i = 0; i < SESSION_CAPACITY - 1; i++) {
        expect((await post({ ...valid, email: `fill-${i}@example.com` })).status).toBe(201);
      }
      const responses = await Promise.all(
        [0, 1, 2, 3, 4].map((i) => post({ ...valid, email: `race-${i}@example.com` })),
      );
      expect(responses.filter((response) => response.status === 201)).toHaveLength(1);
      for (const response of responses.filter((response) => response.status !== 201)) {
        await expectError(response, 409, "SESSION_FULL");
      }
    });

    it("신청 기간이 아님 → APPLICATION_CLOSED", async () => {
      vi.setSystemTime(kst("2027-01-07T00:00:00"));
      await expectError(await post(valid), 409, "APPLICATION_CLOSED");
    });
  });

  it("500 INTERNAL_ERROR: 실제 오류 내용은 응답에 넣지 않는다", async () => {
    const { applicationService } = await import("@/lib/applications/service");
    vi.spyOn(applicationService, "apply").mockImplementation(() => {
      throw new Error("비밀스러운 내부 오류");
    });
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});

    const response = await post(valid);
    await expectError(response.clone(), 500, "INTERNAL_ERROR");
    expect(await response.text()).not.toContain("비밀스러운 내부 오류");
    expect(logged).toHaveBeenCalled(); // 서버 기록에는 남긴다
  });
});
