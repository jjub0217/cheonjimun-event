import { Hero } from "./_components/landing/Hero";
import { ProblemSection } from "./_components/landing/ProblemSection";
import { ReportPreview } from "./_components/landing/ReportPreview";
import { SiteHeader } from "./_components/landing/SiteHeader";

// 랜딩페이지. 구역 순서와 문구는 docs/design-landing.md 3장을 따른다.
// 4~8구역(진행 방식, 일정과 대상, 신청 폼, 자주 묻는 질문, 바닥글)은 다음 PR에서 더한다.
export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <ProblemSection />
        <ReportPreview />
      </main>
      {/* 바닥글이 생기기 전까지 과제용 안내를 지키는 임시 줄. 8구역을 만들 때 바닥글로 옮긴다. */}
      <footer className="px-6 py-10 text-center text-caption text-ink-muted">
        채용 과제용으로 만든 페이지이며 실제 이벤트가 아닙니다.
      </footer>
    </>
  );
}
