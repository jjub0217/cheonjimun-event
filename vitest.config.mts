import { defineConfig } from "vitest/config";

export default defineConfig({
  // tsconfig.json의 "@/*" 경로 별칭을 테스트에서도 그대로 쓴다
  resolve: { tsconfigPaths: true },
  test: {
    // 테스트 대상이 서버 코드(API, 검사 규칙)라 브라우저 흉내(jsdom) 없이 Node 환경에서 돌린다
    environment: "node",
  },
});
