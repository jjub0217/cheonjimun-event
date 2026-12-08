"use client";

import type { SessionId } from "@/lib/applications/event";
import type { PeriodStatus } from "@/lib/applications/service";
import { useLiveSeats, type Seats } from "./live-seats";
import { SESSION_CARDS, SESSION_TIME, seatStatus, type SeatStatus } from "./schedule-data";

// 5구역 회차 카드(design-landing.md 3장 5구역). 자리 수는 서버가 처음 그린 값으로 시작해,
// 브라우저가 GET /api/sessions로 다시 읽은 값과 SESSION_FULL 뒤 마감 표시로 바뀐다(D67, D68).
export function LiveSessionCardList({ initial }: { initial: Seats }) {
  const seats = useLiveSeats(initial);
  return <SessionCardList remaining={seats.remaining} period={seats.period} />;
}

// remaining이 없으면 자리 수를 읽는 동안 보여 주는 자리다. 날짜와 시간만 그리고 막대와 자리 줄은 비워 둔다.
export function SessionCardList({ remaining, period }: { remaining?: Record<SessionId, number>; period?: PeriodStatus }) {
  return (
    // 768px 미만은 한 장씩, 768px 이상은 세 장을 한 줄에 둔다. 2장과 1장으로 갈라지지 않게 한다(2-6 캡처).
    // 768px에서 카드 안 폭은 약 179px이고 가장 긴 자리 줄은 175px이라 한 줄에 들어간다.
    <ul className="grid grid-cols-1 gap-5 md:grid-cols-3">
      {SESSION_CARDS.map((card) => (
        <li key={card.id} className="min-w-0 rounded-l bg-surface-card p-6 shadow-card">
          <p className="mb-2 text-display-s">
            {card.date}
            <span className="text-title-m font-normal text-ink-muted"> {card.weekday}</span>
          </p>
          <p className="mb-5 text-body-s text-ink-muted">{SESSION_TIME}</p>
          <SeatsLine status={remaining && period ? seatStatus(remaining[card.id], period) : undefined} />
        </li>
      ))}
    </ul>
  );
}

function SeatsLine({ status }: { status?: SeatStatus }) {
  return (
    <>
      {/* 보조 지표 막대는 12px 고정(8장). 숫자가 글로 적혀 있어 막대는 화면 읽기에서 건너뛴다.
          0명이면 채움을 그리지 않고, 채움이 짧아 동그라미처럼 보여도 실제 비율대로 둔다(8장). */}
      <div aria-hidden="true" className="mb-3 h-3 rounded-pill bg-surface-soft">
        {status && status.percent > 0 && (
          <div
            className={`h-3 rounded-pill ${status.full ? "bg-unread-ink" : "bg-brand"}`}
            style={{ width: `${status.percent}%` }}
          />
        )}
      </div>
      <p className={`min-h-[1.7em] text-caption font-bold ${status?.full ? "text-unread-ink" : "text-brand-ink"}`}>
        {status?.text}
      </p>
    </>
  );
}
