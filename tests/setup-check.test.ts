import { describe, expect, it } from "vitest";

// CI에서 테스트 단계가 실제로 실행되는지 확인하기 위한 임시 테스트.
// 3일차에 신청 API 테스트가 생기면 지운다.
describe("테스트 실행 확인", () => {
  it("Vitest가 TypeScript 테스트 파일을 실행한다", () => {
    expect(1 + 1).toBe(2);
  });
});
