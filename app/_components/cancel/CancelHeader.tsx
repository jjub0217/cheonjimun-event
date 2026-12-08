import Link from "next/link";
import { container } from "../ui";
import { Mascot } from "../landing/Mascot";

// 신청 취소 화면의 머리글(design-visual.md 9장, D56). 다섯 상태에서 모두 같다.
// 이 화면에 오는 사람은 이미 신청한 사람이라 신청 버튼 대신 돌아가는 링크를 둔다.
export function CancelHeader() {
  return (
    <header className="border-b border-line bg-surface-page">
      <div className={`${container} flex flex-wrap items-center justify-between gap-4 py-4`}>
        <Link href="/#top" className="inline-flex min-h-11 items-center gap-3 rounded-s text-wordmark">
          <Mascot variant="header" className="size-9" />
          천지문
        </Link>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-s px-2 text-label">
          신청 페이지로
        </Link>
      </div>
    </header>
  );
}
