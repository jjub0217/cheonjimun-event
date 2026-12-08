// @vitest-environment jsdom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { APP_STORE_URL, ApplyDone, COPIED_MS, PLAY_STORE_URL } from "@/app/_components/landing/ApplyDone";

// 신청 완료 화면(design-landing.md 3장 "신청 완료 화면", plan.md 3-9).

const ID = "app_0b9c1f42-7a3e-4d58-9f61-2c8ab5e4d017";
const COPY = "번호 복사하기";
const COPIED = "복사했어요";
const FAILED = "복사하지 못했어요. 번호를 길게 누르거나 끌어서 직접 복사해 주세요.";

function setClipboard(writeText: ((text: string) => Promise<void>) | undefined) {
  Object.defineProperty(navigator, "clipboard", {
    value: writeText ? { writeText } : undefined,
    configurable: true,
  });
}

async function click(element: HTMLElement) {
  await act(async () => {
    element.click();
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  render(<ApplyDone applied={{ applicationId: ID, sessionId: "2027-01-23" }} />);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("신청 완료 화면", () => {
  test("신청 번호와 번호 안내, 취소 안내와 /cancel 링크를 보여 준다", () => {
    expect(screen.getByText(ID)).toBeTruthy();
    expect(screen.getByText("1월 23일 (토) 오전 10시 회차로 신청했어요.")).toBeTruthy();
    expect(screen.getByText(/신청을 취소할 때 이 번호가 필요해요/)).toBeTruthy();
    expect(screen.getByRole("heading", { name: "취소하려면" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "신청 취소 화면 열기" }).getAttribute("href")).toBe("/cancel");
  });

  test("앱 설치 줄에 구글 플레이와 앱스토어 배지 링크를 새 탭으로 열리게 두고, 새 창이라는 것을 이름에 알린다(이슈 #196)", () => {
    expect(PLAY_STORE_URL).toBe("https://play.google.com/store/apps/details?id=camp.visual.cheonjimun&gl=kr");
    expect(APP_STORE_URL).toBe("https://apps.apple.com/kr/app/%EC%B2%9C%EC%A7%80%EB%AC%B8/id6813396026");
    const links = [
      ["구글 플레이에서 천지문 받기(새 창으로 열림)", PLAY_STORE_URL],
      ["앱스토어에서 천지문 받기(새 창으로 열림)", APP_STORE_URL],
    ] as const;
    for (const [name, href] of links) {
      const link = screen.getByRole("link", { name });
      expect(link.getAttribute("href")).toBe(href);
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toBe("noopener noreferrer");
      expect(link.closest("li")?.textContent).toMatch(/^천지문 앱을 설치해요\./);
      // 배지만 두고 링크 이름은 배지 alt에서 온다. 배지 아래 보이는 문구는 없다.
      const badge = link.querySelector("img");
      expect(badge?.getAttribute("alt")).toBe(name.replace("(새 창으로 열림)", ""));
      expect(link.textContent).toBe("(새 창으로 열림)");
    }
  });

  test("취소 안내는 블록 둘로 나누고, 블록마다 핵심 문장 아래에 덧붙임을 작은 회색 글씨로 둔다", () => {
    const box = screen.getByRole("heading", { name: "취소하려면" }).parentElement!;
    const blocks = [...box.querySelectorAll("p")].map((p) => [
      p.firstChild?.textContent?.trim(),
      p.querySelector("span.text-caption.text-ink-muted")?.textContent,
    ]);
    expect(blocks).toEqual([
      ["2027년 1월 6일까지 신청 취소 화면에서 취소할 수 있어요.", "신청 번호와 신청할 때 적은 이메일 주소가 필요해요."],
      ["회차를 바꾸려면 먼저 취소한 뒤 다시 신청해 주세요.", "다시 신청하는 사이에 자리가 찰 수 있어요."],
    ]);
  });

  test("번호 복사하기를 누르면 번호를 복사하고 잠깐 복사했어요로 바꿨다가 되돌린다", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    setClipboard(writeText);
    await click(screen.getByRole("button", { name: COPY }));

    expect(writeText).toHaveBeenCalledWith(ID);
    expect(screen.getByRole("button", { name: COPIED })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe(COPIED);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(COPIED_MS);
    });
    expect(screen.getByRole("button", { name: COPY })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("");
  });

  test("두 상태의 글을 버튼 안에 늘 함께 두고, 지금 아닌 쪽만 숨겨 버튼 너비가 바뀌지 않게 한다(이슈 #180)", async () => {
    setClipboard(vi.fn(() => Promise.resolve()));
    const button = screen.getByRole("button", { name: COPY });
    // 버튼 너비는 두 글 가운데 긴 쪽이 정한다. 그래서 두 글이 상태와 상관없이 늘 버튼 안에 있어야 한다.
    const labels = () =>
      [...button.children].map((span) => [span.textContent, span.getAttribute("aria-hidden"), span.classList.contains("invisible")]);
    expect(labels()).toEqual([
      [COPY, null, false],
      [COPIED, "true", true],
    ]);

    await click(button);
    expect(screen.getByRole("button", { name: COPIED })).toBe(button);
    expect(labels()).toEqual([
      [COPY, "true", true],
      [COPIED, null, false],
    ]);
  });

  test("브라우저가 복사를 막으면 직접 복사하라는 안내를 보여 준다", async () => {
    setClipboard(() => Promise.reject(new Error("NotAllowedError")));
    await click(screen.getByRole("button", { name: COPY }));
    expect(screen.getByRole("alert").textContent).toBe(FAILED);
    expect(screen.getByRole("button", { name: COPY })).toBeTruthy();
  });

  test("복사 기능이 없는 브라우저(보안 연결이 아님 등)도 같은 안내를 보여 준다", async () => {
    setClipboard(undefined);
    await click(screen.getByRole("button", { name: COPY }));
    expect(screen.getByRole("alert").textContent).toBe(FAILED);
  });
});
