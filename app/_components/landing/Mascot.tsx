// 마스코트 "문단이". 이 과제를 위해 디자인 세션이 새로 그린 그림이다(design-visual.md 1장).
// 장식이라 화면 읽기 프로그램은 건너뛴다(aria-hidden). 안 보여도 놓치는 내용이 없다.

// header: 머리글, hero: 첫 화면 시선 카드 옆, bubble: 6구역 응원 말풍선(노란 테두리, 글줄 없음)
type Variant = "header" | "hero" | "bubble";

export function Mascot({ variant, className }: { variant: Variant; className?: string }) {
  if (variant === "bubble") return <BubbleMascot className={className} />;
  const isHero = variant === "hero";
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" className={className}>
      <rect
        x="22"
        y="26"
        width="156"
        height="150"
        rx="44"
        fill={isHero ? "var(--color-surface-card)" : "var(--color-surface-soft)"}
        stroke="var(--color-mascot-line)"
        strokeWidth="5"
      />
      {/* 책갈피 */}
      <path d="M118 26h24v34l-12-9-12 9z" fill="var(--color-reward)" />
      {isHero ? (
        <>
          <circle cx="70" cy="92" r="11" fill="var(--color-ink)" />
          <circle cx="118" cy="92" r="11" fill="var(--color-ink)" />
          <circle cx="50" cy="114" r="8" fill="var(--color-mascot-cheek)" />
          <circle cx="142" cy="114" r="8" fill="var(--color-mascot-cheek)" />
          <path d="M82 120q14 12 28 0" stroke="var(--color-ink)" strokeWidth="7" strokeLinecap="round" fill="none" />
          <rect x="52" y="144" width="96" height="9" rx="4.5" fill="var(--color-surface-soft)" />
          <rect x="52" y="160" width="58" height="9" rx="4.5" fill="var(--color-brand)" />
        </>
      ) : (
        <>
          <circle cx="76" cy="92" r="11" fill="var(--color-ink)" />
          <circle cx="124" cy="92" r="11" fill="var(--color-ink)" />
          <path d="M86 118q14 12 28 0" stroke="var(--color-ink)" strokeWidth="7" strokeLinecap="round" fill="none" />
          <rect x="56" y="142" width="60" height="9" rx="4.5" fill="var(--color-brand)" />
        </>
      )}
    </svg>
  );
}

function BubbleMascot({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" className={className}>
      <rect
        x="22"
        y="26"
        width="156"
        height="150"
        rx="44"
        fill="var(--color-surface-card)"
        stroke="var(--color-mascot-line-warm)"
        strokeWidth="5"
      />
      <path d="M118 26h24v34l-12-9-12 9z" fill="var(--color-reward)" />
      <circle cx="74" cy="94" r="11" fill="var(--color-ink)" />
      <circle cx="126" cy="94" r="11" fill="var(--color-ink)" />
      <circle cx="52" cy="116" r="8" fill="var(--color-mascot-cheek)" />
      <circle cx="148" cy="116" r="8" fill="var(--color-mascot-cheek)" />
      <path d="M84 122q16 14 32 0" stroke="var(--color-ink)" strokeWidth="7" strokeLinecap="round" fill="none" />
    </svg>
  );
}
