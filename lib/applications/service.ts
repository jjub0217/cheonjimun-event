import "server-only";
import { randomUUID } from "node:crypto";
import { APPLICATION_PERIOD, PREFILLED_SEATS, SESSION_CAPACITY, SESSION_IDS, type SessionId } from "./event";
import { applicationRepository, type Application, type ApplicationRepository } from "./repository";
import type { ApplicationInput, CancelInput } from "./schema";

// 신청 규칙. HTTP를 모른다. 지금 시각과 저장소를 밖에서 받아 테스트에서 바꿔 끼울 수 있게 한다(design.md 6장).
// 서버 전용이다. API와 서버 컴포넌트(D27, D31)에서만 불러야 한다. 브라우저에서 도는 컴포넌트가 부르면
// 서버 저장소가 아니라 브라우저 안의 빈 목록을 보게 된다. 화면 검사는 schema.ts만 불러 쓴다.
// 맨 위 import "server-only"가 이것을 막는다. 브라우저에서 도는 컴포넌트가 이 파일을 가져다 쓰면 빌드가 멈춘다(이슈 #78).

export type PeriodStatus = "notStarted" | "open" | "closed";

export type ApplyErrorCode = "APPLICATION_CLOSED" | "DUPLICATE_APPLICATION" | "SESSION_FULL";
export type ApplyResult = { ok: true; application: Application } | { ok: false; code: ApplyErrorCode };

export type CancelErrorCode = "APPLICATION_CLOSED" | "APPLICATION_NOT_FOUND" | "ALREADY_CANCELLED";
// 취소에 성공한 신청은 cancelledAt이 늘 있다
export type CancelledApplication = Application & { cancelledAt: Date };
export type CancelResult = { ok: true; application: CancelledApplication } | { ok: false; code: CancelErrorCode };

export type ServiceDeps = {
  repository: ApplicationRepository;
  now: () => Date;
  // 회차마다 미리 찬 자리(D78). 넘기지 않은 회차는 0이다. 운영 서비스만 PREFILLED_SEATS를 넘긴다.
  prefilledSeats?: Partial<Record<SessionId, number>>;
};

// 시작 시각과 마감 시각은 둘 다 기간 안으로 본다. 두 값 모두 +09:00이 붙어 있어 서버 시간대와 상관없다(D29).
export function getApplicationPeriodStatus(now: Date): PeriodStatus {
  const time = now.getTime();
  if (time < APPLICATION_PERIOD.start.getTime()) return "notStarted";
  if (time > APPLICATION_PERIOD.end.getTime()) return "closed";
  return "open";
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function createApplicationService({ repository, now, prefilledSeats = {} }: ServiceDeps) {
  // 취소된 신청은 중복과 정원에서 뺀다(D35)
  const activeApplications = () => repository.list().filter((application) => application.cancelledAt === null);

  // 찬 자리 = 미리 찬 자리 + 취소되지 않은 실제 신청(D78)
  const countTaken = (sessionId: SessionId) =>
    (prefilledSeats[sessionId] ?? 0) +
    activeApplications().filter((application) => application.sessionId === sessionId).length;

  return {
    // 기간 → 중복 → 정원 순으로 확인하고 처음 걸린 것을 돌려준다(design.md 5장 처리 순서)
    apply(input: ApplicationInput): ApplyResult {
      const createdAt = now();
      if (getApplicationPeriodStatus(createdAt) !== "open") return { ok: false, code: "APPLICATION_CLOSED" };

      const email = normalizeEmail(input.email);
      if (activeApplications().some((application) => application.email === email)) {
        return { ok: false, code: "DUPLICATE_APPLICATION" };
      }

      if (countTaken(input.sessionId) >= SESSION_CAPACITY) return { ok: false, code: "SESSION_FULL" };

      const application: Application = {
        id: `app_${randomUUID()}`,
        name: input.name,
        email,
        grade: input.grade,
        sessionId: input.sessionId,
        agreedToMarketing: input.agreedToMarketing,
        agreedToAdvertising: input.agreedToAdvertising,
        createdAt,
        cancelledAt: null,
      };
      repository.add(application);
      return { ok: true, application };
    },

    // 기간 → 번호와 이메일로 찾기 → 이미 취소됐는지 순으로 확인한다(design.md 5장 취소 처리 순서).
    // 번호가 없을 때와 이메일이 틀릴 때를 같은 APPLICATION_NOT_FOUND로 돌려준다(D35).
    // 찾기가 "이미 취소됐는지"보다 먼저라서, 이메일이 틀리면 이미 취소된 번호라도 404다.
    cancel(input: CancelInput): CancelResult {
      const cancelledAt = now();
      if (getApplicationPeriodStatus(cancelledAt) !== "open") return { ok: false, code: "APPLICATION_CLOSED" };

      const email = normalizeEmail(input.email);
      // 신청 번호는 글자 그대로 비교한다. 대소문자를 바꾸지 않는다(design.md 5장).
      const found = repository
        .list()
        .find((application) => application.id === input.applicationId && application.email === email);
      if (!found) return { ok: false, code: "APPLICATION_NOT_FOUND" };
      if (found.cancelledAt !== null) return { ok: false, code: "ALREADY_CANCELLED" };

      // 지우지 않고 취소 시각만 적는다. 그래야 다음 요청에서 "이미 취소됨"과 "없음"을 구분할 수 있다(D35).
      const cancelled: CancelledApplication = { ...found, cancelledAt };
      repository.update(cancelled);
      return { ok: true, application: cancelled };
    },

    // 회차마다 남은 자리. 페이지를 그리는 서버 코드가 불러 화면에 넣는다(D27).
    countRemainingSeats(): Record<SessionId, number> {
      return Object.fromEntries(
        SESSION_IDS.map((sessionId) => [sessionId, SESSION_CAPACITY - countTaken(sessionId)]),
      ) as Record<SessionId, number>;
    },
  };
}

export type ApplicationService = ReturnType<typeof createApplicationService>;

// 서버가 실제로 쓰는 서비스. API와 페이지가 같은 저장소를 본다.
export const applicationService = createApplicationService({
  repository: applicationRepository,
  now: () => new Date(),
  prefilledSeats: PREFILLED_SEATS,
});
