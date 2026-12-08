import { container, sectionPadding } from "../ui";

// 4구역 진행 방식(design-landing.md 3장 4구역). 순서가 있는 단계라 ol로 둔다.
const STEPS = [
  {
    title: "이 페이지에서 신청",
    body: "이름과 이메일을 적고 학년과 회차를 고른 뒤, 만 14세 이상인지 확인하고 개인정보 수집에 동의하면 신청이 끝나요. 앱에 가입하지 않아도 돼요.",
  },
  {
    title: "앱 설치와 가입",
    body: "진단은 천지문 앱에서 진행해요. 신청할 때 적은 이메일 주소와 같은 주소로 가입해 주세요.",
  },
  {
    title: "회차 날짜에 80분 진단",
    body: "수능과 같은 80분 동안 여러 비문학 지문을 풀어요. 중간에 멈추지 말고 한 번에 풀어 주세요.",
  },
  {
    title: "리포트 확인",
    body: "문단마다 머문 시간과 문제마다 정답의 근거가 되는 문단을 읽었는지를 앱에서 확인해요.",
  },
];

export function ProcessSection() {
  return (
    <section aria-labelledby="process-heading" className={`${container} ${sectionPadding}`}>
      <h2 id="process-heading" className="mb-3 text-display-m">신청부터 리포트까지 네 걸음</h2>
      <p className="mb-10 text-body-l text-ink-muted">신청은 이 페이지에서 하고, 진단과 리포트 확인은 천지문 앱에서 해요.</p>
      {/* 640px 미만: 한 칸씩 세로로, 번호 옆 점선은 가로(처음 모양 그대로).
          640~1023px: 한 줄에 한 단계씩 세로로 쌓고, 번호는 왼쪽, 제목과 설명은 오른쪽에 둔다.
          점선은 번호 아래로 내려가 다음 단계의 번호까지 잇는 세로선이다(2-6 캡처 뒤 사용자 요청).
          1024px 이상: 4칸 한 줄. */}
      <ol className="grid grid-cols-1 gap-6 sm:gap-0 lg:grid-cols-4 lg:gap-6">
        {STEPS.map((step, index) => {
          const isLast = index === STEPS.length - 1;
          return (
            <li key={step.title} className={`min-w-0 sm:max-lg:flex sm:max-lg:gap-5 ${isLast ? "" : "sm:max-lg:pb-2"}`}>
              {/* 세로로 쌓을 때(640~1023px)는 이 칸이 li 높이만큼 늘어나, 점선이 칸 사이 여백까지 이어진다 */}
              <div className="mb-4 flex items-center gap-3 sm:max-lg:mb-0 sm:max-lg:flex-none sm:max-lg:flex-col sm:max-lg:gap-2">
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
                    <span
                      aria-hidden="true"
                      className="h-0 flex-1 border-t-[3px] border-dotted border-brand-weak sm:max-lg:h-auto sm:max-lg:min-h-6 sm:max-lg:w-0 sm:max-lg:border-t-0 sm:max-lg:border-l-[3px]"
                    />
                  </>
                )}
              </div>
              {/* 세로로 쌓을 때는 번호 가운데와 제목 첫 줄이 맞도록 위 여백을 준다. 마지막 단계는 아래 여백을 두지 않는다. */}
              <div className={`min-w-0 sm:max-lg:pt-2.5 ${isLast ? "" : "sm:max-lg:pb-6"}`}>
                <h3 className="mb-2 text-title-l">{step.title}</h3>
                <p className="text-body-s text-ink-muted">{step.body}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
