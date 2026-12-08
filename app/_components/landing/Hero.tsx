import { SESSION_CAPACITY } from "@/lib/applications/event";
import { container, primaryButton } from "../ui";
import { Mascot } from "./Mascot";

// 1구역 첫 화면. 머리말과 버튼은 D12 확정 문구 그대로다. 큰 제목은 D73에서 바꿨다.
// 작은 설명은 D12 원문에서 여러 번 고쳐 지금 문장이 됐다. 바뀐 순서는 decisions.md D12의 덧붙임에 있다
// (마지막은 서비스가 무엇인지 밝히도록 고친 것, 이슈 #196, 12-08 사용자 결정).
const SUMMARY = [
  { term: "진단 회차", value: "1월 토요일 세 번" },
  // 정원 숫자는 서버 설정(event.ts)에서 가져온다(#118 AI 리뷰)
  { term: "정원", value: `회차마다 ${SESSION_CAPACITY}명` },
  { term: "신청 기간", value: "2026.12.01 ~ 2027.01.06" },
];

export function Hero() {
  return (
    <section aria-labelledby="hero-heading" className="relative overflow-hidden bg-surface-band">
      {/* 구역 아래 물결 장식(decor-hill). 뜻이 없는 장식이다. */}
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
        className="absolute inset-x-0 bottom-0 h-21 w-full"
      >
        <path d="M0 92c180-44 360-44 540-8s360 44 540 8 300-44 360-52v80H0z" fill="var(--color-decor-hill)" />
        <path d="M0 110c200-30 400-26 620 2s420 28 620-6c80-14 140-22 200-26v40H0z" fill="var(--color-surface-page)" />
      </svg>

      <div className={`${container} relative flex flex-wrap items-center gap-14 pt-14 pb-21`}>
        <div className="min-w-0 flex-[999_1_420px]">
          <p className="mb-5 inline-flex items-center gap-2 rounded-pill bg-surface-card px-4 py-2 text-caption font-bold text-brand-ink shadow-chip">
            <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
              <path
                d="M8 1.5v13M2.4 4.75l11.2 6.5M13.6 4.75L2.4 11.25"
                stroke="var(--color-brand)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            1월 겨울방학 비문학 실전 진단
          </p>
          <h1 id="hero-heading" className="mb-5 text-display-l">
            새 학년이 되기 전,
            <br />
            80분 실전으로
            <br />
            내 비문학 읽기를 점검해요
          </h1>
          <p className="mb-8 max-w-[30em] text-body-l text-ink-muted">
            {/* 첫 화면에서 서비스가 무엇인지 알 수 있게 앱 이름과 하는 일을 밝힌다(평가 기준 2번, 12-08 사용자 결정) */}
            시선추적 학습 앱 천지문으로 수능과 같은 80분 동안 비문학 지문을 풀고, 문제마다 정답의 근거가 되는 문단을 실제로
            읽었는지 확인해요.
          </p>
          <a href="#apply" className={`${primaryButton} min-h-14 gap-3 px-8 text-title-m shadow-button`}>
            무료 실전 진단 신청하기
            <svg width="18" height="18" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
              <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </a>
          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-3">
            {SUMMARY.map((item) => (
              <div key={item.term}>
                <dt className="mb-1 text-caption-s text-ink-muted">{item.term}</dt>
                <dd className="text-label">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <GazeCard />
      </div>
    </section>
  );
}

// 시선 카드: 실제 지문이 아니라 회색 줄로 그린 그림이다. 색으로 표시된 두 줄이 오래 머문 줄이다.
// 머문 시간은 두 단계라 연한 쪽(brand-weak)과 진한 쪽(brand)으로 나눈다.
const GAZE_LINES = [
  { width: "96%" },
  { width: "88%" },
  { width: "72%", tone: "bg-brand-weak", seconds: "2.4초" },
  { width: "84%", tone: "bg-brand", seconds: "3.1초" },
  { width: "92%" },
  { width: "64%" },
];

function GazeCard() {
  return (
    <div className="relative min-w-0 flex-[1_1_380px] pt-10">
      <Mascot variant="hero" className="absolute -top-4 right-1 z-10 size-31" />
      <div className="relative rounded-l bg-surface-card p-8 shadow-card">
        <p className="mb-5 text-caption-s text-ink-muted">지문 1 · 2문단</p>
        {/* 회색 줄은 장식이라 건너뛰고, 숫자(2.4초, 3.1초)만 읽힌다. */}
        <div className="flex flex-col gap-3">
          {GAZE_LINES.map((line, i) =>
            line.seconds ? (
              <div key={i} className="flex items-center gap-3">
                <div aria-hidden="true" className={`h-3 rounded-bar ${line.tone}`} style={{ width: line.width }} />
                <span className="text-caption-s font-bold text-brand-ink">{line.seconds}</span>
              </div>
            ) : (
              <div key={i} aria-hidden="true" className="h-3 rounded-bar bg-line" style={{ width: line.width }} />
            ),
          )}
        </div>
        <p className="mt-6 border-t border-line pt-4 text-caption-s text-ink-muted">
          색으로 표시된 줄에 시선이 오래 머물렀어요.
          <br />
          예시로 만든 화면이에요.
        </p>
      </div>
    </div>
  );
}
