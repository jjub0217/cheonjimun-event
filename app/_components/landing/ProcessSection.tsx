import { container, sectionPadding } from "../ui";

// 4구역 진행 방식(design-landing.md 3장 4구역). 순서가 있는 단계라 ol로 둔다.
const STEPS = [
  {
    title: "이 페이지에서 신청",
    body: "이름, 이메일, 학년, 회차를 적고 개인정보 수집에 동의하면 끝이에요. 가입하지 않아도 신청할 수 있어요.",
  },
  {
    title: "앱 설치와 가입",
    body: "진단은 천지문 앱에서 진행해요. 신청할 때 적은 이메일과 같은 이메일로 가입해 주세요.",
  },
  {
    title: "회차 날짜에 80분 진단",
    body: "수능과 같은 80분 동안 여러 비문학 지문을 풀어요. 중간에 멈추지 않고 한 번에 푸는 것을 권해요.",
  },
  {
    title: "리포트 확인",
    body: "문단마다 머문 시간과, 문제마다 근거 문단을 읽었는지를 앱에서 확인해요.",
  },
];

export function ProcessSection() {
  return (
    <section className={`${container} ${sectionPadding}`}>
      <h2 className="mb-3 text-display-m">신청부터 리포트까지 네 걸음</h2>
      <p className="mb-10 text-body-l text-ink-muted">신청은 이 페이지에서, 진단과 리포트 확인은 천지문 앱에서 해요.</p>
      {/* 640px 미만은 한 칸, 640~1023px은 2칸 2줄, 1024px 이상은 4칸 한 줄. 4단계만 혼자 남지 않게 한다(2-6 캡처). */}
      <ol className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map((step, index) => {
          const isLast = index === STEPS.length - 1;
          return (
            <li key={step.title} className="min-w-0">
              <div className="mb-4 flex items-center gap-3">
                {isLast ? (
                  // 마지막 단계는 숫자 대신 체크 표시. 순서는 ol이 읽어 주므로 그림은 건너뛴다.
                  <span className="inline-flex size-[46px] flex-none items-center justify-center rounded-pill bg-reward">
                    <svg width="22" height="22" viewBox="0 0 16 16" fill="none" aria-hidden="true" focusable="false">
                      <path
                        d="M3 8.5l3.2 3.2L13 5"
                        stroke="var(--color-reward-ink)"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                ) : (
                  <>
                    <span
                      aria-hidden="true"
                      className="inline-flex size-[46px] flex-none items-center justify-center rounded-pill bg-brand text-title-m font-black text-ink-on-brand"
                    >
                      {index + 1}
                    </span>
                    {/* 단계 사이를 잇는 점선(design-visual.md 2장 brand-weak). mascot-line은 마스코트 전용이라 쓰지 않는다. */}
                    <span aria-hidden="true" className="h-0 flex-1 border-t-[3px] border-dotted border-brand-weak" />
                  </>
                )}
              </div>
              <h3 className="mb-2 text-title-l">{step.title}</h3>
              <p className="text-body-s text-ink-muted">{step.body}</p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
