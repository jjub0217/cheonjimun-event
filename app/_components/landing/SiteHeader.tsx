import Link from "next/link";
import { container, primaryButton } from "../ui";
import { Mascot } from "./Mascot";

// 페이지 맨 위 줄(design-landing.md 3장 "헤더"). 왼쪽 "천지문"은 랜딩페이지 맨 위로 가는 링크(12-07 결정),
// 버튼은 6구역(신청 폼, id="apply")으로 내려간다.
// "/"만 쓰면 랜딩페이지 안에서 눌렀을 때 주소가 같아 맨 위로 올라가지 않는다(직접 확인).
// "#top"은 같은 이름의 요소가 없으면 브라우저가 문서 맨 위로 보낸다. 다른 화면(/cancel)에서는 랜딩페이지 맨 위로 간다.
export function SiteHeader() {
  return (
    <header className="border-b border-line bg-surface-page">
      <div className={`${container} flex flex-wrap items-center justify-between gap-4 py-4`}>
        <Link href="/#top" className="inline-flex items-center gap-3 rounded-s text-wordmark">
          <Mascot variant="header" className="size-9" />
          천지문
        </Link>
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
