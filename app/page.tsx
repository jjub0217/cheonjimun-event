import { ApplySection } from "./_components/landing/ApplySection";
import { FaqSection } from "./_components/landing/FaqSection";
import { Hero } from "./_components/landing/Hero";
import { ProblemSection } from "./_components/landing/ProblemSection";
import { ProcessSection } from "./_components/landing/ProcessSection";
import { ReportPreview } from "./_components/landing/ReportPreview";
import { ScheduleSection } from "./_components/landing/ScheduleSection";
import { SiteFooter } from "./_components/landing/SiteFooter";
import { SiteHeader } from "./_components/landing/SiteHeader";

// 랜딩페이지. 구역 순서와 문구는 docs/design-landing.md 3장을 따른다.
export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <ProblemSection />
        <ReportPreview />
        <ProcessSection />
        <ScheduleSection />
        <ApplySection />
        <FaqSection />
      </main>
      <SiteFooter />
    </>
  );
}
