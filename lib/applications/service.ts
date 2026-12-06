import type { SessionId } from "./event";
import type { Application, ApplicationRepository } from "./repository";
import type { ApplicationInput } from "./schema";

export type PeriodStatus = "notStarted" | "open" | "closed";

export type ApplyErrorCode = "APPLICATION_CLOSED" | "DUPLICATE_APPLICATION" | "SESSION_FULL";
export type ApplyResult = { ok: true; application: Application } | { ok: false; code: ApplyErrorCode };

export type ServiceDeps = {
  repository: ApplicationRepository;
  now: () => Date;
};

export function getApplicationPeriodStatus(now: Date): PeriodStatus {
  void now;
  throw new Error("아직 구현 안 함");
}

export function createApplicationService(deps: ServiceDeps) {
  void deps;
  return {
    apply(input: ApplicationInput): ApplyResult {
      void input;
      throw new Error("아직 구현 안 함");
    },
    countRemainingSeats(): Record<SessionId, number> {
      throw new Error("아직 구현 안 함");
    },
  };
}
