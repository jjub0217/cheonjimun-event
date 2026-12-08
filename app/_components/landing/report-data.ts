// 3구역 리포트 미리보기에 쓰는 예시 숫자. 지어낸 값이다(design-landing.md 3장).

export type Paragraph = { label: string; seconds: number };

export const PARAGRAPHS: Paragraph[] = [
  { label: "1문단", seconds: 70 },
  { label: "2문단", seconds: 168 },
  { label: "3문단", seconds: 16 },
  { label: "4문단", seconds: 182 },
  { label: "5문단", seconds: 146 },
];

// 3문단을 짧게 지나간 것이 이 예시의 요점이라 그 줄의 시간을 진하게 보여 준다.
export const HIGHLIGHTED_PARAGRAPH = "3문단";

export type Question = { label: string; read: boolean; correct: boolean };

export const QUESTIONS: Question[] = [
  { label: "11번 · 근거 1문단", read: true, correct: true },
  { label: "12번 · 근거 2문단", read: true, correct: true },
  { label: "13번 · 근거 3문단", read: false, correct: true },
  { label: "14번 · 근거 4문단", read: true, correct: false },
];

// 초를 "1분 10초", "0분 16초", "3분 02초"처럼 적는다. 분이 있을 때 초는 두 자리로 맞춘다.
export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}분 ${m > 0 ? String(s).padStart(2, "0") : s}초`;
}

// 막대 채움 폭. 가장 오래 머문 문단을 100%로 두고 나머지를 그 비율로 그린다.
export function barPercent(seconds: number, all: readonly Paragraph[]): number {
  const max = Math.max(...all.map((p) => p.seconds));
  return max > 0 ? (seconds / max) * 100 : 0;
}

export function questionStatus(q: Question): string {
  return `${q.read ? "근거 문단 읽음" : "근거 문단 안 읽음"} · ${q.correct ? "정답" : "오답"}`;
}
