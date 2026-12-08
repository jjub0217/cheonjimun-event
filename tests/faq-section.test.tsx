// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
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
