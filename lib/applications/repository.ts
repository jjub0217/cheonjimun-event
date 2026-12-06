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
  };
}

// 서버가 켜져 있는 동안 함께 쓰는 저장소. 서버가 다시 시작되면 비워진다(D5).
export const applicationRepository = createMemoryRepository();

// 테스트가 저장소를 비울 때 쓰는 이름. 아직 구현 안 함.
export const REPOSITORY_GLOBAL_KEY = "__cheonjimunApplicationRepository";
