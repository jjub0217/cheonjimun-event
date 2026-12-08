// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { CancelFlow } from "@/app/_components/cancel/CancelFlow";
import { CANCEL_INTERNAL_ERROR_MESSAGE, CANCEL_NO_RESPONSE_MESSAGE } from "@/app/_components/cancel/cancel-data";
import { RESPONSE_WAIT_MS } from "@/app/_components/request";
import { createFakeFetch, failed, json, wait } from "./support/fake-fetch";

// 신청 취소 화면의 동작 테스트(plan.md 3-9). 입력 → 확인 → 취소됨 순서다(D47).
// 문구 글자는 design-landing.md 3장 "신청 취소 화면"에서 가져왔다. 서버가 보내는 문구는 테스트가 정한 값이다.

const ID = "app_0b9c1f42-7a3e-4d58-9f61-2c8ab5e4d017";
const CANCEL_LABEL = "신청 취소하기";
const SENDING_LABEL = "취소하는 중이에요";
const fake = createFakeFetch();

function setup() {
  const user = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });
  render(<CancelFlow />);
  return user;
}

async function toConfirm(user: ReturnType<typeof userEvent.setup>, id = ID, email = "student@example.com") {
  await user.type(screen.getByLabelText("신청 번호"), id);
  await user.type(screen.getByLabelText("이메일"), email);
  await user.click(screen.getByRole("button", { name: "다음" }));
}

// 줄이 갈라지지 않게 말을 span으로 묶어 둔 문장도 화면 글 전체에서 한 문장으로 찾는다
function sentence(text: string) {
  return document.body.textContent?.replace(/\s+/g, " ").includes(text);
}

function cancelButton() {
  return screen.getByRole("button", { name: new RegExp(`${CANCEL_LABEL}|${SENDING_LABEL}`) });
}

function backButton() {
  return screen.getByRole("button", { name: "돌아가기" });
}

function cancelled(): Response {
  return json(200, { applicationId: ID, sessionId: "2027-01-09", cancelledAt: "2026-12-20T09:00:00.000Z" });
}

beforeEach(() => fake.install());

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("입력", () => {
  test("첫 안내는 문장마다 줄을 바꾼다(12-08 사용자 요청)", () => {
    setup();
    const intro = screen.getByText("두 정보가 모두 일치해야 취소할 수 있어요.", { exact: false });
    const lines = intro.innerHTML.split("<br>").map((line) => line.replace(/<!--.*?-->/g, "").trim());
    expect(lines).toEqual([
      "신청 완료 화면에 나온 신청 번호와 신청할 때 적은 이메일 주소를 입력해 주세요.",
      "두 정보가 모두 일치해야 취소할 수 있어요.",
    ]);
  });

  test("번호 분실 안내와 회차 변경 안내는 신청 완료 화면, 자주 묻는 질문과 같은 낱말을 쓴다(12-08 사용자 결정)", () => {
    setup();
    expect(sentence("신청 번호를 이메일로 보내 드리지 않아서 다시 알려 드릴 방법이 없어요.")).toBeTruthy();
    // 회차 변경 안내는 핵심 문장 아래에 덧붙임을 작은 회색 글씨로 둔다
    const note = screen.getByText("다시 신청하는 사이에 자리가 찰 수 있어요.");
    expect(note.className).toContain("text-caption");
    expect(note.parentElement?.textContent?.replace(note.textContent!, "").trim()).toBe(
      "회차를 바꾸는 기능은 없어요. 먼저 취소한 뒤 다시 신청해 주세요.",
    );
  });

  test("신청 번호와 이메일 칸은 aria-required로 알리고, HTML required는 쓰지 않는다(이슈 #178)", () => {
    setup();
    for (const label of ["신청 번호", "이메일"]) {
      const field = screen.getByLabelText(label);
      expect(field.getAttribute("aria-required")).toBe("true");
      expect(field.hasAttribute("required")).toBe(false);
    }
  });

  test("빈 채로 다음을 누르면 확인 화면으로 가지 않고 칸마다 문구를 보여 준다", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: "다음" }));
    expect(screen.getByText("신청 번호를 적어 주세요.")).toBeTruthy();
    expect(screen.getByText("이메일을 적어 주세요.")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "이 신청을 취소할까요?" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByLabelText("신청 번호"));
    expect(fake.fetchMock).not.toHaveBeenCalled();
  });

  test("신청 번호 칸은 도움말 자리에 오류 문구를 보여 주고, 고치면 도움말이 돌아온다", async () => {
    const user = setup();
    const help = "신청 완료 화면에 나온 번호예요.";
    expect(screen.getByText(help)).toBeTruthy();
    await user.type(screen.getByLabelText("신청 번호"), "app_123");
    await user.click(screen.getByRole("button", { name: "다음" }));
    expect(
      screen.getByText("신청 번호 형식이 올바르지 않아요. 신청 완료 화면에 나온 번호를 그대로 적어 주세요."),
    ).toBeTruthy();
    expect(screen.queryByText(help)).toBeNull();

    await user.clear(screen.getByLabelText("신청 번호"));
    await user.type(screen.getByLabelText("신청 번호"), ID);
    expect(screen.getByText(help)).toBeTruthy();
  });
});

describe("확인", () => {
  test("서버에 묻지 않고 입력한 값을 그대로 보여 준다", async () => {
    const user = setup();
    await toConfirm(user);
    expect(screen.getByRole("heading", { name: "이 신청을 취소할까요?" })).toBeTruthy();
    expect(screen.getByText(ID)).toBeTruthy();
    expect(screen.getByText("student@example.com")).toBeTruthy();
    expect(fake.fetchMock).not.toHaveBeenCalled();
  });

  test("확인 화면 설명은 신청 완료 화면, 자주 묻는 질문과 같은 낱말을 쓴다(12-08 사용자 결정)", async () => {
    const user = setup();
    await toConfirm(user);
    expect(sentence("같은 이메일 주소로 다시 신청할 수는 있지만, 다시 신청하는 사이에 자리가 찰 수 있어요.")).toBeTruthy();
  });

  test("돌아가기를 누르면 입력한 값이 그대로 남는다(D54)", async () => {
    const user = setup();
    await toConfirm(user, ` ${ID} `, "Student@Example.com");
    await user.click(backButton());
    expect(screen.getByLabelText("신청 번호")).toHaveProperty("value", ` ${ID} `);
    expect(screen.getByLabelText("이메일")).toHaveProperty("value", "Student@Example.com");
  });

  test("신청 취소하기를 누르면 앞뒤 공백을 지운 값을 한 번만 보내고, 기다리는 동안 두 버튼을 막는다", async () => {
    const user = setup();
    await toConfirm(user, ` ${ID} `, " Student@Example.com ");
    await user.click(cancelButton());

    expect(fake.request(0)).toEqual({
      url: "/api/applications/cancel",
      body: { applicationId: ID, email: "student@example.com" },
    });
    expect(cancelButton().textContent).toBe(SENDING_LABEL);
    expect(cancelButton().getAttribute("aria-disabled")).toBe("true");
    expect(cancelButton().getAttribute("aria-busy")).toBe("true");
    expect(backButton().getAttribute("aria-disabled")).toBe("true");
    expect(screen.getByRole("status").textContent).toBe(SENDING_LABEL);

    await user.click(cancelButton());
    await user.click(backButton());
    expect(fake.fetchMock).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("heading", { name: "이 신청을 취소할까요?" })).toBeTruthy();
  });
});

describe("취소됨", () => {
  test("200이 오면 응답의 회차로 취소됨 화면을 그린다", async () => {
    const user = setup();
    await toConfirm(user);
    await user.click(cancelButton());
    await fake.respond(0, cancelled());

    const heading = screen.getByRole("heading", { name: "신청이 취소됐어요" });
    expect(document.activeElement).toBe(heading);
    expect(screen.getByText("1월 9일 (토) 오전 10시 회차 신청을 취소했어요.")).toBeTruthy();
    expect(screen.getByRole("link", { name: "다시 신청하기" }).getAttribute("href")).toBe("/#apply");
  });
});

describe("오류마다 신청 취소하기를 다시 누를 수 있는지(D54, D61)", () => {
  const blocked: [string, () => Response][] = [
    ["ALREADY_CANCELLED", () => failed(409, "ALREADY_CANCELLED", "이미 취소 문구")],
    ["APPLICATION_CLOSED", () => failed(409, "APPLICATION_CLOSED", "기간 아님 문구")],
    ["VALIDATION_FAILED", () => failed(400, "VALIDATION_FAILED", "다시 확인 문구", { email: "칸 문구" })],
    ["INVALID_JSON", () => failed(400, "INVALID_JSON", "보내지 못함 문구")],
  ];
  const retryable: [string, () => Response | Error, string][] = [
    ["APPLICATION_NOT_FOUND", () => failed(404, "APPLICATION_NOT_FOUND", "못 찾음 문구"), "못 찾음 문구"],
    ["INTERNAL_ERROR", () => failed(500, "INTERNAL_ERROR", "서버 문구"), "서버 문구"],
    ["표에 없는 코드", () => failed(503, "SOMETHING_NEW", "모르는 문구"), CANCEL_INTERNAL_ERROR_MESSAGE],
    ["응답을 받지 못함", () => new TypeError("Failed to fetch"), CANCEL_NO_RESPONSE_MESSAGE],
  ];

  test.each(blocked)("%s: 확인 화면에 머물고, 버튼을 못 누르게 하고, 돌아가기는 누를 수 있다", async (_code, response) => {
    const user = setup();
    await toConfirm(user);
    await user.click(cancelButton());
    await fake.respond(0, response());

    expect(screen.getByRole("heading", { name: "이 신청을 취소할까요?" })).toBeTruthy();
    const alert = screen.getByRole("alert");
    // 칸 문구(fields)는 쓰지 않고 한 줄만 보여 준다(D61)
    expect(screen.queryByText("칸 문구")).toBeNull();
    const button = cancelButton();
    expect(button.textContent).toBe(CANCEL_LABEL);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.getAttribute("aria-busy")).toBeNull();
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(document.getElementById(button.getAttribute("aria-describedby")!)).toBe(alert);
    expect(screen.getByRole("status").textContent).toBe(CANCEL_LABEL);
    expect(backButton().getAttribute("aria-disabled")).toBeNull();

    await user.click(button);
    expect(fake.fetchMock).toHaveBeenCalledTimes(1);
  });

  test.each(retryable)("%s: 문구를 보여 주고 버튼을 평소대로 되돌린다", async (_code, response, message) => {
    const user = setup();
    await toConfirm(user);
    await user.click(cancelButton());
    await fake.respond(0, response());

    expect(screen.getByRole("alert").textContent).toContain(message);
    expect(cancelButton().getAttribute("aria-disabled")).toBeNull();
    expect(cancelButton().getAttribute("aria-describedby")).toBeNull();
    expect(backButton().getAttribute("aria-disabled")).toBeNull();
    await user.click(cancelButton());
    expect(fake.fetchMock).toHaveBeenCalledTimes(2);
  });

  test("돌아가기로 갔다가 다음으로 다시 오면 오류를 지우고 다시 누를 수 있다. 입력을 고쳤는지는 따지지 않는다", async () => {
    const user = setup();
    await toConfirm(user);
    await user.click(cancelButton());
    await fake.respond(0, failed(409, "ALREADY_CANCELLED", "이미 취소 문구"));

    await user.click(backButton());
    await user.click(screen.getByRole("button", { name: "다음" }));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(cancelButton().getAttribute("aria-disabled")).toBeNull();
    await user.click(cancelButton());
    expect(fake.fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("응답을 받지 못한 경우(D49)", () => {
  test("기다리는 시간이 지나면 문구를 보여 주고 두 버튼을 되돌린다", async () => {
    const user = setup();
    await toConfirm(user);
    await user.click(cancelButton());

    await wait(RESPONSE_WAIT_MS - 1);
    expect(cancelButton().textContent).toBe(SENDING_LABEL);
    await wait(1);
    expect(screen.getByRole("alert").textContent).toContain(CANCEL_NO_RESPONSE_MESSAGE);
    expect(cancelButton().getAttribute("aria-disabled")).toBeNull();
    expect(backButton().getAttribute("aria-disabled")).toBeNull();
  });

  test("늦게 온 200은 취소됨 화면을 그리고, 그 뒤 응답은 화면을 덮지 않는다", async () => {
    const user = setup();
    await toConfirm(user);
    await user.click(cancelButton());
    await wait(RESPONSE_WAIT_MS);
    await user.click(cancelButton());

    await fake.respond(0, cancelled());
    expect(screen.getByRole("heading", { name: "신청이 취소됐어요" })).toBeTruthy();

    // 둘째 요청은 이미 취소된 신청이라 409가 온다
    await fake.respond(1, failed(409, "ALREADY_CANCELLED", "이미 취소 문구"));
    await wait(RESPONSE_WAIT_MS);
    expect(screen.getByRole("heading", { name: "신청이 취소됐어요" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
