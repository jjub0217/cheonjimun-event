import { beforeEach, describe, expect, it } from "vitest";
import { SESSION_CAPACITY } from "@/lib/applications/event";
import { createMemoryRepository, type ApplicationRepository } from "@/lib/applications/repository";
import type { ApplicationInput } from "@/lib/applications/schema";
import { createApplicationService, getApplicationPeriodStatus } from "@/lib/applications/service";

// 한국 시간으로 적은 시각. 테스트에서도 시간대를 붙여 서버 시간대와 상관없이 같은 시점을 가리키게 한다(D29).
const kst = (text: string) => new Date(`${text}+09:00`);
const OPEN_TIME = kst("2026-12-20T18:00:00");

const input: ApplicationInput = {
  name: "김천지",
  email: "student@example.com",
  grade: "high2",
  sessionId: "2027-01-09",
  agreedToPrivacy: true,
  isAge14OrOver: true,
  agreedToMarketing: false,
  agreedToAdvertising: false,
};

let repository: ApplicationRepository;
let now: Date;

// 미리 찬 자리(D78)는 따로 넘길 때만 쓴다. 넘기지 않으면 실제 신청만 센다.
function service(prefilledSeats?: Partial<Record<ApplicationInput["sessionId"], number>>) {
  return createApplicationService({ repository, now: () => now, prefilledSeats });
}

// 회차 하나를 정원만큼 채운다. 이메일은 모두 다르다.
function fillSession(sessionId: ApplicationInput["sessionId"], count = SESSION_CAPACITY) {
  for (let i = 0; i < count; i++) {
    const result = service().apply({ ...input, sessionId, email: `fill-${sessionId}-${i}@example.com` });
    expect(result.ok).toBe(true);
  }
}

// 취소된 신청을 저장소에 직접 넣는다. 취소 기능(3-7)이 생기기 전에 "취소된 것은 빼고 센다"를 확인하려고.
function addCancelled(email: string, sessionId: ApplicationInput["sessionId"]) {
  repository.add({
    id: `app_${crypto.randomUUID()}`,
    name: "취소한사람",
    email,
    grade: "high2",
    sessionId,
    agreedToMarketing: false,
    agreedToAdvertising: false,
    createdAt: OPEN_TIME,
    cancelledAt: OPEN_TIME,
  });
}

beforeEach(() => {
  repository = createMemoryRepository();
  now = OPEN_TIME;
});

describe("신청 기간 판정(한국 시간)", () => {
  it.each([
    ["시작 1초 전", "2026-11-30T23:59:59", "notStarted"],
    ["시작 시각", "2026-12-01T00:00:00", "open"],
    ["시작 1초 후", "2026-12-01T00:00:01", "open"],
    ["마감 1초 전", "2027-01-06T23:59:58", "open"],
    ["마감 시각", "2027-01-06T23:59:59", "open"],
    ["마감 1초 후", "2027-01-07T00:00:00", "closed"],
  ])("%s는 %s", (_, time, expected) => {
    expect(getApplicationPeriodStatus(kst(time))).toBe(expected);
  });

  it("기간이 시작되기 전에는 APPLICATION_CLOSED", () => {
    now = kst("2026-11-30T23:59:59");
    expect(service().apply(input)).toEqual({ ok: false, code: "APPLICATION_CLOSED" });
  });

  it("마감 1초 전에는 신청을 받는다", () => {
    now = kst("2027-01-06T23:59:58");
    expect(service().apply(input).ok).toBe(true);
  });

  it("마감 1초 후에는 APPLICATION_CLOSED", () => {
    now = kst("2027-01-07T00:00:00");
    expect(service().apply(input)).toEqual({ ok: false, code: "APPLICATION_CLOSED" });
  });
});

describe("신청 성공", () => {
  it("신청 번호와 신청 시각을 붙여 저장하고 돌려준다", () => {
    const result = service().apply(input);
    if (!result.ok) throw new Error("신청이 성공해야 한다");

    expect(result.application.id).toMatch(/^app_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
    expect(result.application.createdAt).toEqual(OPEN_TIME);
    expect(result.application.cancelledAt).toBeNull();
    expect(result.application.sessionId).toBe("2027-01-09");
    expect(repository.list()).toEqual([result.application]);
  });

  it("두 선택 동의를 따로 저장한다(D80)", () => {
    const result = service().apply({ ...input, agreedToMarketing: false, agreedToAdvertising: true });
    expect(result.ok).toBe(true);
    expect(repository.list()[0]).toMatchObject({ agreedToMarketing: false, agreedToAdvertising: true });
  });

  it("신청 번호는 신청마다 다르다", () => {
    const a = service().apply(input);
    const b = service().apply({ ...input, email: "other@example.com" });
    if (!a.ok || !b.ok) throw new Error("신청이 성공해야 한다");
    expect(a.application.id).not.toBe(b.application.id);
  });
});

describe("중복 신청(이메일 하나로 한 번만, D26)", () => {
  it("같은 이메일로 다시 신청하면 DUPLICATE_APPLICATION", () => {
    service().apply(input);
    expect(service().apply(input)).toEqual({ ok: false, code: "DUPLICATE_APPLICATION" });
  });

  it("회차만 다른 두 번째 신청도 DUPLICATE_APPLICATION", () => {
    service().apply(input);
    expect(service().apply({ ...input, sessionId: "2027-01-23" })).toEqual({
      ok: false,
      code: "DUPLICATE_APPLICATION",
    });
  });

  it("대소문자와 공백만 다른 같은 이메일도 DUPLICATE_APPLICATION", () => {
    // 서비스는 schema.ts를 거친 값을 받지만, 여기서도 같은 이메일로 본다
    service().apply(input);
    expect(service().apply({ ...input, email: "  Student@Example.COM " })).toEqual({
      ok: false,
      code: "DUPLICATE_APPLICATION",
    });
  });

  it("취소된 신청은 중복으로 세지 않는다(D35)", () => {
    addCancelled(input.email, input.sessionId);
    expect(service().apply(input).ok).toBe(true);
  });
});

describe("정원", () => {
  it("정원이 찬 회차는 SESSION_FULL", () => {
    fillSession("2027-01-09");
    expect(service().apply(input)).toEqual({ ok: false, code: "SESSION_FULL" });
  });

  it("정원 한 자리 전까지는 받는다", () => {
    fillSession("2027-01-09", SESSION_CAPACITY - 1);
    expect(service().apply(input).ok).toBe(true);
  });

  it("다른 회차가 찼어도 고른 회차에 자리가 있으면 받는다", () => {
    fillSession("2027-01-16");
    expect(service().apply(input).ok).toBe(true);
  });

  it("취소된 신청은 정원에 세지 않는다(D35)", () => {
    fillSession("2027-01-09", SESSION_CAPACITY - 1);
    addCancelled("cancelled@example.com", "2027-01-09");
    expect(service().apply(input).ok).toBe(true);
  });
});

describe("남은 자리 세기(D27)", () => {
  it("아무도 신청하지 않으면 회차마다 정원 그대로", () => {
    expect(service().countRemainingSeats()).toEqual({
      "2027-01-09": SESSION_CAPACITY,
      "2027-01-16": SESSION_CAPACITY,
      "2027-01-23": SESSION_CAPACITY,
    });
  });

  it("회차마다 신청한 만큼 줄고, 취소된 신청은 빼고 센다", () => {
    fillSession("2027-01-09", 3);
    fillSession("2027-01-23");
    addCancelled("cancelled@example.com", "2027-01-16");

    expect(service().countRemainingSeats()).toEqual({
      "2027-01-09": SESSION_CAPACITY - 3,
      "2027-01-16": SESSION_CAPACITY,
      "2027-01-23": 0,
    });
  });
});

describe("409가 함께 걸릴 때는 기간, 중복, 정원 순으로 처음 걸린 것(design.md 5장)", () => {
  it("기간 밖 + 중복 + 정원 참 → APPLICATION_CLOSED", () => {
    service().apply(input);
    fillSession("2027-01-09", SESSION_CAPACITY - 1);
    now = kst("2027-01-07T00:00:00");
    expect(service().apply(input)).toEqual({ ok: false, code: "APPLICATION_CLOSED" });
  });

  it("중복 + 정원 참 → DUPLICATE_APPLICATION", () => {
    service().apply(input);
    fillSession("2027-01-09", SESSION_CAPACITY - 1);
    expect(service().apply(input)).toEqual({ ok: false, code: "DUPLICATE_APPLICATION" });
  });

  it("거절된 신청은 저장하지 않는다", () => {
    service().apply(input);
    service().apply(input);
    expect(repository.list()).toHaveLength(1);
  });
});

describe("취소(3-7, D35)", () => {
  const CANCEL_TIME = kst("2026-12-21T14:00:00");

  // 신청 하나를 만들고 그 신청을 돌려준다
  function applied(overrides: Partial<ApplicationInput> = {}) {
    const result = service().apply({ ...input, ...overrides });
    if (!result.ok) throw new Error("신청이 성공해야 한다");
    return result.application;
  }

  it("성공하면 지우지 않고 취소 시각을 적는다", () => {
    const application = applied();
    now = CANCEL_TIME;

    const result = service().cancel({ applicationId: application.id, email: input.email });

    expect(result).toEqual({ ok: true, application: { ...application, cancelledAt: CANCEL_TIME } });
    expect(repository.list()).toEqual([{ ...application, cancelledAt: CANCEL_TIME }]);
  });

  it("이메일의 대소문자와 공백이 달라도 같은 사람으로 본다", () => {
    const application = applied();
    const result = service().cancel({ applicationId: application.id, email: "  Student@Example.COM " });
    expect(result.ok).toBe(true);
  });

  it("없는 번호는 APPLICATION_NOT_FOUND", () => {
    applied();
    const result = service().cancel({ applicationId: `app_${crypto.randomUUID()}`, email: input.email });
    expect(result).toEqual({ ok: false, code: "APPLICATION_NOT_FOUND" });
  });

  it("번호는 맞고 이메일이 틀리면 없는 번호와 같은 APPLICATION_NOT_FOUND", () => {
    const application = applied();
    const result = service().cancel({ applicationId: application.id, email: "other@example.com" });
    expect(result).toEqual({ ok: false, code: "APPLICATION_NOT_FOUND" });
    expect(repository.list()[0].cancelledAt).toBeNull();
  });

  it("번호의 대소문자가 다르면 다른 번호로 본다(design.md 5장)", () => {
    const application = applied();
    const result = service().cancel({ applicationId: application.id.toUpperCase().replace("APP_", "app_"), email: input.email });
    expect(result).toEqual({ ok: false, code: "APPLICATION_NOT_FOUND" });
  });

  it("이미 취소한 신청은 ALREADY_CANCELLED", () => {
    const application = applied();
    service().cancel({ applicationId: application.id, email: input.email });
    now = CANCEL_TIME;

    const result = service().cancel({ applicationId: application.id, email: input.email });

    expect(result).toEqual({ ok: false, code: "ALREADY_CANCELLED" });
    expect(repository.list()[0].cancelledAt).toEqual(OPEN_TIME); // 처음 취소한 시각이 그대로다
  });

  it("이미 취소한 신청이라도 이메일이 틀리면 APPLICATION_NOT_FOUND. 번호가 있다는 것을 알려 주지 않는다", () => {
    const application = applied();
    service().cancel({ applicationId: application.id, email: input.email });
    const result = service().cancel({ applicationId: application.id, email: "other@example.com" });
    expect(result).toEqual({ ok: false, code: "APPLICATION_NOT_FOUND" });
  });

  it.each([
    ["시작 1초 전", "2026-11-30T23:59:59"],
    ["마감 1초 후", "2027-01-07T00:00:00"],
  ])("신청 기간 밖(%s)에는 APPLICATION_CLOSED", (_, time) => {
    const application = applied();
    now = kst(time);
    expect(service().cancel({ applicationId: application.id, email: input.email })).toEqual({
      ok: false,
      code: "APPLICATION_CLOSED",
    });
    expect(repository.list()[0].cancelledAt).toBeNull();
  });

  it("마감 1초 전에는 취소를 받는다", () => {
    const application = applied();
    now = kst("2027-01-06T23:59:58");
    expect(service().cancel({ applicationId: application.id, email: input.email }).ok).toBe(true);
  });

  it("신청 기간 밖에는 없는 번호도 APPLICATION_CLOSED. 번호가 있는지 알려 주지 않는다", () => {
    now = kst("2027-01-07T00:00:00");
    const result = service().cancel({ applicationId: `app_${crypto.randomUUID()}`, email: input.email });
    expect(result).toEqual({ ok: false, code: "APPLICATION_CLOSED" });
  });

  it("취소 뒤 같은 이메일로 다시 신청할 수 있다(회차가 달라도)", () => {
    const application = applied();
    service().cancel({ applicationId: application.id, email: input.email });

    const again = service().apply({ ...input, sessionId: "2027-01-16" });

    expect(again.ok).toBe(true);
    if (again.ok) expect(again.application.id).not.toBe(application.id);
  });

  it("취소하면 그 회차 남은 자리가 하나 늘어난다", () => {
    const application = applied();
    expect(service().countRemainingSeats()["2027-01-09"]).toBe(SESSION_CAPACITY - 1);

    service().cancel({ applicationId: application.id, email: input.email });

    expect(service().countRemainingSeats()["2027-01-09"]).toBe(SESSION_CAPACITY);
  });

  it("정원이 찬 회차에서 한 명이 취소하면 다른 사람이 그 자리에 신청할 수 있다", () => {
    const application = applied();
    fillSession("2027-01-09", SESSION_CAPACITY - 1);
    expect(service().apply({ ...input, email: "late@example.com" })).toEqual({ ok: false, code: "SESSION_FULL" });

    service().cancel({ applicationId: application.id, email: input.email });

    expect(service().apply({ ...input, email: "late@example.com" }).ok).toBe(true);
  });
});

describe("미리 찬 자리(D78)", () => {
  it("넘기지 않으면 남은 자리는 정원 그대로다", () => {
    expect(service().countRemainingSeats()).toEqual({ "2027-01-09": 30, "2027-01-16": 30, "2027-01-23": 30 });
  });

  it("미리 찬 자리만큼 남은 자리가 줄어든다", () => {
    expect(service({ "2027-01-09": 22, "2027-01-16": 11 }).countRemainingSeats()).toEqual({
      "2027-01-09": 8,
      "2027-01-16": 19,
      "2027-01-23": 30,
    });
  });

  it("실제 신청은 미리 찬 자리 위에 더해진다", () => {
    const prefilled = { "2027-01-09": 22 };
    expect(service(prefilled).apply({ ...input, sessionId: "2027-01-09" }).ok).toBe(true);
    expect(service(prefilled).countRemainingSeats()["2027-01-09"]).toBe(7);
  });

  it("미리 찬 자리와 실제 신청을 더해 정원이 차면 SESSION_FULL", () => {
    const prefilled = { "2027-01-09": 29 };
    expect(service(prefilled).apply({ ...input, sessionId: "2027-01-09", email: "first@example.com" }).ok).toBe(true);
    expect(service(prefilled).apply({ ...input, sessionId: "2027-01-09", email: "second@example.com" })).toEqual({
      ok: false,
      code: "SESSION_FULL",
    });
    // 다른 회차는 영향이 없다
    expect(service(prefilled).apply({ ...input, sessionId: "2027-01-16", email: "third@example.com" }).ok).toBe(true);
  });

  it("미리 찬 자리만으로 정원이면 첫 신청부터 SESSION_FULL", () => {
    expect(service({ "2027-01-23": 30 }).apply({ ...input, sessionId: "2027-01-23" })).toEqual({
      ok: false,
      code: "SESSION_FULL",
    });
  });

  it("취소는 실제 신청만 빼므로 미리 찬 자리 밑으로 내려가지 않는다", () => {
    const prefilled = { "2027-01-09": 22 };
    const applied = service(prefilled).apply({ ...input, sessionId: "2027-01-09" });
    if (!applied.ok) throw new Error("신청이 실패함");
    expect(service(prefilled).cancel({ applicationId: applied.application.id, email: input.email }).ok).toBe(true);
    expect(service(prefilled).countRemainingSeats()["2027-01-09"]).toBe(8);
  });
});
