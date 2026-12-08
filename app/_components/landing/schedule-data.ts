import { SESSION_CAPACITY, SESSION_IDS, type SessionId } from "@/lib/applications/event";
import type { PeriodStatus } from "@/lib/applications/service";

// 5구역 회차 카드에 쓰는 값(design-landing.md 3장 5구역). 회차 id는 서버 설정(event.ts)과 같다.
const CARD_LABELS: Record<SessionId, { date: string; weekday: string }> = {
  "2027-01-09": { date: "1월 9일", weekday: "토" },
  "2027-01-16": { date: "1월 16일", weekday: "토" },
  "2027-01-23": { date: "1월 23일", weekday: "토" },
};

export const SESSION_CARDS = SESSION_IDS.map((id) => ({ id, ...CARD_LABELS[id] }));

// 세 회차 모두 오전 10시에 시작한다(D33)
export const SESSION_START = "오전 10시";

export const SESSION_TIME = `${SESSION_START} 시작 · 80분`;

// 6구역 회차 칸과 완료 화면에 쓰는 이름. 예: "1월 9일 (토)"
export function sessionDay(id: SessionId): string {
  const { date, weekday } = CARD_LABELS[id];
  return `${date} (${weekday})`;
}

// 완료 화면의 {회차}. 예: "1월 9일 (토) 오전 10시"(design-landing.md 3장 "신청 완료 화면")
export function sessionWithTime(id: SessionId): string {
  return `${sessionDay(id)} ${SESSION_START}`;
}

export type SeatStatus = { text: string; percent: number; full: boolean };

// 남은 자리로 자리 줄 문구와 막대 길이를 만든다. 남은 자리는 서버가 센 값이다(D27).
// 기간 밖에도 카드는 같게 그린다(D66). 다만 "이제 막 열렸어요"는 신청 기간 안에만 쓴다.
// 기간이 끝난 뒤에 0명인 회차가 "막 열렸다"고 말하지 않게 하려는 것이다(D81, 12-08 사용자 결정).
export function seatStatus(remaining: number, period: PeriodStatus): SeatStatus {
  const applied = SESSION_CAPACITY - remaining;
  const percent = (applied / SESSION_CAPACITY) * 100;
  if (remaining <= 0) return { text: `${SESSION_CAPACITY}명 신청 · 마감`, percent: 100, full: true };
  // 아직 아무도 신청하지 않은 회차는 막 열린 회차로 적는다. 막대는 비운다(12-08 사용자 요청, 이슈 #174).
  // 신청했다가 모두 취소해 다시 0명이 된 회차도 같게 적는다. 서버가 남은 자리만 줘서 구분하지 않는다.
  if (applied === 0 && period === "open") return { text: `이제 막 열렸어요 · 남은 자리 ${remaining}`, percent, full: false };
  return { text: `${applied}명 신청 · 남은 자리 ${remaining}`, percent, full: false };
}
