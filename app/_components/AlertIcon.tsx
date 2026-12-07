// 느낌표 동그라미. 오류는 색, 아이콘, 글 셋이 함께 간다(design-visual.md 10장). 글이 있어 그림은 건너뛴다.
export function AlertIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" className={`text-unread-ink ${className ?? ""}`}>
      <circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 4.6v4.1M8 11.2v.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
