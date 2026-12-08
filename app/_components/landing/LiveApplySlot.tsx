"use client";

import { useState, type ReactNode } from "react";
import { AlertIcon } from "../AlertIcon";
import { ApplyForm } from "./ApplyForm";
import { applySlot } from "./apply-data";
import { markSessionFull, useLiveSeats, type Seats } from "./live-seats";

// 6구역에 폼을 그릴지, 폼 대신 안내 한 줄을 그릴지 정한다(D28, D41).
// 서버가 처음 그린 값으로 시작해, GET /api/sessions 값이 오면 폼과 안내 사이를 바꾼다(D67, plan.md 3-12).
// 한 번 완료 화면이 뜨면 그 뒤에 온 값이 마감이어도 안내로 바꾸지 않는다. 신청 번호는 그 화면에서만 볼 수 있다(D38).
export function LiveApplySlot({
  initial,
  intro,
  noticeTitle,
}: {
  initial: Seats;
  intro: ReactNode;
  noticeTitle: ReactNode;
}) {
  const seats = useLiveSeats(initial);
  const [applied, setApplied] = useState(false);
  const slot = applySlot(seats.period, seats.remaining);

  // 모양은 폼 위쪽 오류 문구와 같고 글자만 17px로 키운다(design-visual.md 10장)
  if (slot.kind === "notice" && !applied) {
    return (
      <>
        {noticeTitle}
        <div className="flex items-start gap-3.5 rounded-l border border-unread-line bg-unread-surface px-6 py-7">
          <AlertIcon className="mt-1 size-5.5 flex-none" />
          <p className="text-title-m">{slot.message}</p>
        </div>
      </>
    );
  }

  return (
    <ApplyForm
      remaining={seats.remaining}
      intro={intro}
      onApplied={() => setApplied(true)}
      onSessionFull={markSessionFull}
    />
  );
}
