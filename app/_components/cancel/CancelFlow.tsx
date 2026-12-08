"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { parseCancelInput } from "@/lib/applications/schema";
import { AlertIcon } from "../AlertIcon";
import { buttonClass, secondaryButtonClass, TextField } from "../form-fields";
import { sessionWithTime } from "../landing/schedule-data";
import { postJson } from "../request";
import { cancelNoResponseError, readCancelError, readCancelledSession, type CancelError } from "./cancel-data";

// 신청 취소 화면의 세 단계: 입력 → 확인 → 취소됨(design-landing.md 3장 "신청 취소 화면", plan.md 3-9, D47).
// 신청 기간 밖이면 이 컴포넌트를 그리지 않고 안내만 보여 준다(app/cancel/page.tsx).

const IDLE_LABEL = "신청 취소하기";
const SENDING_LABEL = "취소하는 중이에요";

type Values = { applicationId: string; email: string };
const EMPTY: Values = { applicationId: "", email: "" };
const FIELD_ORDER: (keyof Values)[] = ["applicationId", "email"];

// idle: 누를 수 있음, sending: 응답을 기다리는 중, blocked: 다시 눌러도 같은 오류라 못 누름(D54, D61)
type Phase = "idle" | "sending" | "blocked";
type Step = "input" | "confirm" | "done";

// 빈 칸은 "적지 않음"(undefined)으로 바꿔 검사한다. 그래야 "적어 주세요" 문구가 나온다.
// 이메일은 schema.ts가 빈 글자에도 "형식이 올바르지 않아요"를 내서(#123에서 고치는 중) 신청 폼과 같이 처리한다.
function toInput(values: Values) {
  return {
    applicationId: values.applicationId.trim() || undefined,
    email: values.email.trim() || undefined,
  };
}

function check(values: Values): Record<string, string> {
  const parsed = parseCancelInput(toInput(values));
  return parsed.ok ? {} : parsed.fields;
}

export function CancelFlow() {
  const alertId = `${useId()}-alert`;
  const [step, setStep] = useState<Step>("input");
  const [values, setValues] = useState<Values>(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<CancelError | null>(null);
  const [phase, setPhaseState] = useState<Phase>("idle");
  const [cancelledLabel, setCancelledLabel] = useState("");

  // 응답은 늦게 올 수 있어서 지금 상태를 state가 아닌 ref로도 읽는다
  const phaseRef = useRef<Phase>("idle");
  const doneRef = useRef(false);
  const attemptRef = useRef(0);
  const fieldRefs = useRef<Partial<Record<keyof Values, HTMLInputElement | null>>>({});
  const headingRef = useRef<HTMLHeadingElement>(null);
  const movedRef = useRef(false);

  function setPhase(next: Phase) {
    phaseRef.current = next;
    setPhaseState(next);
  }

  // 단계가 바뀌면 새 제목으로 초점을 옮긴다. 처음 그릴 때는 옮기지 않는다.
  useEffect(() => {
    if (!movedRef.current) {
      movedRef.current = true;
      return;
    }
    if (step !== "input") headingRef.current?.focus();
  }, [step]);

  function update(key: keyof Values, value: string) {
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

  // "다음": 서버에 묻지 않고 같은 규칙으로 검사만 한 뒤 확인 화면으로 간다
  function next(event: FormEvent) {
    event.preventDefault();
    const errors = check(values);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const first = FIELD_ORDER.find((key) => errors[key]);
      if (first) fieldRefs.current[first]?.focus();
      return;
    }
    // 새로 온 확인 화면은 처음 상태다. 입력을 고쳤는지는 따지지 않는다(D61).
    setError(null);
    setPhase("idle");
    setStep("confirm");
  }

  function back() {
    if (phaseRef.current === "sending") return;
    setStep("input");
    // 입력 화면에 돌아오면 첫 칸으로 초점을 옮긴다. 값은 그대로 남는다(D54).
    requestAnimationFrame(() => fieldRefs.current.applicationId?.focus());
  }

  function showError(next: CancelError) {
    setError(next);
    setPhase(next.blocksButton ? "blocked" : "idle");
  }

  async function cancel() {
    // aria-disabled는 누르기를 막지 않아서 여기서 막는다
    if (phaseRef.current !== "idle") return;

    const parsed = parseCancelInput(toInput(values));
    if (!parsed.ok) return;

    const attempt = ++attemptRef.current;
    setPhase("sending");

    const reply = await postJson("/api/applications/cancel", parsed.data, () => {
      // 기다리는 시간이 지났다. 이 요청이 마지막 요청이고 아직 취소됨 화면이 아닐 때만 문구를 보여 준다.
      if (doneRef.current || attempt !== attemptRef.current) return;
      showError(cancelNoResponseError());
    });

    // 취소됨 화면이 그려진 뒤에는 어떤 응답도 그 화면을 덮지 않는다(D49)
    if (doneRef.current) return;

    // 200은 늦게 와도 쓴다. 취소는 이미 됐다(D49).
    if (reply.kind === "response" && reply.status === 200) {
      const session = readCancelledSession(reply.body);
      if (session) {
        doneRef.current = true;
        setCancelledLabel(sessionWithTime(session));
        setStep("done");
        return;
      }
    }

    // 오류 응답끼리는 뒤에 온 것이 이긴다(D49). 다만 더 새 요청을 기다리는 중이면 그 결과가 뒤에 온다.
    // await 뒤라 지금 상태를 다시 읽는다. 그사이 기다림이 끝났거나 새 요청을 보냈을 수 있다.
    const now = phaseRef.current as Phase;
    if (now === "blocked") return;
    if (attempt !== attemptRef.current && now === "sending") return;

    showError(reply.kind === "response" && reply.status !== 200 ? readCancelError(reply.body) : cancelNoResponseError());
  }

  if (step === "done") {
    return (
      <>
        <p className="mb-5 inline-flex items-center gap-2 rounded-pill bg-surface-soft px-4 py-2 text-caption font-bold text-brand-ink">
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          취소 완료
        </p>
        <h1 ref={headingRef} tabIndex={-1} className="mb-3 text-display-m">
          신청이 취소됐어요
        </h1>
        <p className="mb-8 text-body-m text-ink-muted">{cancelledLabel} 회차 신청을 취소했어요.</p>
        <div className="mb-8 rounded-l bg-surface-band p-6">
          <p className="text-body-s">
            2027년 1월 6일까지는 <strong className="font-bold">같은 이메일 주소로 다시 신청할 수 있어요.</strong>
            <br />
            <span className="text-ink-muted">다시 신청하면 새 신청 번호가 나와요.</span>
          </p>
        </div>
        <Link href="/#apply" className={buttonClass("brand", "idle")}>
          다시 신청하기
        </Link>
      </>
    );
  }

  if (step === "confirm") {
    const sending = phase === "sending";
    const blocked = phase === "blocked";
    const label = sending ? SENDING_LABEL : IDLE_LABEL;
    return (
      <>
        <h1 ref={headingRef} tabIndex={-1} className="mb-3 text-display-m">
          이 신청을 취소할까요?
        </h1>
        {/* 핵심 문장 아래에 덧붙임을 작은 회색 글씨로 둔다. 한 줄에 이어 두면 390px에서 "찰 수 / 있어요"로 꺾였다(12-08). */}
        <p className="mb-8 text-body-m">
          <strong className="font-bold">취소하면 되돌릴 수 없어요.</strong>
          <span className="mt-1 block text-body-s text-ink-muted">
            같은 이메일 주소로 다시 신청할 수는 있지만, <span className="whitespace-nowrap">다시 신청하는</span> 사이에 자리가 찰 수 있어요.
          </span>
        </p>

        {/* 입력한 값을 그대로 보여 준다. 서버에 묻지 않는다(12-07 사용자 결정). */}
        <dl className="mb-8 flex flex-col gap-4 rounded-l border border-line p-6">
          <div>
            <dt className="mb-1.5 text-caption text-ink-muted">신청 번호</dt>
            <dd className="text-body-m font-medium break-all">{values.applicationId}</dd>
          </div>
          <div>
            <dt className="mb-1.5 text-caption text-ink-muted">이메일</dt>
            <dd className="text-body-m font-medium break-all">{values.email}</dd>
          </div>
        </dl>

        {error && (
          <div id={alertId} role="alert" className="mb-6 flex items-start gap-3 rounded-m border border-unread-line bg-unread-surface p-5">
            <AlertIcon className="mt-0.5 size-5 flex-none" />
            <p className="text-body-m font-bold">{error.message}</p>
          </div>
        )}

        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={cancel}
            aria-disabled={sending || blocked ? true : undefined}
            aria-busy={sending ? true : undefined}
            aria-describedby={blocked ? alertId : undefined}
            className={buttonClass("unread", phase)}
          >
            <span className="relative z-1">{label}</span>
          </button>
          {/* 보내는 동안에도 모양은 그대로 두고 aria-disabled만 준다(design-visual.md 10장) */}
          <button
            type="button"
            onClick={back}
            aria-disabled={sending ? true : undefined}
            className={secondaryButtonClass(sending)}
          >
            돌아가기
          </button>
        </div>
        {/* 버튼 말이 바뀐 것을 화면 읽기 프로그램에 알리는 자리. 오류 문구는 넣지 않는다(design-visual.md 10장). */}
        <p role="status" className="sr-only">
          {label}
        </p>

        <p className="mt-8 text-caption text-ink-muted">
          앞 화면에서 입력한 내용을 그대로 보여 드려요.
          <br />
          신청 번호나 이메일 주소가 틀렸다면 &quot;신청 취소하기&quot;를 누른 뒤에 알려 드려요.
        </p>
      </>
    );
  }

  return (
    <>
      <h1 ref={headingRef} tabIndex={-1} className="mb-3 text-display-m">
        신청 취소
      </h1>
      <p className="mb-9 text-body-m text-ink-muted">
        {/* 문장마다 줄을 바꾼다. 한 줄에 이어 두면 1280px에서 "두 정보가 / 모두 일치해야"로 꺾였다(12-08 사용자 요청). */}
        신청 완료 화면에 나온 신청 번호와 신청할 때 적은 이메일 주소를 입력해 주세요.
        <br />두 정보가 모두 일치해야 취소할 수 있어요.
      </p>

      <form noValidate onSubmit={next} className="flex flex-col gap-6">
        <TextField
          label="신청 번호"
          required
          name="applicationId"
          autoComplete="off"
          placeholder="app_로 시작하는 번호"
          help="신청 완료 화면에 나온 번호예요."
          value={values.applicationId}
          error={fieldErrors.applicationId}
          onChange={(value) => update("applicationId", value)}
          inputRef={(element) => {
            fieldRefs.current.applicationId = element;
          }}
        />
        <TextField
          label="이메일"
          required
          name="email"
          type="email"
          autoComplete="email"
          placeholder="student@example.com"
          value={values.email}
          error={fieldErrors.email}
          onChange={(value) => update("email", value)}
          inputRef={(element) => {
            fieldRefs.current.email = element;
          }}
        />
        <button type="submit" className={buttonClass("brand", "idle")}>
          다음
        </button>
      </form>

      <div className="mt-8 rounded-l bg-unread-surface p-5">
        <p className="text-body-s">
          <strong className="font-bold">신청 번호를 잃어버렸다면 취소할 수 없어요.</strong>
          <br />
          신청 번호를 이메일로 보내 드리지 않아서 <span className="whitespace-nowrap">다시 알려 드릴</span> 방법이 없어요.
        </p>
      </div>

      {/* 신청 완료 화면 "취소하려면" 상자와 같이 핵심 문장 아래에 덧붙임을 작은 회색 글씨로 둔다(12-08).
          이 화면의 whitespace-nowrap은 390px에서 "다시 / 신청해", "알려 / 드릴"처럼 한 덩어리 말이 갈라지지 않게 묶는다. */}
      <p className="mt-6 text-body-s text-ink">
        회차를 바꾸는 기능은 없어요. 먼저 취소한 뒤 <span className="whitespace-nowrap">다시 신청해 주세요.</span>
        <span className="block text-caption text-ink-muted">다시 신청하는 사이에 자리가 찰 수 있어요.</span>
      </p>
    </>
  );
}
