"use client";

import { useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { SessionId } from "@/lib/applications/event";
import { parseApplicationInput } from "@/lib/applications/schema";
import { AlertIcon } from "../AlertIcon";
import { postJson } from "../request";
import { ApplyDone } from "./ApplyDone";
import {
  GRADE_OPTIONS,
  noResponseError,
  readApplied,
  readFormError,
  sessionOptions,
  type Applied,
  type FormError,
} from "./apply-data";

// 6구역 신청 폼(design-landing.md 3장 6구역, design-visual.md 10장, plan.md 3-6).
// 성공하면 같은 자리에 완료 화면을 그린다.

const IDLE_LABEL = "무료 실전 진단 신청하기";
const SENDING_LABEL = "신청하는 중이에요";

type Values = {
  name: string;
  email: string;
  grade: string;
  sessionId: string;
  agreedToPrivacy: boolean;
  agreedToMarketing: boolean;
};

const EMPTY: Values = { name: "", email: "", grade: "", sessionId: "", agreedToPrivacy: false, agreedToMarketing: false };

// 틀린 칸으로 초점을 옮길 때의 순서
const FIELD_ORDER: (keyof Values)[] = ["name", "email", "grade", "sessionId", "agreedToPrivacy", "agreedToMarketing"];

// idle: 누를 수 있음, sending: 응답을 기다리는 중, blocked: APPLICATION_CLOSED로 못 누름(D65)
type Phase = "idle" | "sending" | "blocked";

// 비어 있는 칸을 "적지 않음"(undefined)으로 바꿔 검사한다. 그래야 Zod가 "골라 주세요", "적어 주세요" 문구를 낸다.
// 이메일은 schema.ts 규칙이 빈 글자에도 "형식이 올바르지 않아요"를 내서(12-07 확인) 공백만 있어도 비운 것으로 본다.
function toInput(values: Values) {
  return {
    ...values,
    email: values.email.trim() || undefined,
    grade: values.grade || undefined,
    sessionId: values.sessionId || undefined,
  };
}

function check(values: Values): Record<string, string> {
  const parsed = parseApplicationInput(toInput(values));
  return parsed.ok ? {} : parsed.fields;
}

export function ApplyForm({ remaining, intro }: { remaining: Record<SessionId, number>; intro?: ReactNode }) {
  const id = useId();
  const [values, setValues] = useState<Values>(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<FormError | null>(null);
  const [phase, setPhaseState] = useState<Phase>("idle");
  const [applied, setApplied] = useState<Applied | null>(null);

  // 응답은 늦게 올 수 있어서 지금 상태를 state가 아닌 ref로도 읽는다
  const phaseRef = useRef<Phase>("idle");
  const appliedRef = useRef(false);
  const attemptRef = useRef(0);
  const fieldRefs = useRef<Partial<Record<keyof Values, HTMLInputElement | HTMLSelectElement | null>>>({});

  function setPhase(next: Phase) {
    phaseRef.current = next;
    setPhaseState(next);
  }

  function update<K extends keyof Values>(key: K, value: Values[K]) {
    const next = { ...values, [key]: value };
    setValues(next);
    // 이 칸에 오류가 떠 있을 때만 다시 검사해, 고쳐지면 문구를 내리고 도움말을 돌려놓는다
    if (fieldErrors[key]) {
      const message = check(next)[key];
      setFieldErrors((current) => {
        const rest = { ...current };
        delete rest[key];
        return message ? { ...rest, [key]: message } : rest;
      });
    }
  }

  function showError(error: FormError) {
    setFormError(error);
    setFieldErrors(error.fields);
    setPhase(error.blocksButton ? "blocked" : "idle");
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    // aria-disabled는 누르기를 막지 않아서 여기서 막는다
    if (phaseRef.current !== "idle") return;

    const errors = check(values);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const first = FIELD_ORDER.find((key) => errors[key]);
      if (first) fieldRefs.current[first]?.focus();
      return;
    }

    const attempt = ++attemptRef.current;
    setPhase("sending");

    const reply = await postJson("/api/applications", toBody(values), () => {
      // 기다리는 시간이 지났다. 이 요청이 마지막 요청이고 아직 완료 화면이 아닐 때만 문구를 보여 준다.
      if (appliedRef.current || attempt !== attemptRef.current) return;
      showError(noResponseError());
    });

    // 완료 화면이 그려진 뒤에는 어떤 응답도 그 화면을 덮지 않는다(D49)
    if (appliedRef.current) return;

    // 201은 늦게 와도 쓴다. 신청은 이미 됐고 번호는 이 화면에서만 볼 수 있다(D38, D49).
    if (reply.kind === "response" && reply.status === 201) {
      const result = readApplied(reply.body);
      if (result) {
        appliedRef.current = true;
        setApplied(result);
        return;
      }
    }

    // 오류 응답끼리는 뒤에 온 것이 이긴다(D49). 다만 더 새 요청을 기다리는 중이면 그 결과가 뒤에 온다.
    // 못 누르게 된 버튼은 풀지 않는다(D65).
    // await 뒤라 지금 상태를 다시 읽는다. 그사이 기다림이 끝났거나 새 요청을 보냈을 수 있다.
    const now = phaseRef.current as Phase;
    if (now === "blocked") return;
    if (attempt !== attemptRef.current && now === "sending") return;

    showError(reply.kind === "response" && reply.status !== 201 ? readFormError(reply.body) : noResponseError());
  }

  if (applied) return <ApplyDone applied={applied} />;

  const alertId = `${id}-alert`;
  const sending = phase === "sending";
  const blocked = phase === "blocked";
  const label = sending ? SENDING_LABEL : IDLE_LABEL;

  return (
    <>
      {intro}
      {formError && (
        <div
          id={alertId}
          role="alert"
          className="mb-8 flex items-start gap-3 rounded-m border border-unread-line bg-unread-surface p-5"
        >
          <AlertIcon className="mt-0.5 size-5 flex-none" />
          <p className="text-body-m font-bold">{formError.message}</p>
        </div>
      )}
      <form noValidate onSubmit={submit} className="flex flex-col gap-6">
        <TextField
          label="이름"
          name="name"
          autoComplete="name"
          placeholder="홍길동"
          value={values.name}
          error={fieldErrors.name}
          onChange={(value) => update("name", value)}
          inputRef={(element) => {
            fieldRefs.current.name = element;
          }}
        />
        <TextField
          label="이메일"
          name="email"
          type="email"
          autoComplete="email"
          placeholder="student@example.com"
          help="천지문 앱에 가입할 때도 같은 이메일을 써 주세요."
          value={values.email}
          error={fieldErrors.email}
          onChange={(value) => update("email", value)}
          inputRef={(element) => {
            fieldRefs.current.email = element;
          }}
        />
        <div className="flex flex-wrap gap-4">
          <SelectField
            label="학년"
            name="grade"
            options={GRADE_OPTIONS.map((option) => ({ ...option, full: false }))}
            value={values.grade}
            error={fieldErrors.grade}
            onChange={(value) => update("grade", value)}
            selectRef={(element) => {
              fieldRefs.current.grade = element;
            }}
          />
          <SelectField
            label="진단 회차"
            name="sessionId"
            options={sessionOptions(remaining)}
            value={values.sessionId}
            error={fieldErrors.sessionId}
            onChange={(value) => update("sessionId", value)}
            selectRef={(element) => {
              fieldRefs.current.sessionId = element;
            }}
          />
        </div>
        <div className="flex flex-col gap-4 rounded-m bg-surface-band p-5">
          <CheckField
            name="agreedToPrivacy"
            label="(필수) 개인정보 수집·이용에 동의합니다"
            description={
              <>
                수집 항목: 이름, 이메일, 학년 · 목적: 진단 회차 안내와 리포트 전달 · 보관 기간: 2027년 2월 28일까지
                <br />
                {/* 동의를 거부할 권리와 불이익을 알린다(D50, 개인정보 보호법 제15조 제2항 제4호) */}
                동의를 거부할 수 있어요. 다만 동의하지 않으면 신청할 수 없어요.
                <br />
                이 페이지는 채용 과제용이에요. 적어 주신 내용은 데이터베이스에 저장하지 않아서, 서버가 다시 시작되면
                사라져요.
              </>
            }
            checked={values.agreedToPrivacy}
            error={fieldErrors.agreedToPrivacy}
            onChange={(checked) => update("agreedToPrivacy", checked)}
            inputRef={(element) => {
              fieldRefs.current.agreedToPrivacy = element;
            }}
          />
          <div className="border-t border-line-band pt-4">
            <CheckField
              name="agreedToMarketing"
              label="(선택) 혜택과 소식 메일 받기"
              description="동의하지 않아도 신청할 수 있어요."
              checked={values.agreedToMarketing}
              error={fieldErrors.agreedToMarketing}
              onChange={(checked) => update("agreedToMarketing", checked)}
              inputRef={(element) => {
                fieldRefs.current.agreedToMarketing = element;
              }}
            />
          </div>
        </div>
        <button
          type="submit"
          aria-disabled={sending || blocked ? true : undefined}
          aria-busy={sending ? true : undefined}
          aria-describedby={blocked ? alertId : undefined}
          className={`${buttonBase} ${blocked ? buttonBlocked : sending ? buttonSending : buttonIdle}`}
        >
          <span className="relative z-1">{label}</span>
        </button>
        {/* 버튼 말이 바뀐 것을 화면 읽기 프로그램에 알리는 자리. 오류 문구는 넣지 않는다(design-visual.md 10장). */}
        <p role="status" className="sr-only">
          {label}
        </p>
      </form>
    </>
  );
}

// 보내는 값. 검사를 통과한 뒤에만 부른다. 공백 제거와 소문자 바꾸기는 Zod 규칙이 한다.
function toBody(values: Values) {
  const parsed = parseApplicationInput(toInput(values));
  return parsed.ok ? parsed.data : {};
}

// 버튼 모양(design-visual.md 9장, 10장). 높이 56px.
// 누를 수 없는 버튼에는 hover와 active를 주지 않으려고, 두 상태를 평소 버튼(buttonIdle)에만 적는다.
const buttonBase =
  "relative flex h-14 items-center justify-center overflow-hidden rounded-pill text-title-m " +
  "transition-[background-color,box-shadow,transform] duration-(--motion-fast) ease-(--motion-ease)";
const buttonIdle = "bg-brand text-ink-on-brand shadow-button hover:bg-brand-ink active:scale-[0.98]";
// 보내는 중: 바탕과 글자는 그대로, 그림자만 빼고 ink 막이 숨 쉰다
const buttonSending =
  "bg-brand text-ink-on-brand cursor-progress after:absolute after:inset-0 after:rounded-[inherit] " +
  "after:bg-ink after:opacity-0 after:content-[''] after:animate-breathe motion-reduce:after:animate-none";
// 쓸 수 없는 버튼: 연한 보라 채움 + 진한 보라 테두리와 글자, 그림자 없음
const buttonBlocked = "border border-brand-ink bg-surface-soft text-brand-ink cursor-not-allowed";

const fieldBase =
  "h-13.5 w-full rounded-field border bg-surface-page px-4 text-body-m text-ink " +
  "transition-[border-color] duration-(--motion-fast) ease-(--motion-ease)";

function borderFor(error?: string) {
  return error ? "border-unread-ink" : "border-line-field-strong";
}

type TextFieldProps = {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
  help?: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
  inputRef: (element: HTMLInputElement | null) => void;
};

function TextField({ label, name, type = "text", autoComplete, placeholder, help, value, error, onChange, inputRef }: TextFieldProps) {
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

type SelectFieldProps = {
  label: string;
  name: string;
  options: { value: string; label: string; full: boolean }[];
  value: string;
  error?: string;
  onChange: (value: string) => void;
  selectRef: (element: HTMLSelectElement | null) => void;
};

function SelectField({ label, name, options, value, error, onChange, selectRef }: SelectFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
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
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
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
      {error && <FieldError id={errorId} message={error} />}
    </div>
  );
}

type CheckFieldProps = {
  name: string;
  label: string;
  description: ReactNode;
  checked: boolean;
  error?: string;
  onChange: (checked: boolean) => void;
  inputRef: (element: HTMLInputElement | null) => void;
};

function CheckField({ name, label, description, checked, error, onChange, inputRef }: CheckFieldProps) {
  const id = useId();
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  return (
    <div>
      <div className="flex gap-3">
        {/* 오류일 때 네모를 unread-ink 2px로 두르고 2px 띄운다. 글쇠 초점 테두리가 있을 때는 그쪽을 보여 준다. */}
        <input
          ref={inputRef}
          id={id}
          name={name}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${descriptionId} ${errorId}` : descriptionId}
          className={`mt-0.5 size-5 flex-none accent-brand ${
            error ? "not-focus-visible:outline-2 not-focus-visible:outline-offset-2 not-focus-visible:outline-unread-ink" : ""
          }`}
        />
        <div className="text-body-s">
          <label htmlFor={id} className="font-bold">
            {label}
          </label>
          <p id={descriptionId} className="text-ink-muted">
            {description}
          </p>
        </div>
      </div>
      {error && <FieldError id={errorId} message={error} />}
    </div>
  );
}

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} className="mt-2 flex items-start gap-1.5 text-caption-s text-unread-ink">
      <AlertIcon className="mt-0.75 size-3.5 flex-none" />
      {message}
    </p>
  );
}
