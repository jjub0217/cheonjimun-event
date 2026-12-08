// 서버 전용이다. 브라우저에서 도는 컴포넌트가 가져다 쓰면 빌드가 멈춘다(이슈 #78).
import "server-only";
import type { SessionId } from "./event";
import type { Grade } from "./schema";

// 저장하는 신청 하나
export type Application = {
  id: string; // "app_" + UUID
  name: string;
  email: string; // 소문자, 공백 제거된 값
  grade: Grade;
  sessionId: SessionId;
  agreedToMarketing: boolean;
  agreedToAdvertising: boolean;
  createdAt: Date;
  cancelledAt: Date | null; // 취소하면 지우지 않고 시각을 적는다(D35)
};

// 저장소 약속. 규칙(기간, 중복, 정원, 취소된 것 빼기)은 service.ts가 맡고, 여기는 저장과 조회만 한다.
// DB로 옮기면 이 약속을 지키는 구현 하나만 새로 만든다(D5).
//
// 메서드를 동기 함수로 둔 이유: service.ts가 "정원 확인 → 저장"을 하는 사이에 다른 요청이 끼어들지 않게 하려고.
// 자바스크립트는 await가 없으면 중간에 다른 요청을 처리하지 않는다. DB로 옮기면 비동기가 되므로
// 그때는 트랜잭션이나 DB 제약으로 같은 보장을 다시 만들어야 한다.
export interface ApplicationRepository {
  add(application: Application): void;
  list(): readonly Application[];
  // 같은 id의 신청을 새 값으로 바꿔 저장한다. 취소 표시를 적을 때 쓴다(D35).
  update(application: Application): void;
}

export function createMemoryRepository(): ApplicationRepository {
  const applications: Application[] = [];
  return {
    add(application) {
      applications.push(application);
    },
    list() {
      return applications;
    },
    update(application) {
      const index = applications.findIndex((saved) => saved.id === application.id);
      if (index === -1) throw new Error(`저장되지 않은 신청이다: ${application.id}`);
      applications[index] = application;
    },
  };
}

// 서버가 켜져 있는 동안 함께 쓰는 저장소. 서버가 다시 시작되면 비워진다(D5).
//
// 모듈 안 변수가 아니라 globalThis에 둔다. Next.js는 페이지와 API를 따로 묶어서 같은 서버 안에서도
// 이 파일이 두 번 불릴 수 있고, 그러면 저장소가 둘로 나뉜다. 12-06에 직접 빌드해 확인했다:
// API로 신청해 201을 받은 뒤에도 페이지가 센 남은 자리는 30 그대로였다.
// globalThis는 서버 하나에 하나뿐이라 둘이 같은 목록을 본다. 서버가 여러 대로 뜨는 경우는 막지 못한다(D5).
export const REPOSITORY_GLOBAL_KEY = "__cheonjimunApplicationRepository";

const store = globalThis as typeof globalThis & { [REPOSITORY_GLOBAL_KEY]?: ApplicationRepository };
export const applicationRepository = (store[REPOSITORY_GLOBAL_KEY] ??= createMemoryRepository());
