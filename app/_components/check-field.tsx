"use client";

import { useId, useState, type ReactNode } from "react";
import { FieldError } from "./form-fields";

// 신청 폼의 체크 칸(design-visual.md 10장).
// 설명이 있는 칸은 처음에 설명을 접어 두고, 맨 오른쪽 화살표 버튼으로 펼친다(12-08 사용자 요청).

export type CheckFieldProps = {
  name: string;
  label: string;
  // 설명이 없는 칸도 있다(만 14세 확인, D75). 없으면 설명 자리와 펼치기 버튼을 그리지 않는다.
  description?: ReactNode;
  // 펼치기 버튼의 이름. 예: "개인정보 수집·이용 동의 내용 보기". 설명이 있는 칸에만 준다.
  detailsLabel?: string;
  // 반드시 체크할 칸(만 14세, 개인정보 동의)이면 aria-required로 알린다(이슈 #178).
  required?: boolean;
  checked: boolean;
  error?: string;
  onChange: (checked: boolean) => void;
  inputRef: (element: HTMLInputElement | null) => void;
};

export function CheckField({
  name,
  label,
  description,
  detailsLabel,
  required,
  checked,
  error,
  onChange,
  inputRef,
}: CheckFieldProps) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const [open, setOpen] = useState(false);
  const collapsible = Boolean(description && detailsLabel);
  return (
    <div>
      <div className="relative flex gap-3">
        {/* 네모는 20px이지만 누르는 자리는 44px로 넓힌다(10장). 네모 둘레에 겹친 빈 자리를 누르면 네모를 누른 것과 같다.
            빈 자리를 label로 두지 않는다. 칸 하나에 label이 둘이면 첫 label만 읽는 화면 읽기 프로그램이 있어서,
            앞에 오는 빈 label 때문에 칸 이름이 비어 읽힌다(4-2 axe 점검에서 찾음). 글쇠로는 네모 자체로 간다. */}
        <span className="relative mt-0.5 flex size-5 flex-none">
          {/* 오류일 때 네모를 unread-ink 2px로 두르고 2px 띄운다. 글쇠 초점 테두리가 있을 때는 그쪽을 보여 준다. */}
          <input
            ref={inputRef}
            id={id}
            name={name}
            type="checkbox"
            checked={checked}
            onChange={(event) => onChange(event.target.checked)}
            aria-required={required ? true : undefined}
            aria-invalid={error ? true : undefined}
            // 설명이 접혀 숨어 있어도 가리킨다. 숨은 요소도 설명으로는 읽힌다(Chrome 접근성 트리로 확인).
            aria-describedby={[description ? descriptionId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined}
            className={`m-0 size-5 accent-brand ${
              error ? "not-focus-visible:outline-2 not-focus-visible:outline-offset-2 not-focus-visible:outline-unread-ink" : ""
            }`}
          />
          <span aria-hidden="true" className="absolute -inset-3" onClick={() => document.getElementById(id)?.click()} />
        </span>
        <div className="min-w-0 flex-1 text-body-s">
          {/* 펼치기 버튼이 있으면 칸 이름이 버튼 밑으로 들어가지 않게 오른쪽을 비운다. 설명은 버튼 밑까지 넓게 쓴다. */}
          <label htmlFor={id} className={`block font-bold ${collapsible ? "pr-8" : ""}`}>
            {keepDottedWords(label)}
          </label>
          {description && (
            <p id={descriptionId} hidden={collapsible && !open} className="text-ink-muted">
              {description}
            </p>
          )}
        </div>
        {collapsible && (
          // 체크 칸과 따로 된 버튼이다. 눌러도 체크는 바뀌지 않고, 칸 이름을 눌러도 펼쳐지지 않는다.
          // 누르는 자리는 44px이고, 칸 이름 첫 줄 오른쪽 끝에 겹쳐 두어 줄 높이는 그대로 둔다.
          <button
            type="button"
            aria-expanded={open}
            aria-controls={descriptionId}
            aria-label={detailsLabel}
            onClick={() => setOpen((value) => !value)}
            // 마우스를 올리면 버튼 자리(44px)에만 옅은 보라 원을 깔고 화살표를 진하게 한다(12-09 사용자 결정).
            // 줄 전체는 바꾸지 않는다(칸 이름은 체크를 바꾼다). 화살표 방향은 열림 상태만 나타내므로 호버에서 돌리지 않는다.
            className="absolute -top-3 -right-3 flex size-11 items-center justify-center rounded-pill text-ink-muted transition-colors duration-(--motion-fast) ease-(--motion-ease) hover:bg-surface-soft hover:text-ink"
          >
            {/* 접혔을 때 오른쪽, 펼치면 아래를 가리킨다 */}
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
              focusable="false"
              className={`transition-transform duration-(--motion-fast) ease-(--motion-ease) ${open ? "rotate-90" : ""}`}
            >
              <path d="M6 3l5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>
      {/* 오류 문구는 설명이 접혀 있어도 늘 보인다 */}
      {error && <FieldError id={errorId} message={error} />}
    </div>
  );
}

// "수집·이용에"처럼 가운뎃점이 든 낱말은 점 앞뒤에서 줄이 꺾이지 않게 묶는다(360px에서 "수집 / ·이용에"로 꺾였음).
// 읽히는 이름은 그대로다.
function keepDottedWords(text: string): ReactNode {
  return text.split(/(\S*·\S*)/).map((part, index) =>
    part.includes("·") ? (
      <span key={index} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}
