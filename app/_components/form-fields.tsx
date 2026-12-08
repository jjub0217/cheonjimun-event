import { useId } from "react";
import { AlertIcon } from "./AlertIcon";

// 신청 폼과 신청 취소 화면이 함께 쓰는 칸과 버튼(design-visual.md 9장, 10장).

// 버튼 모양(design-visual.md 9장, 10장). 높이 56px.
// 누를 수 없는 버튼(보내는 중, 쓸 수 없음)에는 hover와 active를 주지 않으려고, 두 상태를 평소 모양에만 적는다.
export type ButtonState = "idle" | "sending" | "blocked";

const buttonBase =
  "relative flex h-14 w-full items-center justify-center overflow-hidden rounded-pill text-title-m " +
  "transition-[background-color,box-shadow,transform] duration-(--motion-fast) ease-(--motion-ease)";

// 보내는 중: 바탕과 글자는 그대로, 그림자만 빼고 ink 막이 숨 쉰다. 움직임을 줄인 사람에게는 끈다.
const breathing =
  "cursor-progress after:absolute after:inset-0 after:rounded-[inherit] after:bg-ink after:opacity-0 " +
  "after:content-[''] after:animate-breathe motion-reduce:after:animate-none";

const BUTTON_LOOKS = {
  // 채운 버튼: 그 화면의 단 하나뿐인 주 행동
  brand: {
    idle: "bg-brand text-ink-on-brand shadow-button hover:bg-brand-ink active:scale-[0.98]",
    sending: `bg-brand text-ink-on-brand ${breathing}`,
    // 쓸 수 없는 버튼: 연한 보라 채움 + 진한 보라 테두리와 글자, 그림자 없음
    blocked: "border border-brand-ink bg-surface-soft text-brand-ink cursor-not-allowed",
  },
  // 되돌릴 수 없는 버튼(취소 확인 화면의 "신청 취소하기"): 분홍, 처음부터 그림자 없음
  unread: {
    idle: "bg-unread-ink text-ink-on-brand active:scale-[0.98]",
    sending: `bg-unread-ink text-ink-on-brand ${breathing}`,
    blocked: "border border-unread-ink bg-unread-surface text-unread-ink cursor-not-allowed",
  },
} as const;

export function buttonClass(family: keyof typeof BUTTON_LOOKS, state: ButtonState): string {
  return `${buttonBase} ${BUTTON_LOOKS[family][state]}`;
}

// 보조 버튼(취소 확인 화면의 "돌아가기"). 보내는 중에도 모양은 그대로 두고 aria-disabled만 준다(10장).
export function secondaryButtonClass(waiting: boolean): string {
  return (
    "flex h-14 w-full items-center justify-center rounded-pill border border-line-field-strong bg-surface-page " +
    "text-title-m text-ink transition-transform duration-(--motion-fast) ease-(--motion-ease) " +
    (waiting ? "" : "active:scale-[0.98]")
  );
}

export const fieldBase =
  "h-13.5 w-full rounded-field border bg-surface-page px-4 text-body-m text-ink " +
  "transition-[border-color] duration-(--motion-fast) ease-(--motion-ease)";

function borderFor(error?: string) {
  return error ? "border-unread-ink" : "border-line-field-strong";
}

export type TextFieldProps = {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  help?: string;
  // 반드시 채울 칸이면 aria-required로 알린다. HTML required는 쓰지 않는다. 폼이 noValidate라 브라우저 말풍선 대신 우리 오류 문구를 쓴다(이슈 #178).
  required?: boolean;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  inputRef: (element: HTMLInputElement | null) => void;
};

export function TextField({
  label,
  name,
  type = "text",
  autoComplete,
  placeholder,
  help,
  required,
  value,
  error,
  onChange,
  inputRef,
}: TextFieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-label">
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-required={required ? true : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || help ? noteId : undefined}
        className={`${fieldBase} ${borderFor(error)}`}
      />
      {/* 도움말이 있는 칸은 오류일 때 도움말 자리에 오류 문구를 둔다. 두 줄을 쌓지 않는다(design-visual.md 10장). */}
      {error ? (
        <FieldError id={noteId} message={error} />
      ) : (
        help && (
          <p id={noteId} className="mt-2 text-caption-s text-ink-muted">
            {help}
          </p>
        )
      )}
    </div>
  );
}

export type SelectFieldProps = {
  label: string;
  name: string;
  options: { value: string; label: string; full: boolean }[];
  help?: string;
  // 반드시 채울 칸이면 aria-required로 알린다. HTML required는 쓰지 않는다. 폼이 noValidate라 브라우저 말풍선 대신 우리 오류 문구를 쓴다(이슈 #178).
  required?: boolean;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  selectRef: (element: HTMLSelectElement | null) => void;
};

export function SelectField({ label, name, options, help, required, value, error, onChange, selectRef }: SelectFieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className="min-w-0 flex-[1_1_200px]">
      <label htmlFor={id} className="mb-2 block text-label">
        {label}
      </label>
      <select
        ref={selectRef}
        id={id}
        name={name}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-required={required ? true : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || help ? noteId : undefined}
        className={`${fieldBase} ${borderFor(error)} select-arrow pr-11`}
      >
        {/* 처음에는 아무것도 고르지 않은 상태로 둔다. 고르지 않고 보내면 "골라 주세요" 문구가 나온다. */}
        <option value="" disabled>
          골라 주세요
        </option>
        {options.map((option) => (
          <option key={option.value} value={option.value} disabled={option.full}>
            {option.label}
          </option>
        ))}
      </select>
      {/* 이메일 칸과 같다. 도움말이 있으면 오류일 때 그 자리에 오류 문구를 둔다(design-landing.md 3장 6구역, D74). */}
      {error ? (
        <FieldError id={noteId} message={error} />
      ) : (
        help && (
          <p id={noteId} className="mt-2 text-caption-s text-ink-muted">
            {help}
          </p>
        )
      )}
    </div>
  );
}

// 체크 칸(CheckField)은 설명을 접었다 펼치는 상태가 있어서 화면 쪽 파일 check-field.tsx에 둔다.
// 이 파일은 서버에서 그리는 취소 페이지도 불러서 상태(useState)를 쓸 수 없다.

export function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-caption-s text-unread-ink">
      <AlertIcon className="mt-0.75 size-3.5 flex-none" />
      {message}
    </p>
  );
}
