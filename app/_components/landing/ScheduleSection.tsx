import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { SESSION_CAPACITY } from "@/lib/applications/event";
import { applicationService, getApplicationPeriodStatus } from "@/lib/applications/service";
import { container, sectionPadding } from "../ui";
import { LiveSessionCardList, SessionCardList } from "./SessionCards";

// 5구역 일정과 대상(design-landing.md 3장 5구역).
// 회차 카드의 자리 수는 요청마다 서버가 다시 센다. Suspense 안에서 connection()을 기다린 뒤 읽어야
// 빌드 때 값으로 굳지 않는다(D27, D31). 그래도 운영에서 값이 멈춘 일이 있어(D67), 브라우저가
// GET /api/sessions로 한 번 더 읽는다(SessionCards.tsx).
export function ScheduleSection() {
  return (
    <section aria-labelledby="schedule-heading" className="bg-surface-band">
      <div className={`${container} ${sectionPadding}`}>
        <h2 id="schedule-heading" className="mb-4 text-display-m">1월, 토요일 세 번</h2>
        {/* 자리 수가 실제 값이라 "남은 자리는 예시로 적은 숫자예요."는 뺀다(5구역 아래 설명) */}
        <p className="mb-10 text-body-l text-ink-muted">회차마다 {SESSION_CAPACITY}명까지 신청할 수 있어요.</p>
        <Suspense fallback={<SessionCardList />}>
          <LiveSessionCards />
        </Suspense>
        <dl className="mt-8 flex flex-wrap gap-6 border-t border-line-band pt-8">
          {/* 날짜 하나가 중간에서 끊기지 않게 묶는다. 줄이 바뀌면 "~" 뒤에서만 바뀐다(2-6 캡처). */}
          <Fact
            term="신청 기간"
            detail={
              <>
                <span className="whitespace-nowrap">2026년 12월 1일 ~</span>{" "}
                <span className="whitespace-nowrap">2027년 1월 6일</span>
              </>
            }
          />
          {/* 12월에 읽으면 지금 고3도 대상으로 읽혀서, 신청 폼 학년 도움말과 같은 기준을 밝힌다(D74, 12-08 사용자 결정) */}
          <Fact term="대상" detail="2027년 3월 기준 고1, 고2, 고3" />
          <Fact term="준비물" detail="천지문 앱을 설치한 기기, 방해받지 않고 집중할 수 있는 80분" />
        </dl>
      </div>
    </section>
  );
}

async function LiveSessionCards() {
  await connection();
  const initial = {
    period: getApplicationPeriodStatus(new Date()),
    remaining: applicationService.countRemainingSeats(),
  };
  return <LiveSessionCardList initial={initial} />;
}

function Fact({ term, detail }: { term: string; detail: ReactNode }) {
  return (
    <div className="min-w-0 flex-[1_1_220px]">
      <dt className="mb-2 text-caption text-ink-muted">{term}</dt>
      <dd className="text-body-m font-medium">{detail}</dd>
    </div>
  );
}
