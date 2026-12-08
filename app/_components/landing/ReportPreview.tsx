import { container, sectionPadding } from "../ui";
import {
  HIGHLIGHTED_PARAGRAPH,
  PARAGRAPHS,
  QUESTIONS,
  barPercent,
  formatDuration,
  questionStatus,
} from "./report-data";

// 3구역 리포트 미리보기. 페이지의 어두운 구역 두 곳(이 구역과 푸터) 가운데 하나다(design-visual.md 2장).
// data-zone="dark"가 붙은 곳 안에서는 초점 테두리가 focus-brand로 바뀐다(globals.css).
// 어두운 배경에서는 그림자를 쓰지 않고 배경의 밝기 차이(focus-surface, focus-surface-raised)로 층을 나눈다.
export function ReportPreview() {
  return (
    <section aria-labelledby="report-heading" data-zone="dark" className="bg-focus-surface">
      <div className={`${container} ${sectionPadding}`}>
        <p className="mb-4 inline-block rounded-pill bg-focus-surface-raised px-4 py-2 text-caption font-bold text-focus-brand">
          진단이 끝나면 받는 리포트
        </p>
        <h2 id="report-heading" className="mb-4 text-display-m text-focus-ink">문제마다 근거 문단을 읽었는지 보여 줘요</h2>
        <p className="mb-10 max-w-[34em] text-body-l text-focus-ink-muted">
          아래는 리포트 화면을 미리 보여 주는 예시예요.
          <br />
          실제 기출 지문도, 실제 측정값도 아니에요.
        </p>
        <div className="flex flex-wrap items-start gap-6">
          <DwellCard />
          <EvidenceCard />
        </div>
      </div>
    </section>
  );
}

const card = "min-w-0 flex-[1_1_400px] rounded-l bg-focus-surface-raised p-8";

// 문단마다 머문 시간. 막대 높이는 화면 폭을 따라간다(8장). 가장 짧은 채움이 점처럼 보이지 않게 하려는 것이다.
function DwellCard() {
  const total = PARAGRAPHS.reduce((sum, p) => sum + p.seconds, 0);
  return (
    <div className={card}>
      <h3 className="mb-2 text-title-l text-focus-ink">문단마다 머문 시간</h3>
      <p className="mb-6 text-caption text-focus-ink-muted">지문 2 · 경제 · 전체 {formatDuration(total)}</p>
      <ol className="flex flex-col gap-4">
        {PARAGRAPHS.map((p) => {
          const highlighted = p.label === HIGHLIGHTED_PARAGRAPH;
          return (
            <li key={p.label}>
              <div className="mb-2 flex justify-between text-caption">
                <span className="font-medium text-focus-ink">{p.label}</span>
                <span className={highlighted ? "font-bold text-focus-ink" : "text-focus-ink-muted"}>
                  {formatDuration(p.seconds)}
                </span>
              </div>
              {/* 시간은 바로 위에 글로 적혀 있어서 막대는 화면 읽기 프로그램이 건너뛴다. */}
              <div aria-hidden="true" className="h-[clamp(12px,1.56vw,20px)] rounded-pill bg-focus-track">
                <div
                  className="h-full rounded-pill bg-focus-brand"
                  style={{ width: `${barPercent(p.seconds, PARAGRAPHS)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-6 rounded-field bg-unread-surface p-4 text-caption text-ink">
        3문단에 머문 시간은 16초예요.
      </p>
    </div>
  );
}

// 문제마다 정답의 근거가 되는 문단을 읽었는지. 색만으로 뜻을 전하지 않는다(4장): 바탕색, 아이콘, 글자 셋을 함께 쓴다.
function EvidenceCard() {
  return (
    <div className={card}>
      <h3 className="mb-2 text-title-l text-focus-ink">문제마다 정답의 근거가 되는 문단을 읽었는지</h3>
      <p className="mb-6 text-caption text-focus-ink-muted">지문 2 · {QUESTIONS.length}문항</p>
      {/* 줄 폭이 320px보다 좁으면 네 줄 모두 결과를 둘째 줄에 둔다. 넘칠 때만 내려가면 줄마다 모양이 달라진다(2-6 캡처). */}
      <ul className="@container flex flex-col gap-3">
        {QUESTIONS.map((q) => (
          <li
            key={q.label}
            className={`flex flex-col items-start gap-1.5 rounded-field px-4 py-3 @xs:flex-row @xs:items-center @xs:justify-between @xs:gap-3 ${
              q.read ? "bg-read-surface" : "border border-unread-line bg-unread-surface"
            }`}
          >
            <span className="text-body-s-strong text-ink">{q.label}</span>
            <span
              className={`inline-flex items-center gap-2 text-caption-s font-bold ${
                q.read ? "text-read-ink" : "text-unread-ink"
              }`}
            >
              <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
                {q.read ? (
                  <path d="M3 8.5l3.2 3.2L13 5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                ) : (
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
                )}
              </svg>
              {questionStatus(q)}
            </span>
          </li>
        ))}
      </ul>
      {/* 목록의 "안 읽음"은 앱이 내린 판정이다. 설명은 그 판정과 재어 둔 머문 시간(왼쪽 카드와 같은 16초)을 함께 적어,
          목록과 설명이 서로 다르게 말하지 않게 한다(D76, 12-08 사용자 확정). */}
      <p className="mt-6 rounded-field bg-surface-band p-4 text-caption text-ink">
        13번은 맞혔지만, 정답의 근거가 되는 3문단은 앱에서 &quot;안 읽음&quot;으로 표시됐어요.
        <br />
        이 문단에 머문 시간은 16초예요.
      </p>
    </div>
  );
}
