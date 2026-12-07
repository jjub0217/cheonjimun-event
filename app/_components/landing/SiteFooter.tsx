import { container } from "../ui";

// 8구역 바닥글(design-landing.md 3장 8구역). 어두운 면이라 data-zone="dark"로 초점 테두리를 focus-brand로 바꾼다(4장).
// 깃허브 저장소 링크는 4일차에 넣는다(D33).
export function SiteFooter() {
  return (
    <footer data-zone="dark" className="bg-focus-surface text-focus-ink">
      <div className={`${container} flex flex-wrap items-start justify-between gap-x-10 gap-y-5 py-12`}>
        <div>
          <p className="mb-3 text-title-l font-black">천지문</p>
          <p className="text-caption text-focus-ink-muted">시선으로 읽기를 확인하는 수능 국어 비문학 학습 앱</p>
        </div>
        <p className="max-w-[34em] text-caption leading-[1.8] text-focus-ink-muted">
          채용 과제용으로 만든 페이지이며 실제 이벤트가 아닙니다. 회차 날짜와 시작 시각, 신청 기간, 정원, 남은
          자리, 리포트와 시선 카드의 숫자, 예시 지문은 모두 지어낸 설정입니다. 마스코트와 아이콘은 이 페이지를 위해
          새로 그린 것입니다.
        </p>
      </div>
    </footer>
  );
}
