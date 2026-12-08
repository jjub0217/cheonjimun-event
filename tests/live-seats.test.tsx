// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { LiveApplySlot } from "@/app/_components/landing/LiveApplySlot";
import { LiveSessionCardList } from "@/app/_components/landing/SessionCards";
import { NOTICE_ALL_FULL, NOTICE_CLOSED, NOTICE_NOT_STARTED } from "@/app/_components/landing/apply-data";
import { readSeats, resetLiveSeats, type Seats } from "@/app/_components/landing/live-seats";
import { RESPONSE_WAIT_MS } from "@/app/_components/request";
import { createFakeFetch, failed, json, wait } from "./support/fake-fetch";

// 화면이 GET /api/sessions로 남은 자리와 신청 기간을 다시 읽는지(D67, plan.md 3-12)와
// SESSION_FULL 뒤 그 회차를 "마감"으로 바꾸는지(D68)를 본다.
// 서버가 처음 그린 값은 initial로 넘기고, 브라우저가 부르는 API 응답은 가짜 fetch로 정한다.

const OPEN: Seats = {
  period: "open",
  remaining: { "2027-01-09": 30, "2027-01-16": 19, "2027-01-23": 5 },
};
const ALL_FULL: Seats = {
  period: "open",
  remaining: { "2027-01-09": 0, "2027-01-16": 0, "2027-01-23": 0 },
};
const APPLICATION_ID = "app_0b9c1f42-7a3e-4d58-9f61-2c8ab5e4d017";

const fake = createFakeFetch();

beforeEach(() => {
  fake.install();
  resetLiveSeats();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function sessionsBody(seats: Seats) {
  return json(200, seats);
}

function getCalls() {
  return fake.fetchMock.mock.calls.filter(
    ([url, init]) => url === "/api/sessions" && (init?.method ?? "GET") === "GET",
  );
}

function renderPage(initial: Seats = OPEN) {
  const user = userEvent.setup({
    delay: null,
    advanceTimers: vi.advanceTimersByTime,
  });
  render(
    <>
      <section aria-label="5구역">
        <LiveSessionCardList initial={initial} />
      </section>
      <section aria-label="6구역">
        <LiveApplySlot
          initial={initial}
          intro={<h2>무료 실전 진단 신청</h2>}
          noticeTitle={<h2>무료 실전 진단 신청</h2>}
        />
      </section>
    </>,
  );
  return user;
}

const cards = () => within(screen.getByRole("region", { name: "5구역" }));
const sessionSelect = () => screen.getByLabelText("진단 회차") as HTMLSelectElement;
const option = (startsWith: string) =>
  [...sessionSelect().options].find((o) => o.textContent?.startsWith(startsWith)) as HTMLOptionElement;

async function fillValid(user: ReturnType<typeof userEvent.setup>, sessionId = "2027-01-16") {
  await user.type(screen.getByLabelText("이름"), "김천지");
  await user.type(screen.getByLabelText("이메일"), "student@example.com");
  await user.selectOptions(screen.getByLabelText("학년"), "high2");
  await user.selectOptions(sessionSelect(), sessionId);
  await user.click(screen.getByRole("checkbox", { name: /만 14세 이상입니다/ }));
  await user.click(screen.getByRole("checkbox", { name: "(필수) 개인정보 수집·이용에 동의합니다" }));
}

describe("응답 읽기(readSeats)", () => {
  test("모양이 맞으면 그대로 읽는다", () => {
    expect(readSeats(OPEN)).toEqual(OPEN);
  });

  test.each([
    ["본문이 없음", null],
    ["period가 모르는 값", { ...OPEN, period: "soon" }],
    ["회차 하나가 빠짐", { period: "open", remaining: { "2027-01-09": 30, "2027-01-16": 19 } }],
    ["자리가 음수", { period: "open", remaining: { ...OPEN.remaining, "2027-01-09": -1 } }],
    ["자리가 정수가 아님", { period: "open", remaining: { ...OPEN.remaining, "2027-01-09": 1.5 } }],
    ["자리가 글자", { period: "open", remaining: { ...OPEN.remaining, "2027-01-09": "30" } }],
  ])("%s이면 null", (_, body) => {
    expect(readSeats(body)).toBeNull();
  });
});

describe("페이지가 열릴 때 다시 읽기(D67)", () => {
  test("두 구역이 있어도 GET은 한 번만 부른다", () => {
    renderPage();
    expect(getCalls()).toHaveLength(1);
  });

  test("API 값으로 5구역 카드와 6구역 회차 보기가 바뀐다", async () => {
    renderPage();
    expect(cards().getByText("11명 신청 · 남은 자리 19")).toBeTruthy();
    expect(option("1월 16일").textContent).toBe("1월 16일 (토) · 남은 자리 19");

    await fake.respond(
      0,
      sessionsBody({
        period: "open",
        remaining: { "2027-01-09": 30, "2027-01-16": 7, "2027-01-23": 0 },
      }),
    );

    expect(cards().getByText("23명 신청 · 남은 자리 7")).toBeTruthy();
    expect(cards().getByText("30명 신청 · 마감")).toBeTruthy();
    expect(option("1월 16일").textContent).toBe("1월 16일 (토) · 남은 자리 7");
    expect(option("1월 23일").textContent).toBe("1월 23일 (토) · 마감");
    expect(option("1월 23일").disabled).toBe(true);
  });

  test.each([
    ["500", () => failed(500, "INTERNAL_ERROR", "서버 오류")],
    ["모양이 다른 200", () => json(200, { remaining: {} })],
    ["연결 끊김", () => new Error("network")],
  ])("%s이면 처음 그린 값을 둔다", async (_, makeResponse) => {
    renderPage();
    await fake.respond(0, makeResponse());
    expect(cards().getByText("11명 신청 · 남은 자리 19")).toBeTruthy();
    expect(option("1월 16일").textContent).toBe("1월 16일 (토) · 남은 자리 19");
  });

  test("고른 회차가 API 값으로 마감이 되면 고른 값을 비운다", async () => {
    const user = renderPage();
    await user.selectOptions(sessionSelect(), "2027-01-23");
    await fake.respond(
      0,
      sessionsBody({
        period: "open",
        remaining: { ...OPEN.remaining, "2027-01-23": 0 },
      }),
    );
    expect(sessionSelect().value).toBe("");
  });
});

describe("폼과 안내 바꾸기(D41, D28)", () => {
  test("세 회차가 모두 0이면 폼 대신 마감 안내", async () => {
    renderPage();
    await fake.respond(0, sessionsBody(ALL_FULL));
    expect(screen.getByText(NOTICE_ALL_FULL)).toBeTruthy();
    expect(screen.queryByLabelText("진단 회차")).toBeNull();
  });

  test("처음이 마감 안내여도 자리가 생기면 폼을 그린다", async () => {
    renderPage(ALL_FULL);
    expect(screen.getByText(NOTICE_ALL_FULL)).toBeTruthy();
    await fake.respond(0, sessionsBody(OPEN));
    expect(screen.queryByText(NOTICE_ALL_FULL)).toBeNull();
    expect(screen.getByLabelText("진단 회차")).toBeTruthy();
  });

  test.each([
    ["closed", NOTICE_CLOSED],
    ["notStarted", NOTICE_NOT_STARTED],
  ] as const)("period가 %s면 기간 안내", async (period, notice) => {
    renderPage();
    await fake.respond(0, sessionsBody({ ...OPEN, period }));
    expect(screen.getByText(notice)).toBeTruthy();
    expect(screen.queryByLabelText("진단 회차")).toBeNull();
  });

  test("기간 판정이 남은 자리보다 먼저다", async () => {
    renderPage();
    await fake.respond(0, sessionsBody({ ...ALL_FULL, period: "closed" }));
    expect(screen.getByText(NOTICE_CLOSED)).toBeTruthy();
  });

  test("처음이 기간 안내여도 open이면 폼을 그린다", async () => {
    renderPage({ ...OPEN, period: "closed" });
    expect(screen.getByText(NOTICE_CLOSED)).toBeTruthy();
    await fake.respond(0, sessionsBody(OPEN));
    expect(screen.getByLabelText("진단 회차")).toBeTruthy();
  });

  test("신청을 기다리는 사이 값이 마감으로 바뀌어도, 뒤에 201이 오면 완료 화면과 번호를 보여 준다", async () => {
    const user = renderPage();
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "무료 실전 진단 신청하기" }));
    // 요청 순서: 0 = 페이지가 열릴 때의 GET, 1 = 신청 POST
    await fake.respond(0, sessionsBody(ALL_FULL));
    expect(screen.getByText(NOTICE_ALL_FULL)).toBeTruthy();

    await fake.respond(1, json(201, { applicationId: APPLICATION_ID, sessionId: "2027-01-16", createdAt: "x" }));
    expect(screen.getByRole("heading", { name: "신청이 끝났어요" })).toBeTruthy();
    expect(screen.getByText(APPLICATION_ID)).toBeTruthy();
    expect(screen.queryByText(NOTICE_ALL_FULL)).toBeNull();
  });

  test("완료 화면이 뜬 뒤 늦게 온 값이 마감이라도 완료 화면을 둔다", async () => {
    const user = renderPage();
    await fillValid(user);
    await user.click(screen.getByRole("button", { name: "무료 실전 진단 신청하기" }));
    // 요청 순서: 0 = 페이지가 열릴 때의 GET, 1 = 신청 POST
    await fake.respond(
      1,
      json(201, {
        applicationId: APPLICATION_ID,
        sessionId: "2027-01-16",
        createdAt: "x",
      }),
    );
    expect(screen.getByRole("heading", { name: "신청이 끝났어요" })).toBeTruthy();

    await fake.respond(0, sessionsBody(ALL_FULL));
    expect(screen.getByRole("heading", { name: "신청이 끝났어요" })).toBeTruthy();
    expect(screen.queryByText(NOTICE_ALL_FULL)).toBeNull();
  });
});

describe("SESSION_FULL 뒤 마감 표시(D68)", () => {
  async function submitAndGetFull(
    user: ReturnType<typeof userEvent.setup>,
    postIndex: number,
    sessionId = "2027-01-16",
  ) {
    await fillValid(user, sessionId);
    await user.click(screen.getByRole("button", { name: "무료 실전 진단 신청하기" }));
    await fake.respond(postIndex, failed(409, "SESSION_FULL", "자리 다 참 문구"));
  }

  test("그 회차를 두 구역에서 마감으로 바꾸고, 고른 값을 비우고, 문구와 버튼은 그대로", async () => {
    const user = renderPage();
    await fake.respond(0, sessionsBody(OPEN));
    await submitAndGetFull(user, 1);

    expect(option("1월 16일").textContent).toBe("1월 16일 (토) · 마감");
    expect(option("1월 16일").disabled).toBe(true);
    expect(sessionSelect().value).toBe("");
    expect(cards().getAllByText("30명 신청 · 마감")).toHaveLength(1);
    expect(screen.getByRole("alert").textContent).toContain("자리 다 참 문구");
    // 다시 누를 수 있다(D65)
    expect(screen.getByRole("button", { name: "무료 실전 진단 신청하기" }).getAttribute("aria-disabled")).toBeNull();
  });

  test("GET을 한 번 더 부르고, 그 값이 자리가 남았다고 해도 그 회차는 마감으로 둔다", async () => {
    const user = renderPage();
    await fake.respond(0, sessionsBody(OPEN));
    await submitAndGetFull(user, 1);

    expect(getCalls()).toHaveLength(2);
    await fake.respond(
      2,
      sessionsBody({
        period: "open",
        remaining: { "2027-01-09": 28, "2027-01-16": 3, "2027-01-23": 5 },
      }),
    );

    expect(option("1월 16일").textContent).toBe("1월 16일 (토) · 마감");
    expect(option("1월 9일").textContent).toBe("1월 9일 (토) · 남은 자리 28");
    expect(cards().getByText("2명 신청 · 남은 자리 28")).toBeTruthy();
  });

  test("다시 부른 값으로 세 회차가 다 마감이면 안내로 바꾼다", async () => {
    const user = renderPage();
    await fake.respond(0, sessionsBody(OPEN));
    await submitAndGetFull(user, 1);
    await fake.respond(
      2,
      sessionsBody({
        period: "open",
        remaining: { "2027-01-09": 0, "2027-01-16": 4, "2027-01-23": 0 },
      }),
    );
    expect(screen.getByText(NOTICE_ALL_FULL)).toBeTruthy();
  });

  test("응답을 못 받아 다시 신청한 뒤 앞 요청이 늦게 SESSION_FULL로 와도 그 회차를 마감으로 바꾼다", async () => {
    const user = renderPage();
    await fake.respond(0, sessionsBody(OPEN));
    await fillValid(user, "2027-01-23");
    await user.click(screen.getByRole("button", { name: "무료 실전 진단 신청하기" }));
    await wait(RESPONSE_WAIT_MS);
    // 응답을 받지 못했다는 문구가 뜬 뒤 다시 누른다. 요청 순서: 1 = 앞 POST, 2 = 다시 보낸 POST
    await user.click(screen.getByRole("button", { name: "무료 실전 진단 신청하기" }));
    expect(fake.fetchMock).toHaveBeenCalledTimes(3);

    await fake.respond(1, failed(409, "SESSION_FULL", "자리 다 참 문구"));

    expect(option("1월 23일").textContent).toBe("1월 23일 (토) · 마감");
    expect(cards().getByText("30명 신청 · 마감")).toBeTruthy();
    expect(getCalls()).toHaveLength(2);
  });

  test("처음 GET이 다시 부른 GET보다 늦게 오면 옛 값으로 덮지 않는다", async () => {
    const user = renderPage();
    // 요청 순서: 0 = 페이지가 열릴 때의 GET(아직 응답 없음), 1 = 신청 POST, 2 = 다시 부른 GET
    await submitAndGetFull(user, 1);
    await fake.respond(2, sessionsBody({ period: "open", remaining: { "2027-01-09": 12, "2027-01-16": 3, "2027-01-23": 5 } }));
    await fake.respond(0, sessionsBody(OPEN));

    expect(option("1월 9일").textContent).toBe("1월 9일 (토) · 남은 자리 12");
    expect(cards().getByText("18명 신청 · 남은 자리 12")).toBeTruthy();
    expect(option("1월 16일").textContent).toBe("1월 16일 (토) · 마감");
  });

  test("SESSION_FULL을 또 받아도 GET은 더 부르지 않는다(모두 두 번)", async () => {
    const user = renderPage();
    await fake.respond(0, sessionsBody(OPEN));
    await submitAndGetFull(user, 1);
    await fake.respond(2, sessionsBody(OPEN));

    await user.selectOptions(sessionSelect(), "2027-01-23");
    await user.click(screen.getByRole("button", { name: "무료 실전 진단 신청하기" }));
    await act(async () => {});
    await fake.respond(3, failed(409, "SESSION_FULL", "자리 다 참 문구"));

    expect(option("1월 23일").textContent).toBe("1월 23일 (토) · 마감");
    expect(getCalls()).toHaveLength(2);
  });
});
