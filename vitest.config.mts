import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // tsconfig.json의 "@/*" 경로 별칭을 테스트에서도 그대로 쓴다
  resolve: {
    tsconfigPaths: true,
    // lib/applications/service.ts와 repository.ts의 import "server-only"를 테스트에서는 빈 파일로 바꾼다.
    // 빌드에서는 Next.js가 직접 처리하므로 이 설정과 상관없다(이슈 #78).
    alias: { "server-only": fileURLToPath(new URL("./tests/server-only-stub.ts", import.meta.url)) },
  },
  test: {
    // 테스트 대상이 서버 코드(API, 검사 규칙)라 브라우저 흉내(jsdom) 없이 Node 환경에서 돌린다
    environment: "node",
  },
});
