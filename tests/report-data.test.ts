import { describe, expect, it } from "vitest";
import {
  PARAGRAPHS,
  barPercent,
  formatDuration,
  questionStatus,
} from "@/app/_components/landing/report-data";

// 3구역 리포트 미리보기의 숫자가 design-landing.md 3장 문구와 맞는지 확인한다.
describe("리포트 미리보기 예시 숫자", () => {
  it("문단별 시간을 문서와 같은 꼴로 적는다", () => {
    expect(PARAGRAPHS.map((p) => `${p.label} ${formatDuration(p.seconds)}`)).toEqual([
      "1문단 1분 10초",
      "2문단 2분 48초",
      "3문단 0분 16초",
      "4문단 3분 02초",
      "5문단 2분 26초",
    ]);
  });

  it("문단별 시간을 더하면 카드 머리의 전체 시간 9분 42초가 된다", () => {
    const total = PARAGRAPHS.reduce((sum, p) => sum + p.seconds, 0);
    expect(formatDuration(total)).toBe("9분 42초");
  });

  it("가장 오래 머문 문단을 100%로, 나머지를 그 비율로 그린다", () => {
    expect(barPercent(182, PARAGRAPHS)).toBe(100);
    expect(barPercent(16, PARAGRAPHS)).toBeCloseTo(8.79, 2);
  });

  it("판정 글자는 읽음 여부와 정답 여부를 함께 적는다", () => {
    expect(questionStatus({ label: "", read: false, correct: true })).toBe("근거 문단 안 읽음 · 정답");
    expect(questionStatus({ label: "", read: true, correct: false })).toBe("근거 문단 읽음 · 오답");
  });
});
