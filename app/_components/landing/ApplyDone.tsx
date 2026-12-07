"use client";

import { useEffect, useRef } from "react";
import type { Applied } from "./apply-data";
import { sessionWithTime } from "./schedule-data";

// 신청 완료 화면(design-landing.md 3장 "신청 완료 화면"). 6구역 폼 자리에 나온다.
// 3-6에서는 틀만 만든다. 번호 복사 버튼, 신청 번호 안내, 취소 안내와 /cancel 링크는 3-9에서 더한다.
export function ApplyDone({ applied }: { applied: Applied }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const session = sessionWithTime(applied.sessionId);

  // 폼이 사라지고 이 화면으로 바뀐 것을 화면 읽기 프로그램과 글쇠 사용자에게 알리려고 제목으로 초점을 옮긴다
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div>
      <p className="mb-5 inline-flex items-center rounded-pill bg-read-surface px-4 py-2 text-caption font-bold text-read-ink">
        신청 완료
      </p>
      <h2 ref={headingRef} tabIndex={-1} className="mb-3 text-display-m">
        신청이 끝났어요
      </h2>
      <p className="mb-8 text-body-m text-ink-muted">{session} 회차로 신청했어요.</p>

      <div className="mb-8 rounded-l bg-surface-band px-6 py-7">
        <p className="mb-2 text-label">신청 번호</p>
        {/* 버튼 없이도 직접 골라 복사할 수 있게 글자로 둔다 */}
        <p className="text-[clamp(18px,2vw,22px)] leading-normal font-black break-all select-all">{applied.applicationId}</p>
      </div>

      <h3 className="mb-4 text-title-l">회차 날짜까지 할 일</h3>
      <ol className="flex list-decimal flex-col gap-3 pl-5 text-body-m text-ink-muted">
        <li>천지문 앱을 설치해요.</li>
        <li>
          신청할 때 적은 이메일과 <strong className="font-bold text-ink">같은 이메일</strong>로 가입해요.
        </li>
        <li>{session}에 앱에서 80분 진단을 진행해요.</li>
      </ol>
    </div>
  );
}
