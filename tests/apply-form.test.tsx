// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ApplyForm } from "@/app/_components/landing/ApplyForm";
import { INTERNAL_ERROR_MESSAGE, NO_RESPONSE_MESSAGE } from "@/app/_components/landing/apply-data";
import { RESPONSE_WAIT_MS } from "@/app/_components/request";

// 신청 폼의 동작 테스트(plan.md 3-6). 서버 대신 fetch를 바꿔 끼워 응답을 정한다.
// 문구 글자는 design-landing.md 3장 6구역 표에서 가져왔다. 서버가 보내는 문구는 테스트가 정한 값이다.

const SEATS = { "2027-01-09": 0, "2027-01-16": 19, "2027-01-23": 30 } as const;
const APPLICATION_ID = "app_0b9c1f42-7a3e-4d58-9f61-2c8ab5e4d017";
const IDLE_LABEL = "무료 실전 진단 신청하기";
const SENDING_LABEL = "신청하는 중이에요";

type Deferred = { resolve: (value: Response) => void; reject: (reason: unknown) => void };
let pending: Deferred[] = [];
const fetchMock = vi.fn(
  () =>
    new Promise<Response>((resolve, reject) => {
      pending.push({ resolve, reject });
    }),
);

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function created(): Response {
  return json(201, { applicationId: APPLICATION_ID, sessionId: "2027-01-16", createdAt: "2026-12-20T09:00:00.000Z" });
}

function failed(status: number, code: string, message: string, fields?: Record<string, string>): Response {
  return json(status, { error: { code, message, ...(fields && { fields }) } });
}

// n번째 요청(0부터)에 응답을 보낸다
async function respond(index: number, response: Response | Error) {
  await act(async () => {
    if (response instanceof Error) pending[index].reject(response);
    else pending[index].resolve(response);
  });
}

async function wait(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

function setup() {
  const user = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });
  render(<ApplyForm remaining={SEATS} />);
  return user;
}

async function fillValid(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("이름"), "김천지");
  await user.type(screen.getByLabelText("이메일"), "student@example.com");
  await user.selectOptions(screen.getByLabelText("학년"), "high2");
  await user.selectOptions(screen.getByLabelText("진단 회차"), "2027-01-16");
  await user.click(screen.getByRole("checkbox", { name: /만 14세 이상입니다/ }));
  await user.click(screen.getByRole("checkbox", { name: "(필수) 개인정보 수집·이용에 동의합니다" }));
}

function submitButton() {
  return screen.getByRole("button", { name: new RegExp(`${IDLE_LABEL}|${SENDING_LABEL}`) });
}

beforeEach(() => {
  vi.useFakeTimers();
  pending = [];
  fetchMock.mockClear();
  vi.stubGlobal("fetch", fetchMock);
  // React Testing Library는 가짜 시계를 jest의 것만 알아본다. 모르면 setTimeout(0)을 기다리다 멈춘다.
  // jest.advanceTimersByTime 자리에 vitest의 같은 함수를 끼워 넣어 시계를 넘기게 한다.
  vi.stubGlobal("jest", { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("칸", () => {
  test("회차 보기에 남은 자리를 적고, 0인 회차는 마감으로 적어 고를 수 없게 한다", () => {
    setup();
    const select = screen.getByLabelText("진단 회차");
    expect(within(select).getByRole("option", { name: "1월 9일 (토) · 마감" })).toHaveProperty("disabled", true);
    expect(within(select).getByRole("option", { name: "1월 16일 (토) · 남은 자리 19" })).toHaveProperty(
      "disabled",
      false,
    );
  });

  test("개인정보 동의 설명 아래에 동의 거부 안내가 있다(D50)", () => {
    setup();
    const privacy = screen.getByRole("checkbox", { name: "(필수) 개인정보 수집·이용에 동의합니다" });
    expect(privacy.getAttribute("aria-describedby")).toBeTruthy();
    const description = document.getElementById(privacy.getAttribute("aria-describedby")!.split(" ")[0])!;
    expect(description.textContent).toContain("동의를 거부할 수 있습니다. 다만 동의하지 않으면 신청할 수 없습니다.");
  });
  test("만 14세 이상 확인 칸은 개인정보 동의 칸과 따로, 그 앞에 있다(D75)", () => {
    setup();
    const age = screen.getByRole("checkbox", { name: /만 14세 이상입니다/ }) as HTMLInputElement;
    const privacy = screen.getByRole("checkbox", { name: "(필수) 개인정보 수집·이용에 동의합니다" });
    expect(age).not.toBe(privacy);
    expect(age.name).toBe("isAge14OrOver");
    expect(age.checked).toBe(false);
    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes.indexOf(age)).toBe(checkboxes.indexOf(privacy) - 1);
    // 설명이 없는 칸이라 오류가 없을 때는 이어 읽을 문구가 없다
    expect(age.getAttribute("aria-describedby")).toBeNull();
  });

  test("채워야 하는 칸 여섯은 aria-required로 알리고, 선택 칸은 알리지 않는다(이슈 #178)", () => {
    setup();
    for (const label of ["이름", "이메일", "학년", "진단 회차"]) {
      const field = screen.getByLabelText(label);
      expect(field.getAttribute("aria-required")).toBe("true");
      // 브라우저 말풍선을 띄우지 않으려고 HTML required는 쓰지 않는다
      expect(field.hasAttribute("required")).toBe(false);
    }
    const required = screen.getAllByRole("checkbox").filter((box) => box.getAttribute("aria-required") === "true");
    expect(required.map((box) => (box as HTMLInputElement).name)).toEqual(["isAge14OrOver", "agreedToPrivacy"]);
  });

  test("선택 동의는 마케팅 목적 개인정보 동의와 광고성 정보 수신 동의 두 칸이고, 처음엔 둘 다 꺼져 있으며 서로 묶이지 않는다(D80)", async () => {
    const user = setup();
    const names = screen.getAllByRole("checkbox").map((box) => (box as HTMLInputElement).name);
    expect(names).toEqual(["isAge14OrOver", "agreedToPrivacy", "agreedToMarketing", "agreedToAdvertising"]);
    const marketing = screen.getByRole("checkbox", { name: "(선택) 마케팅 목적 개인정보 수집·이용에 동의합니다" }) as HTMLInputElement;
    const advertising = screen.getByRole("checkbox", { name: "(선택) 천지문의 광고성 정보 수신에 동의합니다" }) as HTMLInputElement;
    expect(marketing.checked).toBe(false);
    expect(advertising.checked).toBe(false);
    await user.click(advertising);
    expect(advertising.checked).toBe(true);
    expect(marketing.checked).toBe(false);
  });

  test("동의 설명은 처음에 접혀 있고, 화살표 버튼을 누르면 펼쳐지며 체크는 그대로다", async () => {
    const user = setup();
    const privacy = screen.getByRole("checkbox", { name: "(필수) 개인정보 수집·이용에 동의합니다" }) as HTMLInputElement;
    const toggle = screen.getByRole("button", { name: "개인정보 수집·이용 동의 내용 보기" });
    const description = document.getElementById(toggle.getAttribute("aria-controls")!)!;
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(description.hidden).toBe(true);
    // 접혀 있어도 체크 칸은 설명을 가리킨다
    expect(privacy.getAttribute("aria-describedby")).toBe(description.id);

    await user.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(description.hidden).toBe(false);
    expect(privacy.checked).toBe(false);

    // 칸 이름을 누르면 체크만 바뀌고 펼침 상태는 그대로다
    await user.click(privacy.labels![0]);
    expect(privacy.checked).toBe(true);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");

    await user.click(toggle);
    expect(description.hidden).toBe(true);
    expect(privacy.checked).toBe(true);
  });

  test("설명이 있는 칸 셋에만 펼치기 버튼이 있다", () => {
    setup();
    expect(screen.getAllByRole("button", { name: /내용 보기$/ }).map((button) => button.getAttribute("aria-label"))).toEqual([
      "개인정보 수집·이용 동의 내용 보기",
      "마케팅 목적 개인정보 수집·이용 동의 내용 보기",
      "광고성 정보 수신 동의 내용 보기",
    ]);
  });

  test("설명이 접혀 있어도 개인정보 동의 오류 문구는 보인다", async () => {
    const user = setup();
    await user.click(submitButton());
    const privacy = screen.getByRole("checkbox", { name: "(필수) 개인정보 수집·이용에 동의합니다" });
    expect(screen.getByRole("button", { name: "개인정보 수집·이용 동의 내용 보기" }).getAttribute("aria-expanded")).toBe("false");
    const errorId = privacy.getAttribute("aria-describedby")!.split(" ")[1];
    const error = document.getElementById(errorId)!;
    expect(error.textContent).toBeTruthy();
    expect(error.closest("[hidden]")).toBeNull();
  });

  test("체크 칸 둘레의 넓힌 자리를 눌러도 체크가 바뀌고, 칸마다 label은 보이는 글 하나뿐이다(4-1, 4-2)", async () => {
    const user = setup();
    for (const checkbox of screen.getAllByRole("checkbox") as HTMLInputElement[]) {
      // label이 둘이면 첫 label만 읽는 화면 읽기 프로그램이 있다(axe form-field-multiple-labels)
      expect(checkbox.labels?.length).toBe(1);
      const visible = checkbox.labels![0];
      expect(visible.textContent).toBeTruthy();
      expect(screen.getByRole("checkbox", { name: visible.textContent! })).toBe(checkbox);
      const hitArea = checkbox.parentElement!.querySelector("span[aria-hidden='true']") as HTMLElement;
      const before = checkbox.checked;
      await user.click(hitArea);
      expect(checkbox.checked).toBe(!before);
    }
  });
});

describe("칸별 오류 표시", () => {
  test("빈 채로 누르면 요청을 보내지 않고 칸마다 문구를 보여 준다", async () => {
    const user = setup();
    await user.click(submitButton());

    expect(fetchMock).not.toHaveBeenCalled();
    const name = screen.getByLabelText("이름");
    expect(name.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("이름을 적어 주세요.")).toBeTruthy();
    expect(screen.getByText("이메일을 적어 주세요.")).toBeTruthy();
    expect(screen.getByText("학년을 골라 주세요.")).toBeTruthy();
    expect(screen.getByText("진단 회차를 골라 주세요.")).toBeTruthy();
    expect(screen.getByText("개인정보 수집·이용에 동의해야 신청할 수 있어요.")).toBeTruthy();
    // 첫 번째 틀린 칸으로 초점을 옮긴다
    expect(document.activeElement).toBe(name);
  });

  test("만 14세 이상 확인 칸만 비우면 요청을 보내지 않고 그 칸으로 초점을 옮긴다(D75)", async () => {
    const user = setup();
    await fillValid(user);
    const age = screen.getByRole("checkbox", { name: /만 14세 이상입니다/ });
    await user.click(age);
    await user.click(submitButton());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(age.getAttribute("aria-invalid")).toBe("true");
    // 오류 문구와 이어져 있다. 문구 글자는 확인하지 않는다(D43).
    const describedBy = age.getAttribute("aria-describedby")!;
    expect(document.getElementById(describedBy)?.textContent).toBeTruthy();
    // 개인정보 동의 칸은 체크했으니 오류가 없다
    const privacy = screen.getByRole("checkbox", { name: "(필수) 개인정보 수집·이용에 동의합니다" });
    expect(privacy.getAttribute("aria-invalid")).toBeNull();
    expect(document.activeElement).toBe(age);
  });

  test("칸과 문구를 aria-describedby로 잇는다", async () => {
    const user = setup();
    await user.click(submitButton());
    const name = screen.getByLabelText("이름");
    const describedBy = name.getAttribute("aria-describedby")!;
    expect(document.getElementById(describedBy)?.textContent).toBe("이름을 적어 주세요.");
  });

  test("이메일 칸은 도움말 자리에 오류 문구를 보여 주고, 오류가 풀리면 도움말이 돌아온다", async () => {
    const user = setup();
    const help = "천지문 앱에 가입할 때도 같은 이메일을 써 주세요.";
    expect(screen.getByText(help)).toBeTruthy();

    await user.type(screen.getByLabelText("이메일"), "student@");
    await user.click(submitButton());
    expect(screen.getByText("이메일 형식이 올바르지 않아요.")).toBeTruthy();
    expect(screen.queryByText(help)).toBeNull();

    await user.type(screen.getByLabelText("이메일"), "example.com");
    expect(screen.queryByText("이메일 형식이 올바르지 않아요.")).toBeNull();
    expect(screen.getByText(help)).toBeTruthy();
    expect(screen.getByLabelText("이메일").getAttribute("aria-invalid")).toBeNull();
  });

  test("학년 칸도 도움말 자리에 오류 문구를 보여 주고, 고르면 도움말이 돌아온다(D74)", async () => {
    const user = setup();
    const grade = screen.getByLabelText("학년");
    const help = "2027년 3월 기준 학년을 골라 주세요.";
    expect(document.getElementById(grade.getAttribute("aria-describedby")!)?.textContent).toBe(help);

    await user.click(submitButton());
    expect(grade.getAttribute("aria-invalid")).toBe("true");
    expect(screen.queryByText(help)).toBeNull();
    // 오류 문구가 도움말 자리를 쓰므로 칸과 이어진 문구는 오류 문구 하나다
    expect(document.getElementById(grade.getAttribute("aria-describedby")!)?.textContent).toBe("학년을 골라 주세요.");

    await user.selectOptions(grade, "high1");
    expect(grade.getAttribute("aria-invalid")).toBeNull();
    expect(document.getElementById(grade.getAttribute("aria-describedby")!)?.textContent).toBe(help);
  });

  test("서버가 돌려준 칸별 문구와 폼 위쪽 문구를 보여 준다", async () => {
    const user = setup();
    await fillValid(user);
    await user.click(submitButton());
    await respond(0, failed(400, "VALIDATION_FAILED", "적은 내용을 다시 확인해 주세요.", { name: "서버가 본 이름 오류" }));

    expect(screen.getByRole("alert").textContent).toContain("적은 내용을 다시 확인해 주세요.");
    expect(screen.getByText("서버가 본 이름 오류")).toBeTruthy();
    expect(screen.getByLabelText("이름").getAttribute("aria-invalid")).toBe("true");
  });
  test("서버가 칸 오류를 보내면 첫 번째 틀린 칸으로 초점을 옮기고, 그 칸은 오류 문구와 이어져 있다(4-2)", async () => {
    const user = setup();
    await fillValid(user);
    await user.click(submitButton());
    expect(document.activeElement).toBe(submitButton());
    // 순서는 칸 순서를 따른다. 서버가 회차를 먼저 적어 보내도 이메일이 먼저다.
    await respond(
      0,
      failed(400, "VALIDATION_FAILED", "적은 내용을 다시 확인해 주세요.", {
        sessionId: "서버가 본 회차 오류",
        email: "서버가 본 이메일 오류",
      }),
    );

    const email = screen.getByLabelText("이메일");
    expect(document.activeElement).toBe(email);
    const described = email.getAttribute("aria-describedby")!.split(" ").map((id) => document.getElementById(id)?.textContent);
    expect(described.join(" ")).toContain("서버가 본 이메일 오류");
  });

  test("기다리는 동안 다른 칸으로 옮겨 갔으면 늦게 온 칸 오류가 그 초점을 빼앗지 않는다(PR #154 AI 리뷰)", async () => {
    const user = setup();
    await fillValid(user);
    await user.click(submitButton());
    const name = screen.getByLabelText("이름");
    await user.click(name);
    await respond(0, failed(400, "VALIDATION_FAILED", "적은 내용을 다시 확인해 주세요.", { email: "서버가 본 이메일 오류" }));

    expect(document.activeElement).toBe(name);
    // 문구는 그대로 보인다
    expect(screen.getByText("서버가 본 이메일 오류")).toBeTruthy();
  });

  test("칸 오류가 없는 서버 오류는 초점을 옮기지 않는다", async () => {
    const user = setup();
    await fillValid(user);
    await user.click(submitButton());
    await respond(0, failed(409, "DUPLICATE_APPLICATION", "중복 문구"));
    expect(document.activeElement).toBe(submitButton());
  });
});

describe("보내는 중", () => {
  test("고른 값을 보내고, 응답이 올 때까지 버튼 말을 바꾸고 다시 보내지 않는다", async () => {
    const user = setup();
    await fillValid(user);
    await user.click(submitButton());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("/api/applications");
    expect(JSON.parse(init.body as string)).toEqual({
      name: "김천지",
      email: "student@example.com",
      grade: "high2",
      sessionId: "2027-01-16",
      isAge14OrOver: true,
      agreedToPrivacy: true,
      agreedToMarketing: false,
      agreedToAdvertising: false,
    });

    const button = submitButton();
    expect(button.textContent).toBe(SENDING_LABEL);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.getAttribute("aria-busy")).toBe("true");
    // disabled를 쓰지 않아 초점이 버튼에 남는다
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(screen.getByRole("status").textContent).toBe(SENDING_LABEL);

    await user.click(button);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("성공 화면", () => {
  test("201이 오면 폼 자리에 완료 화면을 그린다", async () => {
    const user = setup();
    await fillValid(user);
    await user.click(submitButton());
    await respond(0, created());

    const heading = screen.getByRole("heading", { name: "신청이 끝났어요" });
    expect(document.activeElement).toBe(heading);
    expect(screen.getByText("1월 16일 (토) 오전 10시 회차로 신청했어요.")).toBeTruthy();
    expect(screen.getByText(APPLICATION_ID)).toBeTruthy();
    expect(screen.queryByLabelText("이름")).toBeNull();
  });
});

describe("오류마다 버튼을 다시 누를 수 있는지(D65)", () => {
  const retryable: [string, () => Response | Error, string][] = [
    ["INVALID_JSON", () => failed(400, "INVALID_JSON", "보내지 못함 문구"), "보내지 못함 문구"],
    ["VALIDATION_FAILED", () => failed(400, "VALIDATION_FAILED", "다시 확인 문구"), "다시 확인 문구"],
    ["DUPLICATE_APPLICATION", () => failed(409, "DUPLICATE_APPLICATION", "중복 문구"), "중복 문구"],
    ["SESSION_FULL", () => failed(409, "SESSION_FULL", "자리 다 참 문구"), "자리 다 참 문구"],
    ["INTERNAL_ERROR", () => failed(500, "INTERNAL_ERROR", INTERNAL_ERROR_MESSAGE), INTERNAL_ERROR_MESSAGE],
    ["표에 없는 코드", () => failed(503, "SOMETHING_NEW", "모르는 문구"), INTERNAL_ERROR_MESSAGE],
    ["응답을 받지 못함", () => new TypeError("Failed to fetch"), NO_RESPONSE_MESSAGE],
  ];

  test.each(retryable)("%s: 문구를 보여 주고 버튼을 평소대로 되돌린다", async (_name, response, message) => {
    const user = setup();
    await fillValid(user);
    await user.click(submitButton());
    await respond(0, response());

    expect(screen.getByRole("alert").textContent).toContain(message);
    const button = submitButton();
    expect(button.textContent).toBe(IDLE_LABEL);
    expect(button.getAttribute("aria-disabled")).toBeNull();
    expect(button.getAttribute("aria-describedby")).toBeNull();
    expect(screen.getByRole("status").textContent).toBe(IDLE_LABEL);

    await user.click(button);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("APPLICATION_CLOSED: 버튼을 못 누르게 하고, 칸을 고쳐도 풀지 않는다", async () => {
    const user = setup();
    await fillValid(user);
    await user.click(submitButton());
    await respond(0, failed(409, "APPLICATION_CLOSED", "기간 아님 문구"));

    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("기간 아님 문구");
    const button = submitButton();
    // 말은 평소대로 되돌리고 모양만 바꾼다(design-visual.md 10장)
    expect(button.textContent).toBe(IDLE_LABEL);
    expect(button.getAttribute("aria-disabled")).toBe("true");
    expect(button.hasAttribute("disabled")).toBe(false);
    expect(button.getAttribute("aria-busy")).toBeNull();
    expect(document.getElementById(button.getAttribute("aria-describedby")!)).toBe(alert);
    expect(screen.getByRole("status").textContent).toBe(IDLE_LABEL);

    await user.click(button);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await user.type(screen.getByLabelText("이름"), "수정");
    await user.click(button);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(button.getAttribute("aria-disabled")).toBe("true");
  });
});

describe("응답을 받지 못한 경우(D49)", () => {
  test(`${RESPONSE_WAIT_MS}ms가 지나면 문구를 보여 주고, 버튼을 되돌리고, 입력한 값을 남긴다`, async () => {
    expect(RESPONSE_WAIT_MS).toBe(10_000);
    const user = setup();
    await fillValid(user);
    await user.click(submitButton());

    await wait(RESPONSE_WAIT_MS - 1);
    expect(submitButton().textContent).toBe(SENDING_LABEL);
    expect(screen.queryByRole("alert")).toBeNull();

    await wait(1);
    expect(screen.getByRole("alert").textContent).toContain(NO_RESPONSE_MESSAGE);
    expect(submitButton().textContent).toBe(IDLE_LABEL);
    expect(submitButton().getAttribute("aria-disabled")).toBeNull();
    expect(screen.getByLabelText("이름")).toHaveProperty("value", "김천지");
    expect(screen.getByLabelText("진단 회차")).toHaveProperty("value", "2027-01-16");

    await user.click(submitButton());
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("늦게 온 201이 완료 화면을 그리고, 그 뒤에 오는 응답은 화면을 덮지 않는다", async () => {
    const user = setup();
    await fillValid(user);
    await user.click(submitButton());
    await wait(RESPONSE_WAIT_MS);
    await user.click(submitButton());
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // 첫 요청의 201이 늦게 온다
    await respond(0, created());
    expect(screen.getByRole("heading", { name: "신청이 끝났어요" })).toBeTruthy();
    expect(screen.getByText(APPLICATION_ID)).toBeTruthy();

    // 둘째 요청의 409, 응답을 받지 못함 시간도 완료 화면을 덮지 않는다
    await respond(1, failed(409, "DUPLICATE_APPLICATION", "중복 문구"));
    await wait(RESPONSE_WAIT_MS);
    expect(screen.getByRole("heading", { name: "신청이 끝났어요" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("완료 화면 뒤에 늦게 온 500과 끊긴 연결도 화면을 덮지 않는다", async () => {
    const user = setup();
    await fillValid(user);
    await user.click(submitButton());
    await wait(RESPONSE_WAIT_MS);
    await user.click(submitButton());
    await wait(RESPONSE_WAIT_MS);
    await user.click(submitButton());
    expect(fetchMock).toHaveBeenCalledTimes(3);

    await respond(1, created());
    await respond(0, failed(500, "INTERNAL_ERROR", INTERNAL_ERROR_MESSAGE));
    await respond(2, new TypeError("Failed to fetch"));
    expect(screen.getByRole("heading", { name: "신청이 끝났어요" })).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  test("오류 응답끼리는 뒤에 온 것이 이긴다", async () => {
    const user = setup();
    await fillValid(user);
    await user.click(submitButton());
    await wait(RESPONSE_WAIT_MS);
    expect(screen.getByRole("alert").textContent).toContain(NO_RESPONSE_MESSAGE);

    await respond(0, failed(409, "SESSION_FULL", "자리 다 참 문구"));
    expect(screen.getByRole("alert").textContent).toContain("자리 다 참 문구");
  });

  test("응답 본문을 읽지 못하면 응답을 받지 못한 것으로 본다", async () => {
    const user = setup();
    await fillValid(user);
    await user.click(submitButton());
    await respond(0, new Response("<html>bad gateway</html>", { status: 502 }));
    expect(screen.getByRole("alert").textContent).toContain(NO_RESPONSE_MESSAGE);
  });
});
