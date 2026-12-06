import { afterEach, describe, expect, it, vi } from "vitest";
import { REPOSITORY_GLOBAL_KEY } from "@/lib/applications/repository";

// Next.js는 페이지와 API를 따로 묶어서, 같은 서버 안에서도 repository.ts가 두 번 불릴 수 있다.
// 12-06에 직접 빌드해 확인했다: API로 신청해 201을 받은 뒤에도 페이지가 센 남은 자리는 30 그대로였다.
// 여기서는 모듈을 두 번 새로 불러 그 상황을 흉내 낸다.

afterEach(() => {
  Reflect.deleteProperty(globalThis, REPOSITORY_GLOBAL_KEY);
});

describe("서버가 함께 쓰는 저장소", () => {
  it("모듈을 따로 불러도 같은 저장소를 본다", async () => {
    vi.resetModules();
    const first = await import("@/lib/applications/repository");
    vi.resetModules();
    const second = await import("@/lib/applications/repository");

    expect(second.applicationRepository).toBe(first.applicationRepository);
  });
});
