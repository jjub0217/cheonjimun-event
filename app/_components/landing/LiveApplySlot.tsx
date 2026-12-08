"use client";

import { useState, type ReactNode } from "react";
import { AlertIcon } from "../AlertIcon";
import { ApplyDone } from "./ApplyDone";
import { ApplyForm } from "./ApplyForm";
import { applySlot, type Applied } from "./apply-data";
import { markSessionFull, useLiveSeats, type Seats } from "./live-seats";

// 6구역에 폼을 그릴지, 폼 대신 안내 한 줄을 그릴지 정한다(D28, D41).
// 서버가 처음 그린 값으로 시작해, GET /api/sessions 값이 오면 폼과 안내 사이를 바꾼다(D67, plan.md 3-12).
// 신청 번호는 완료 화면에서만 볼 수 있어서(D38), 201을 받은 뒤에는 어떤 값이 와도 완료 화면을 둔다.
// 완료 화면은 폼이 아닌 이 컴포넌트가 그린다. 신청을 기다리는 사이 값이 마감으로 바뀌어 폼이 안내로 바뀌어도,
// 보낸 요청은 끝까지 기다리고 201이 오면 onApplied로 이 컴포넌트에 알린다(#140 AI 리뷰).
// 그때 온 오류 응답은 보여 줄 폼이 없어 버린다. 안내가 신청할 수 없는 까닭을 이미 말한다.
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
  const [applied, setApplied] = useState<Applied | null>(null);
  const slot = applySlot(seats.period, seats.remaining);

  if (applied) return <ApplyDone applied={applied} />;

  // 모양은 폼 위쪽 오류 문구와 같고 글자만 17px로 키운다(design-visual.md 10장)
  if (slot.kind === "notice") {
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
      onApplied={setApplied}
      onSessionFull={markSessionFull}
    />
  );
}
