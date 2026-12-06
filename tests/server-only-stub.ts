// 테스트에서만 쓰는 빈 파일. vitest.config.mts가 "server-only"를 이 파일로 바꿔 끼운다.
// Next.js는 빌드할 때 "server-only"를 직접 처리해, 화면 코드가 서버 전용 파일을 가져다 쓰면 빌드를 멈춘다.
// Vitest는 Next.js를 거치지 않아서 이 바꿔 끼우기가 없으면 "server-only를 찾을 수 없다"며 실패한다.
export {};
