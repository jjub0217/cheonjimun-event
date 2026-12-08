import { container } from "../ui";

// 8구역 푸터(design-landing.md 3장 8구역). 어두운 배경이라 data-zone="dark"로 초점 테두리를 focus-brand로 바꾼다(4장).
// 깃허브 저장소 링크는 10장 "어두운 배경용 버튼"(바탕 focus-brand, 글자 focus-surface, 테두리와 그림자 없음)으로 둔다(D33).
// 같은 탭에서 연다. 새 탭으로 열면 뒤로 가기로 돌아올 수 없고 "새 창으로 열림" 안내를 따로 붙여야 한다.
export function SiteFooter() {
  return (
    <footer data-zone="dark" className="bg-focus-surface text-focus-ink">
      <div className={`${container} flex flex-wrap items-start justify-between gap-x-10 gap-y-5 py-12`}>
        <div>
          <p className="mb-3 text-title-l font-black">천지문</p>
          <p className="text-caption text-focus-ink-muted">시선추적 기반 수능 국어 비문학 학습 앱</p>
          <a
            href="https://github.com/jjub0217/cheonjimun-event"
            className="mt-5 inline-flex min-h-11 items-center rounded-pill bg-focus-brand px-5 text-label font-bold text-focus-surface transition-transform duration-(--motion-fast) ease-(--motion-ease) active:scale-[0.98]"
          >
            이 페이지의 코드 보기 (GitHub)
          </a>
        </div>
        <p className="max-w-[34em] text-caption leading-[1.8] text-focus-ink-muted">
          채용 과제용으로 만든 페이지이며 실제 이벤트가 아닙니다.
          <br />
          회차 날짜와 시작 시각, 신청 기간, 정원, 남은 자리, 리포트와 시선 카드의 숫자, 예시 지문은 모두 지어낸
          설정입니다.
          <br />
          마스코트와 아이콘은 이 페이지를 위해 새로 그린 것입니다.
        </p>
      </div>
    </footer>
  );
}
