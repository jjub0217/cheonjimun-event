import { randomUUID } from "node:crypto";
import { APPLICATION_PERIOD, SESSION_CAPACITY, SESSION_IDS, type SessionId } from "./event";
import { applicationRepository, type Application, type ApplicationRepository } from "./repository";
import type { ApplicationInput, CancelInput } from "./schema";

// 신청 규칙. HTTP를 모른다. 지금 시각과 저장소를 밖에서 받아 테스트에서 바꿔 끼울 수 있게 한다(design.md 6장).
// 서버 전용이다. API와 서버 컴포넌트(D27, D31)에서만 불러야 한다. 브라우저에서 도는 컴포넌트가 부르면
// 서버 저장소가 아니라 브라우저 안의 빈 목록을 보게 된다. 화면 검사는 schema.ts만 불러 쓴다.

export type PeriodStatus = "notStarted" | "open" | "closed";

export type ApplyErrorCode = "APPLICATION_CLOSED" | "DUPLICATE_APPLICATION" | "SESSION_FULL";
export type ApplyResult = { ok: true; application: Application } | { ok: false; code: ApplyErrorCode };

export type CancelErrorCode = "APPLICATION_CLOSED" | "APPLICATION_NOT_FOUND" | "ALREADY_CANCELLED";
export type CancelResult = { ok: true; application: Application } | { ok: false; code: CancelErrorCode };

export type ServiceDeps = {
  repository: ApplicationRepository;
  now: () => Date;
};

// 시작 시각과 마감 시각은 둘 다 기간 안으로 본다. 두 값 모두 +09:00이 붙어 있어 서버 시간대와 상관없다(D29).
export function getApplicationPeriodStatus(now: Date): PeriodStatus {
  const time = now.getTime();
  if (time < APPLICATION_PERIOD.start.getTime()) return "notStarted";
  if (time > APPLICATION_PERIOD.end.getTime()) return "closed";
  return "open";
}

const normalizeEmail = (email: string) => email.trim().toLowerCase();

export function createApplicationService({ repository, now }: ServiceDeps) {
  // 취소된 신청은 중복과 정원에서 뺀다(D35)
  const activeApplications = () => repository.list().filter((application) => application.cancelledAt === null);

  const countActive = (sessionId: SessionId) =>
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

      if (countActive(input.sessionId) >= SESSION_CAPACITY) return { ok: false, code: "SESSION_FULL" };

      const application: Application = {
        id: `app_${randomUUID()}`,
        name: input.name,
        email,
        grade: input.grade,
        sessionId: input.sessionId,
        agreedToMarketing: input.agreedToMarketing,
        createdAt,
        cancelledAt: null,
      };
      repository.add(application);
      return { ok: true, application };
    },

    // 아직 구현 안 함
    cancel(input: CancelInput): CancelResult {
      void input;
      throw new Error("아직 구현 안 함");
    },

    // 회차마다 남은 자리. 페이지를 그리는 서버 코드가 불러 화면에 넣는다(D27).
    countRemainingSeats(): Record<SessionId, number> {
      return Object.fromEntries(
        SESSION_IDS.map((sessionId) => [sessionId, SESSION_CAPACITY - countActive(sessionId)]),
      ) as Record<SessionId, number>;
    },
  };
}

export type ApplicationService = ReturnType<typeof createApplicationService>;

// 서버가 실제로 쓰는 서비스. API와 페이지가 같은 저장소를 본다.
export const applicationService = createApplicationService({
  repository: applicationRepository,
  now: () => new Date(),
});
