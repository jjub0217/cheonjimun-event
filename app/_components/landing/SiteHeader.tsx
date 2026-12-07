import { container, primaryButton } from "../ui";
import { Mascot } from "./Mascot";

// 페이지 맨 위 줄(design-landing.md 3장 "헤더"). 버튼은 6구역(신청 폼, id="apply")으로 내려간다.
export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface-page">
      <div className={`${container} flex flex-wrap items-center justify-between gap-4 py-4`}>
        <span className="inline-flex items-center gap-3 text-wordmark">
          <Mascot variant="header" className="size-9" />
          천지문
        </span>
        <a href="#apply" className={`${primaryButton} min-h-11 gap-2 px-5 text-label`}>
          <span className="rounded-pill bg-reward px-2 py-1 text-caption-s font-black leading-none text-reward-ink">
            무료
          </span>
          실전 진단 신청하기
        </a>
      </div>
    </header>
  );
}
