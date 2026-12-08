import type { ReactNode } from "react";
import { container, sectionPadding } from "../ui";

// 2구역 문제 제기. 카드는 누를 수 없어서 테두리만 쓰고 그림자를 쓰지 않는다(design-visual.md 7장).
type Problem = { title: string; body: string; tile: string; icon: ReactNode };

const PROBLEMS: Problem[] = [
  {
    title: "찍어서 맞힌 문제도 섞여 있다",
    body: "정답의 근거가 되는 문단을 읽지 않고 답을 골라도, 맞히면 정답으로 처리돼요. 그래서 부족한 부분을 알아채기 어려워요.",
    tile: "bg-surface-soft",
    icon: (
      <>
        <path
          d="M12 7.5C10.8 6.2 9.2 5.5 7 5.5H4v12h3c2.2 0 3.8.7 5 2 1.2-1.3 2.8-2 5-2h3v-12h-3c-2.2 0-3.8.7-5 2z"
          stroke="var(--color-brand)"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M12 7.5v14" stroke="var(--color-brand)" strokeWidth="1.8" />
      </>
    ),
  },
  {
    title: "어느 문단에 시간을 많이 썼는지 모른다",
    body: "시험이 끝나면 시간이 부족했다는 것만 기억나고, 어느 문단에서 시간이 오래 걸렸는지는 알기 어려워요.",
    tile: "bg-tint-green",
    icon: (
      <>
        <circle cx="12" cy="13" r="8" stroke="var(--color-read-ink)" strokeWidth="1.8" />
        <path d="M12 9v4.4l2.8 2" stroke="var(--color-read-ink)" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M9 2.8h6" stroke="var(--color-read-ink)" strokeWidth="1.8" strokeLinecap="round" />
      </>
    ),
  },
  {
    title: "어떤 읽기 습관을 고쳐야 할지 알기 어렵다",
    body: '"더 꼼꼼히 읽자"는 다짐만 남고, 다음 시험에서도 같은 일이 반복되기 쉬워요.',
    tile: "bg-tint-orange",
    icon: (
      <>
        <path d="M20 12a8 8 0 1 1-2.6-5.9" stroke="var(--color-tint-orange-ink)" strokeWidth="1.8" strokeLinecap="round" />
        <path
          d="M20 3v4.5h-4.5"
          stroke="var(--color-tint-orange-ink)"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </>
    ),
  },
];

export function ProblemSection() {
  return (
    <section aria-labelledby="problem-heading" className={`${container} ${sectionPadding}`}>
      <h2 id="problem-heading" className="mb-4 text-display-m">문제를 맞혔어도, 정답의 근거가 되는 문단을 읽었는지는 알 수 없어요</h2>
      <p className="mb-10 max-w-[34em] text-body-l text-ink-muted">
        채점표에는 O와 X만 남아요. 그래서 다음 시험에서 무엇을 보완해야 할지 알기 어려워요.
      </p>
      {/* 1024px 미만은 카드 셋을 한 줄에 하나씩 세로로, 1024px 이상은 세 장을 한 줄에 둔다.
          전에는 폭에 따라 2장과 1장으로 갈라졌다(2-6 캡처 뒤 사용자 요청). */}
      <ul className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {PROBLEMS.map((problem) => (
          <li
            key={problem.title}
            className="min-w-0 rounded-l border border-line bg-surface-card px-6 py-8"
          >
            <span className={`mb-4 inline-flex size-14 items-center justify-center rounded-m ${problem.tile}`}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false">
                {problem.icon}
              </svg>
            </span>
            <h3 className="mb-2 text-title-l">{problem.title}</h3>
            <p className="text-body-s text-ink-muted">{problem.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
