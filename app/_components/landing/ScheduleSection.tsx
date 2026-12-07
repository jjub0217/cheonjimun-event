import { connection } from "next/server";
import { Suspense } from "react";
import { applicationService } from "@/lib/applications/service";
import { SESSION_CAPACITY, type SessionId } from "@/lib/applications/event";
import { container, sectionPadding } from "../ui";
import { SESSION_CARDS, SESSION_TIME, seatStatus, type SeatStatus } from "./schedule-data";

// 5구역 일정과 대상(design-landing.md 3장 5구역).
// 회차 카드의 자리 수는 요청마다 서버가 다시 센다. Suspense 안에서 connection()을 기다린 뒤 읽어야
// 빌드 때 값으로 굳지 않는다(D27, D31).
export function ScheduleSection() {
  return (
    <section className="bg-surface-band">
      <div className={`${container} ${sectionPadding}`}>
        <h2 className="mb-4 text-display-m">1월, 토요일 세 번</h2>
        {/* 자리 수가 실제 값이라 "남은 자리는 예시로 적은 숫자예요."는 뺀다(5구역 아래 설명) */}
        <p className="mb-10 text-body-l text-ink-muted">회차마다 {SESSION_CAPACITY}명을 받아요.</p>
        <Suspense fallback={<SessionCardList />}>
          <LiveSessionCards />
        </Suspense>
        <dl className="mt-8 flex flex-wrap gap-6 border-t border-line-band pt-8">
          <Fact term="신청 기간" detail="2026년 12월 1일 ~ 2027년 1월 6일" />
          <Fact term="대상" detail="고1, 고2, 고3" />
          <Fact term="준비물" detail="천지문 앱을 설치한 기기, 조용한 80분" />
        </dl>
      </div>
    </section>
  );
}

async function LiveSessionCards() {
  await connection();
  const remaining = applicationService.countRemainingSeats();
  return <SessionCardList remaining={remaining} />;
}

// remaining이 없으면 자리 수를 읽는 동안 보여 주는 자리다. 날짜와 시간만 그리고 막대와 자리 줄은 비워 둔다.
function SessionCardList({ remaining }: { remaining?: Record<SessionId, number> }) {
  return (
    <ul className="flex flex-wrap gap-5">
      {SESSION_CARDS.map((card) => (
        <li key={card.id} className="min-w-0 flex-[1_1_280px] rounded-l bg-surface-card p-6 shadow-card">
          <p className="mb-2 text-display-s">
            {card.date}
            <span className="text-title-m font-normal text-ink-muted"> {card.weekday}</span>
          </p>
          <p className="mb-5 text-body-s text-ink-muted">{SESSION_TIME}</p>
          <Seats status={remaining ? seatStatus(remaining[card.id]) : undefined} />
        </li>
      ))}
    </ul>
  );
}

function Seats({ status }: { status?: SeatStatus }) {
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

function Fact({ term, detail }: { term: string; detail: string }) {
  return (
    <div className="min-w-0 flex-[1_1_220px]">
      <dt className="mb-2 text-caption text-ink-muted">{term}</dt>
      <dd className="text-body-m font-medium">{detail}</dd>
    </div>
  );
}
