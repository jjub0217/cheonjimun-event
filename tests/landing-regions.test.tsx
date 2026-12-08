// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { ApplyDone } from "@/app/_components/landing/ApplyDone";
import { APPLY_HEADING_ID } from "@/app/_components/landing/apply-data";
import { FaqSection } from "@/app/_components/landing/FaqSection";
import { Hero } from "@/app/_components/landing/Hero";
import { ProblemSection } from "@/app/_components/landing/ProblemSection";
import { ProcessSection } from "@/app/_components/landing/ProcessSection";
import { ReportPreview } from "@/app/_components/landing/ReportPreview";

// 랜딩 구역마다 제목을 이름으로 단다(aria-labelledby, 이슈 #178).
// 회차와 신청 구역은 서버에서 값을 읽는 구역이라 빌드한 페이지를 Chrome 접근성 트리로 확인했다.

afterEach(cleanup);

test.each([
  ["첫 화면", Hero, /새 학년이 되기 전/],
  ["문제", ProblemSection, /^문제를 맞혔어도/],
  ["진행 방식", ProcessSection, "신청부터 리포트까지 네 걸음"],
  ["리포트", ReportPreview, "문제마다 근거 문단을 읽었는지 보여 줘요"],
  ["자주 묻는 질문", FaqSection, "자주 묻는 질문"],
] as const)("%s 구역은 제목을 이름으로 가진 구역이다", (_, Section, name) => {
  render(<Section />);
  const region = screen.getByRole("region", { name });
  const heading = document.getElementById(region.getAttribute("aria-labelledby")!)!;
  expect(heading.tagName).toMatch(/^H[12]$/);
  expect(region.contains(heading)).toBe(true);
});

test("신청 완료 제목은 신청 구역 이름이 가리키는 id를 이어받는다", () => {
  render(<ApplyDone applied={{ applicationId: "app_0b9c1f42-7a3e-4d58-9f61-2c8ab5e4d017", sessionId: "2027-01-23" }} />);
  expect(document.getElementById(APPLY_HEADING_ID)?.textContent).toBe("신청이 끝났어요");
});
