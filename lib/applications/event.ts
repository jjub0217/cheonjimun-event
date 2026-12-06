// 이벤트 설정 한 곳. 값은 모두 지어낸 설정이다(D23).

// 진단 회차. 회차 날짜를 그대로 회차 id로 쓴다(design.md 4장).
export const SESSION_IDS = ["2027-01-09", "2027-01-16", "2027-01-23"] as const;
export type SessionId = (typeof SESSION_IDS)[number];

// 회차마다 정원
export const SESSION_CAPACITY = 30;

// 신청 기간. 한국 시간으로 판정하려고 시작과 끝 모두 +09:00을 붙여 적는다(D29).
// 시간대를 빼고 "2027-01-06"만 적으면 UTC 자정, 곧 한국 시간 오전 9시로 읽혀 15시간 일찍 닫힌다.
export const APPLICATION_PERIOD = {
  start: new Date("2026-12-01T00:00:00+09:00"),
  end: new Date("2027-01-06T23:59:59+09:00"),
} as const;

// 날짜를 한국 시간 기준 "2027년 1월 6일" 모양으로 적는다.
// 서버 시간대와 상관없이 같은 글자가 나오도록 시간대를 Asia/Seoul로 못박는다(D29).
const koreanDateFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "long",
  day: "numeric",
});

export function formatKoreanDate(date: Date): string {
  return koreanDateFormat.format(date);
}
