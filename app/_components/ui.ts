// 여러 구역이 함께 쓰는 클래스 묶음. 값은 docs/design-visual.md를 따른다.

// 가로 폭을 1120px로 묶고 양옆 여백 24px을 두는 틀
export const container = "mx-auto w-full max-w-[1120px] px-6";

// 구역 사이 세로 여백(5장): clamp(56px, 6vw, 84px)
export const sectionPadding = "py-[clamp(56px,6vw,84px)]";

// 보라색으로 채운 주 버튼(9장, 10장). 높이 44px 이상, 누르면 살짝 줄어든다.
// transition-all을 쓰지 않고 바뀌는 속성만 적는다.
export const primaryButton =
  "inline-flex items-center justify-center rounded-pill bg-brand text-ink-on-brand font-bold " +
  "transition-[background-color,transform] duration-(--motion-fast) ease-(--motion-ease) " +
  "hover:bg-brand-ink active:scale-[0.98]";
