import { sectionPadding } from "../ui";
import { Mascot } from "./Mascot";

// 6구역 신청 폼 자리(design-landing.md 3장 6구역). 머리글과 첫 화면 버튼이 id="apply"로 내려온다.
// 폼은 3-6에서, 설명(신청 번호 안내)은 신청 취소 화면과 함께 3-9에서 넣는다.
export function ApplySection() {
  return (
    <section id="apply" className={`mx-auto w-full max-w-[620px] px-6 ${sectionPadding}`}>
      <div className="mb-8 flex items-center gap-4 rounded-l bg-reward-surface p-5">
        <Mascot variant="bubble" className="size-14 flex-none" />
        {/* reward-surface 위 글자는 ink만 쓴다(2장). 둘째 줄은 굵기로 구분한다. */}
        <p className="text-body-m font-medium">
          80분, 한 번만 같이 재 봐요.
          <br />
          <span className="font-normal">신청은 1분이면 끝나요.</span>
        </p>
      </div>
      <h2 className="text-display-m">무료 실전 진단 신청</h2>
    </section>
  );
}
