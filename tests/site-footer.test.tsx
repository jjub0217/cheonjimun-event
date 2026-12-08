// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { SiteFooter } from "@/app/_components/landing/SiteFooter";

// 바닥글 깃허브 저장소 링크(D33, plan.md 4-2)

afterEach(cleanup);

test("저장소 링크는 어두운 구역 안에 있고, 이름만 읽어도 갈 곳을 알 수 있으며, 같은 탭에서 열린다", () => {
  render(<SiteFooter />);
  const link = screen.getByRole("link", { name: "이 페이지의 코드 보기 (GitHub)" });
  expect(link.getAttribute("href")).toBe("https://github.com/jjub0217/cheonjimun-event");
  expect(link.getAttribute("target")).toBeNull();
  // 어두운 구역이라 초점 테두리가 focus-brand로 바뀐다(design-visual.md 4장)
  expect(link.closest("[data-zone='dark']")).toBeTruthy();
});
