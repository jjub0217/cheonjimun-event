// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { FaqSection } from "@/app/_components/landing/FaqSection";

// 7구역 자주 묻는 질문의 순서(design-landing.md 3장 7구역, D77)

afterEach(cleanup);

test("카메라 질문은 리포트 범위 질문 바로 뒤에 있고, 취소 질문은 맨 끝이다", () => {
  const { container } = render(<FaqSection />);
  const questions = [...container.querySelectorAll("dt")].map((dt) => dt.textContent);
  expect(questions).toHaveLength(8);
  const report = questions.indexOf("리포트가 이해도까지 알려 주나요?");
  expect(questions[report + 1]).toBe("카메라 영상이 저장되나요?");
  expect(questions.at(-1)).toBe("회차를 바꾸거나 신청을 취소할 수 있나요?");
});

test("취소 질문의 답은 블록 둘이고, 블록마다 덧붙임을 작은 회색 글씨로 두며 취소 화면 링크는 그대로다", () => {
  render(<FaqSection />);
  const answer = screen.getByText("회차를 바꾸거나 신청을 취소할 수 있나요?").nextElementSibling!;
  const notes = [...answer.querySelectorAll("span.text-caption.text-ink-muted")].map((s) => s.textContent?.trim());
  expect(notes).toEqual([
    "신청 완료 화면에 나온 신청 번호와 신청할 때 적은 이메일 주소가 필요해요.",
    "다시 신청하는 사이에 자리가 찰 수 있어요.",
  ]);
  expect(screen.getByRole("link", { name: "신청 취소 화면" }).getAttribute("href")).toBe("/cancel");
});
