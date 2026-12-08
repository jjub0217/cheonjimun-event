"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { SessionId } from "@/lib/applications/event";
import { parseApplicationInput } from "@/lib/applications/schema";
import { AlertIcon } from "../AlertIcon";
import { CheckField } from "../check-field";
import { buttonClass, SelectField, TextField } from "../form-fields";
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
  isAge14OrOver: boolean;
  agreedToPrivacy: boolean;
  agreedToMarketing: boolean;
  agreedToAdvertising: boolean;
};

const EMPTY: Values = {
  name: "",
  email: "",
  grade: "",
  sessionId: "",
  isAge14OrOver: false,
  agreedToPrivacy: false,
  agreedToMarketing: false,
  agreedToAdvertising: false,
};

// 틀린 칸으로 초점을 옮길 때의 순서
const FIELD_ORDER: (keyof Values)[] = [
  "name",
  "email",
  "grade",
  "sessionId",
  "isAge14OrOver",
  "agreedToPrivacy",
  "agreedToMarketing",
  "agreedToAdvertising",
];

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

export function ApplyForm({
  remaining,
  intro,
  onApplied,
  onSessionFull,
}: {
  remaining: Record<SessionId, number>;
  intro?: ReactNode;
  // 201을 받으면 신청 결과로 한 번 부른다. 6구역(LiveApplySlot)이 완료 화면을 그린다.
  // 기다리는 사이 폼이 안내로 바뀌어 이 컴포넌트가 사라졌어도 번호를 잃지 않게 하려는 것이다(D38).
  onApplied?: (applied: Applied) => void;
  // SESSION_FULL을 받으면 그 회차로 부른다. 5구역 카드까지 마감으로 바꾸고 API를 다시 부른다(D68).
  onSessionFull?: (sessionId: SessionId) => void;
}) {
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
  // 서버가 보낸 칸 오류는 칸에 오류 문구가 그려진 뒤에 초점을 옮긴다. 그래야 칸 이름과 함께 오류 문구가 읽힌다.
  const focusAfterRenderRef = useRef<keyof Values | null>(null);
  const submitRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const key = focusAfterRenderRef.current;
    if (!key) return;
    focusAfterRenderRef.current = null;
    fieldRefs.current[key]?.focus();
  });

  // 고른 회차가 마감이 되면(API 값이나 SESSION_FULL) 고른 값을 비운다(D68, plan.md 3-12).
  // 고를 수 없는 회차가 칸에 남아 있으면 그대로 보내게 되니, 그리는 도중에 바로 비운다.
  const options = sessionOptions(remaining);
  if (values.sessionId && options.some((option) => option.value === values.sessionId && option.full)) {
    setValues({ ...values, sessionId: "" });
  }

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
    // 서버가 칸 오류를 보내면 화면이 먼저 잡은 오류와 같이 첫 번째 틀린 칸으로 초점을 옮긴다(plan.md 4-2, 사용자 결정).
    // 화면과 서버가 같은 규칙을 쓰므로 평소엔 없고, 배포 직후 옛 화면처럼 두 규칙이 어긋날 때 생긴다.
    // 초점이 아직 신청 버튼(또는 어디에도 없음)에 있을 때만 옮긴다. 기다리는 동안 다른 칸으로 옮겨 가 쓰고 있었다면
    // 늦게 온 응답이 그 초점을 빼앗지 않는다. 칸 오류 문구와 폼 위 문구는 그대로 보인다(PR #154 AI 리뷰).
    const active = document.activeElement;
    const stillWaiting = active === submitRef.current || active === null || active === document.body;
    focusAfterRenderRef.current = stillWaiting ? (FIELD_ORDER.find((key) => error.fields[key]) ?? null) : null;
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

    // 서버가 그 회차를 거절했다는 사실은 늦게 온 응답이어도 맞다. 문구를 보여 줄지와 상관없이 마감으로 바꾼다(D68).
    // 회차는 이 요청을 보낼 때 고른 값이다. 그사이 다른 회차를 골랐어도 이 요청의 회차를 마감으로 둔다.
    if (reply.kind === "response" && readFormError(reply.body).sessionFull) {
      onSessionFull?.(values.sessionId as SessionId);
    }

    // 201은 늦게 와도 쓴다. 신청은 이미 됐고 번호는 이 화면에서만 볼 수 있다(D38, D49).
    if (reply.kind === "response" && reply.status === 201) {
      const result = readApplied(reply.body);
      if (result) {
        appliedRef.current = true;
        setApplied(result);
        onApplied?.(result);
        return;
      }
    }

    // 오류 응답끼리는 뒤에 온 것이 이긴다(D49). 다만 더 새 요청을 기다리는 중이면 그 결과가 뒤에 온다.
    // 못 누르게 된 버튼은 풀지 않는다(D65).
    // await 뒤라 지금 상태를 다시 읽는다. 그사이 기다림이 끝났거나 새 요청을 보냈을 수 있다.
    const now = phaseRef.current as Phase;
    if (now === "blocked") return;
    if (attempt !== attemptRef.current && now === "sending") return;

    // SESSION_FULL이어도 문구는 그대로 보여 주고, 버튼은 다시 누를 수 있다(D65, D68)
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
          required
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
          required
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
            required
            name="grade"
            options={GRADE_OPTIONS.map((option) => ({ ...option, full: false }))}
            help="2027년 3월 기준 학년을 골라 주세요."
            value={values.grade}
            error={fieldErrors.grade}
            onChange={(value) => update("grade", value)}
            selectRef={(element) => {
              fieldRefs.current.grade = element;
            }}
          />
          <SelectField
            label="진단 회차"
            required
            name="sessionId"
            options={options}
            value={values.sessionId}
            error={fieldErrors.sessionId}
            onChange={(value) => update("sessionId", value)}
            selectRef={(element) => {
              fieldRefs.current.sessionId = element;
            }}
          />
        </div>
        <div className="flex flex-col gap-4 rounded-m bg-surface-band p-5">
          {/* 만 14세 이상인지 스스로 체크한다. 개인정보 동의 칸과 따로 둔다(D75, design.md 4장 칸 표).
              동의 칸 상자의 글은 모두 합니다체로 맞춘다. 칸 아래 오류 문구는 해요체 그대로다(D79). */}
          <CheckField
            name="isAge14OrOver"
            label="(필수) 만 14세 이상입니다"
            required
            checked={values.isAge14OrOver}
            error={fieldErrors.isAge14OrOver}
            onChange={(checked) => update("isAge14OrOver", checked)}
            inputRef={(element) => {
              fieldRefs.current.isAge14OrOver = element;
            }}
          />
          <div className="border-t border-line-band pt-4">
            <CheckField
              name="agreedToPrivacy"
              label="(필수) 개인정보 수집·이용에 동의합니다"
              required
              detailsLabel="개인정보 수집·이용 동의 내용 보기"
              description={
                <>
                  {/* 뜻 단위로 줄을 나눈다. <br />로 나눠 한 문단 그대로 이어 읽힌다(12-08 사용자 요청). */}
                  수집 항목: 이름, 이메일, 학년
                  <br />
                  목적: 진단 회차 안내와 리포트 전달
                  <br />
                  보관 기간: 2027년 2월 28일까지
                  <br />
                  {/* 동의를 거부할 권리와 불이익을 알린다(D50, 개인정보 보호법 제15조 제2항 제4호) */}
                  동의를 거부할 수 있습니다. 다만 동의하지 않으면 신청할 수 없습니다.
                  <br />
                  이 페이지는 채용 과제용입니다. 적어 주신 내용은 데이터베이스에 저장하지 않아서, 서버가 다시 시작되면
                  사라집니다.
                </>
              }
              checked={values.agreedToPrivacy}
              error={fieldErrors.agreedToPrivacy}
              onChange={(checked) => update("agreedToPrivacy", checked)}
              inputRef={(element) => {
                fieldRefs.current.agreedToPrivacy = element;
              }}
            />
          </div>
          <div className="border-t border-line-band pt-4">
            {/* 선택 동의는 둘로 나눈다. 개인정보 동의와 광고 수신 동의는 따로 받고, 서로 묶지 않는다.
                광고 수신 동의는 받는 사람이 그것임을 알 수 있게 보내는 방법과 내용을 적는다(D80, 12-08 사용자 결정). */}
            <CheckField
              name="agreedToMarketing"
              label="(선택) 마케팅 목적 개인정보 수집·이용에 동의합니다"
              detailsLabel="마케팅 목적 개인정보 수집·이용 동의 내용 보기"
              description={
                <>
                  수집 항목: 이름, 이메일
                  <br />
                  목적: 천지문 이벤트와 학습 소식 안내
                  <br />
                  보관 기간: 2027년 2월 28일까지
                  <br />
                  동의를 거부할 수 있습니다. 동의하지 않아도 신청할 수 있습니다.
                </>
              }
              checked={values.agreedToMarketing}
              error={fieldErrors.agreedToMarketing}
              onChange={(checked) => update("agreedToMarketing", checked)}
              inputRef={(element) => {
                fieldRefs.current.agreedToMarketing = element;
              }}
            />
          </div>
          <div className="border-t border-line-band pt-4">
            <CheckField
              name="agreedToAdvertising"
              label="(선택) 천지문의 광고성 정보 수신에 동의합니다"
              detailsLabel="광고성 정보 수신 동의 내용 보기"
              description={
                <>
                  보내는 방법: 이메일
                  <br />
                  내용: 천지문 이벤트와 학습 소식
                  <br />
                  동의하지 않아도 신청할 수 있습니다.
                </>
              }
              checked={values.agreedToAdvertising}
              error={fieldErrors.agreedToAdvertising}
              onChange={(checked) => update("agreedToAdvertising", checked)}
              inputRef={(element) => {
                fieldRefs.current.agreedToAdvertising = element;
              }}
            />
          </div>
        </div>
        <button
          ref={submitRef}
          type="submit"
          aria-disabled={sending || blocked ? true : undefined}
          aria-busy={sending ? true : undefined}
          aria-describedby={blocked ? alertId : undefined}
          className={buttonClass("brand", phase)}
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
