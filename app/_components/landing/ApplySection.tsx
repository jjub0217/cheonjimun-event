import { connection } from "next/server";
import { Suspense } from "react";
import { applicationService, getApplicationPeriodStatus } from "@/lib/applications/service";
import { sectionPadding } from "../ui";
import { APPLY_HEADING_ID } from "./apply-data";
import { LiveApplySlot } from "./LiveApplySlot";
import { Mascot } from "./Mascot";

// 6구역 신청 폼 자리(design-landing.md 3장 6구역). 머리글과 첫 화면 버튼이 id="apply"로 내려온다.
export function ApplySection() {
  return (
    // 구역 이름은 그때 보이는 제목에서 가져온다. 폼과 기간 밖 안내는 "무료 실전 진단 신청",
    // 신청 완료 화면은 "신청이 끝났어요"이고, 둘은 함께 그려지지 않아 같은 id를 쓴다(ApplyDone.tsx, 이슈 #178).
    <section id="apply" aria-labelledby={APPLY_HEADING_ID} className={`mx-auto w-full max-w-[620px] px-6 ${sectionPadding}`}>
      {/* 신청 기간과 남은 자리는 요청마다 다시 읽는다. Suspense 안에서 connection()을 기다려야
          빌드 때 값으로 굳지 않는다(D27, D31). 읽는 동안은 말풍선과 제목만 보여 준다. */}
      <Suspense fallback={<Intro />}>
        <LiveApply />
      </Suspense>
    </section>
  );
}

async function LiveApply() {
  await connection();
  const initial = {
    period: getApplicationPeriodStatus(new Date()),
    remaining: applicationService.countRemainingSeats(),
  };
  // 기간 밖이거나 세 회차가 모두 마감이면 폼 대신 안내 한 줄만 그린다(D28, D41).
  // 브라우저가 GET /api/sessions로 다시 읽은 값에 따라 폼과 안내가 바뀐다(D67, LiveApplySlot.tsx).
  return <LiveApplySlot initial={initial} intro={<Intro />} noticeTitle={<Title className="mb-6" />} />;
}

function Intro() {
  return (
    <>
      <div className="mb-8 flex items-center gap-4 rounded-l bg-reward-surface p-5">
        <Mascot variant="bubble" className="size-14 flex-none" />
        {/* reward-surface 위 글자는 ink만 쓴다(2장). 둘째 줄은 굵기로 구분한다. */}
        <p className="text-body-m font-medium">
          80분, 한 번만 같이 재 봐요.
          <br />
          <span className="font-normal">신청은 1분이면 끝나요.</span>
        </p>
      </div>
      <Title className="mb-3" />
      {/* 번호를 잃으면 막힌다는 경고는 여기서 하지 않는다. 신청 전부터 겁을 주지 않으려는 것이다(design-landing.md 3장). */}
      <p className="mb-9 text-body-m text-ink-muted">
        신청이 끝나면 화면에 신청 번호가 나와요. 회차를 바꾸거나 취소할 때 필요하니 적어 두세요.
      </p>
    </>
  );
}

function Title({ className }: { className: string }) {
  return (
    <h2 id={APPLY_HEADING_ID} className={`text-display-m ${className}`}>
      무료 실전 진단 신청
    </h2>
  );
}
